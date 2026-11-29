const { T } = require('../_t.cjs');
const C = md => ({ ...T(md), level: 'core' });

module.exports = {
  zero7: C(`
    > **Read this first.** This lesson assumes you know nothing. It builds the picture step by step with one running example: **a fleet of 200 jet engines, each sending a sensor reading every few seconds**. That is exactly what your Turbofan project does.

    ## Step 1: what is "data" here?

    Imagine one engine. Every cycle it measures things: temperature, pressure, fan speed. One measurement looks like this:
    «««
    engine 7, cycle 112, time 10:01:05, temperature 642.3, pressure 21.6, fan speed 2388
    »»»
    That one line is called a **record**, an **event** or a **message**: one thing that happened, written down. Your project has 200 engines producing tens of thousands of these lines.

    ## Step 2: why one computer stops being enough

    A laptop is fine for a few million lines. But a real company like Cummins has **millions of engines**, each sending readings every second, every day, for years. That's billions of lines.
    - **It doesn't fit:** the data is bigger than one computer's disk and memory (memory, or **RAM**, is the fast short-term space where a computer works on data).
    - **It's too slow:** even if it fit, one computer reading it all would take days.
    - **It's fragile:** if that one computer breaks, everything stops.

    **Big data** simply means data too big, too fast or too messy for one computer. People describe it with the **5 Vs**:
    - **Volume:** how much there is.
    - **Velocity:** how fast it arrives.
    - **Variety:** how many different shapes it comes in.
    - **Veracity:** how trustworthy it is.
    - **Value:** whether it's useful.

    ## Step 3: the big idea, use many computers together

    Instead of one huge computer, use **many ordinary computers working as a team**. A team of computers is called a **cluster**. Each computer in it is a **node**.

    **Toy example:** you have to count 1,000,000 marbles by colour.
    - **Alone:** you count them one by one. That takes all day.
    - **With 10 friends:** split the marbles into 10 piles (**partitions**). Each friend counts their own pile at the same time (**parallel processing**). Then everyone adds up their counts. Done in a tenth of the time.

    That's **distributed computing**: split the data, work on the pieces at the same time, then combine the answers.

    ## Step 4: the new problems you get with many computers

    Teams are faster, but teamwork creates problems a single computer never had:
    1. **Moving data between computers is slow.** To count "all red marbles", every friend must send their red count to one person. In real systems, sending rows between machines over the network is called a **shuffle**, and it's usually the slowest part of a job.
    2. **Unfair piles (skew).** If one friend gets a pile that's 90% red marbles to sort, everyone waits for that friend. In data, when one key has far more rows than the others, that's called **skew**.
    3. **Computers break.** With 100 machines, one failing on any given day is normal. So the system must **keep copies** (**replication**) and **redo lost work** automatically. That's called **fault tolerance**.
    4. **Messages get lost or repeated.** When a computer sends a message and the network hiccups, it may not know whether the message arrived. It sends it again, and now there may be **two copies**. So systems must decide what they promise:
       - **at-most-once:** never repeat, but might lose;
       - **at-least-once:** never lose, but might repeat;
       - **exactly-once:** each message counts once. This is the hardest, and your project proves it.
    5. **Copies can briefly disagree.** If data is copied to 3 machines, for a moment one copy may be older. Waiting for them to agree is called **eventual consistency**. The **CAP theorem** says that when the network breaks, a system must choose between always answering (**availability**) and always giving the latest answer (**consistency**).

    ## Step 5: speed in two directions

    - **Throughput:** how much work gets done per second (e.g. 28,000 messages per second, which is your producer's measured number).
    - **Latency:** how long one item takes from start to finish (e.g. a reading reaches the dashboard 5 seconds after it happened).

    You often trade one for the other. Waiting a little to send messages in big batches raises throughput but adds a bit of latency.

    ## Step 6: batch vs streaming, in one picture

    - **Batch:** collect a day's readings, then process them all at once at night. Like doing all your laundry on Sunday.
    - **Streaming:** process each reading within seconds of it arriving. Like washing each dish as soon as you use it.

    Your project is **streaming**, because a failing engine should raise an alert quickly, not tomorrow.

    ## How this maps to your project

    | Idea | Where it shows up |
    |---|---|
    | Many readings, many engines | 200 C-MAPSS engines replayed as a live fleet |
    | Partitions | The Kafka topic has 6 partitions; Spark splits work into partitions |
    | Shuffle | Spark grouping readings by engine |
    | Fault tolerance | Checkpoints let Spark restart after you kill it with kill -9 |
    | Duplicates and exactly-once | The producer sends duplicates on purpose; silver ends with 0 duplicates |
    | Streaming | Spark Structured Streaming jobs running every few seconds |

    **Next:** read the rest of section 7 in order. Every word above gets its own lesson.
  `),

  zero8: C(`
    > **Read this first.** A from-zero picture of **Kafka**, using your project: engines send readings, and several programs need to read them.

    ## Step 1: the problem Kafka solves

    Your engines produce readings. Several programs want them:
    - one stores them in the data lake;
    - one checks for failing engines;
    - one updates a dashboard.

    **Without Kafka**, each engine would have to send every reading directly to each program. That's messy:
    - if a program is down for 5 minutes, it misses those readings forever;
    - adding a new program means changing every sender.

    **With Kafka**, every engine sends its readings to **one place**, and every program reads from that place **whenever it's ready**. Kafka sits in the middle, like a **post office that keeps a copy of every letter**.

    ## Step 2: the log, a notebook you only add to

    Picture a notebook. Each new reading is written on the **next line**. You never erase or change old lines; you only add at the end. That's a **log**.
    - Each line has a **line number**, called the **offset**: 0, 1, 2, 3...
    - Anyone can read the notebook. Reading doesn't erase anything.
    - Each reader keeps a **bookmark**: "I've read up to line 4,512." If the reader goes away and comes back, it continues from its bookmark.
    - Old pages are thrown away after a while (e.g. 7 days). That's **retention**.

    That's the whole heart of Kafka: **an append-only log, plus a bookmark per reader**.

    ## Step 3: topics, named notebooks

    You keep different notebooks for different things: one for engine readings, one for alerts. A named notebook is a **topic**. Your project's topic holds engine telemetry.

    ## Step 4: partitions, splitting one notebook into several

    One notebook gets too busy if thousands of writers and readers use it at once. So Kafka splits a topic into several notebooks called **partitions**. Your topic has **6 partitions**.

    **Which partition does a reading go to?** Each message can have a **key**. Kafka turns the key into a number (it "hashes" it) and picks a partition from that number. **The same key always goes to the same partition.** Your project uses **engine_id as the key**, so:
    - all of engine 7's readings land in the same partition;
    - inside one partition, lines are **in order**;
    - so engine 7's readings stay in the right order.

    Order is only guaranteed **inside** a partition, not across the whole topic. That's fine, because you only care about each engine's own order.

    ## Step 5: producers and consumers

    - A **producer** is a program that **writes** messages to a topic. Your producer.py reads the NASA data and sends each row as a message.
    - A **consumer** is a program that **reads** messages. Your Spark job is the consumer.
    - A **consumer group** is a team of consumers sharing the reading work. Each partition is given to exactly one member of the team. With 6 partitions, up to 6 consumers can read in parallel. A 7th would have nothing to do.
    - Two **different** groups (say, the lake loader and an alert service) each read **all** messages, with their own bookmarks.

    ## Step 6: brokers and copies

    Kafka runs on one or more servers called **brokers**. In production there are usually 3 or more, and each partition is **copied** to several brokers (**replication**). If one broker dies, another copy takes over and no data is lost. On your laptop you run **one broker in Docker**, so the replication factor is 1, which is fine for learning.

    **KRaft:** Kafka needs a way to keep track of which broker is in charge of each partition. Older Kafka used a separate system called ZooKeeper; modern Kafka does it itself with **KRaft**. Your docker-compose.yml runs Kafka in KRaft mode.

    ## Step 7: when sending goes wrong

    - The producer sends a message, and the network hiccups before the reply arrives. The producer **retries**. Did the first one arrive? Maybe. Now there could be a **duplicate**.
    - **Idempotent producer** (enable.idempotence=true): Kafka gives each message a sequence number and quietly drops repeats caused by retries.
    - **acks=all:** the producer waits until every in-sync copy has saved the message before calling it done.
    - **Duplicates can still happen** in other ways. For example, your project's chaos mode sends duplicates on purpose, like a real device re-sending after reconnecting. That's why the **Spark side also removes duplicates**.

    ## Step 8: reading safely

    - A consumer reads a batch of messages, processes them, then moves its bookmark (**commits the offset**).
    - **If it crashes after processing but before moving the bookmark,** it rereads those messages on restart. That's **at-least-once**: nothing lost, but possibly processed twice.
    - **The fix:** make the processing **idempotent**, meaning doing it twice gives the same result as once. Your gold job uses MERGE on a key for exactly this reason.
    - Spark keeps its own bookmark in a **checkpoint folder** instead of in Kafka.

    ## Kafka in your project, end to end

    1. docker compose up starts one Kafka broker (KRaft mode) and a web page to look at it (Kafka UI on port 8080).
    2. admin.py creates the topic with 6 partitions and 7-day retention.
    3. producer.py sends each engine reading as JSON, keyed by engine_id, with acks=all, idempotence, compression and small batching (linger.ms).
    4. Spark reads the topic, keeps its bookmark in the checkpoint, and writes to bronze.

    **Next:** read the rest of section 8. Each lesson zooms in on one of these steps.
  `),

  zero9: C(`
    > **Read this first.** A from-zero picture of **Spark**, **Structured Streaming** and **Delta Lake**, the three things that turn your Kafka messages into bronze, silver and gold tables.

    ## Part A: Spark

    ### What it is

    **Spark** is a program that does data work (filter, join, count, average) **across many computers at once**. You write code as if you had one table; Spark quietly splits the table into pieces and gives the pieces to many workers.

    ### The team: driver and executors

    Think of a restaurant kitchen:
    - The **driver** is the head chef. It reads your code (the recipe), plans the work and hands out jobs.
    - The **executors** are the cooks. Each one works on its own share of the ingredients.
    - Each share of data is a **partition**, and the work on one partition is a **task**.

    On your laptop everything runs in one program ("local mode"), but it still uses the same driver and executor ideas, using your laptop's CPU cores as the cooks.

    ### DataFrames

    A **DataFrame** is Spark's table: rows and named columns, like a spreadsheet, but possibly spread over many machines. You work with it using commands like select, filter, groupBy, or plain SQL.

    ### Lazy: Spark plans first, cooks later

    When you write filter or select, Spark **doesn't do anything yet**. It just writes down the step. Only when you ask for a result (write the table, count the rows) does it run everything. This is **lazy evaluation**.

    *Why?* Seeing the whole recipe first lets it find shortcuts, like reading only the columns you need.

    ### Narrow and wide steps

    - **Narrow steps** (filter, add a column) let each cook work on their own pile without talking to anyone. They're fast.
    - **Wide steps** (group by engine, join) need rows from all piles brought together, so data is **shuffled** between machines. They're slower.

    ### Why Spark needs Java

    Spark is written in **Scala**, which runs on the **JVM** (Java Virtual Machine, a program that runs Java-family code). PySpark is a Python remote control for that JVM program. That's why your project needs **Java 17** installed, even though you write Python.

    ## Part B: Structured Streaming

    ### The idea

    Normal Spark reads a table once and finishes. **Structured Streaming** treats incoming data as a **table that keeps growing**, and keeps processing the new rows forever.

    ### Micro-batches

    Every few seconds (the **trigger**, e.g. every 5 seconds), Spark asks Kafka: "What's new since last time?" It processes that small batch, writes the result, and waits for the next trigger. Each round is a **micro-batch**.

    ### The checkpoint: Spark's bookmark and diary

    A **checkpoint** is a folder where Spark writes down:
    - which Kafka offsets it has finished;
    - any running memory (state) it needs, like recent IDs seen for deduplication.

    If you kill Spark (your demo does kill -9) and start it again, it reads the checkpoint and **continues exactly where it stopped**. Each streaming query needs its **own** checkpoint, and you must never delete it casually.

    ### Event time, late data and watermarks

    - **Event time:** when the reading happened on the engine.
    - **Processing time:** when Spark received it.
    - These differ when data is **late**. Your chaos mode delays some readings by 30 seconds.

    A **watermark** says "I'll wait up to N minutes for late readings; after that, I treat that time as finished." Without it, Spark would have to remember everything forever, and memory would run out.

    ### Deduplication with a watermark

    To remove repeats, Spark must remember which event IDs it has seen. **dropDuplicatesWithinWatermark** remembers them only for the watermark period, so duplicates are removed and memory stays small. Your silver job does this.

    ### foreachBatch

    Some writes (like "update this engine's current health", an **upsert**) can't be done by simply adding rows. **foreachBatch** gives you each micro-batch as an ordinary table so you can run any code on it, such as a Delta MERGE. Your gold job uses it.

    ### Dead-letter table

    Some messages are broken: bad JSON, a missing field, an impossible value. Instead of crashing or silently dropping them, you write them to a separate **dead-letter table** with the reason. Your project counts 438 of them, split into MALFORMED_JSON, MISSING_FIELD and OUT_OF_RANGE.

    ## Part C: Delta Lake

    ### The problem

    Spark writes tables as **Parquet files** in a folder. A plain folder of files has problems:
    - a crash halfway leaves half-written files;
    - you can't update one row;
    - two writers can trip over each other.

    ### The fix: a diary next to the files

    **Delta Lake** adds a folder called **_delta_log** next to the Parquet files. It's a numbered diary of changes: "version 5: added these files; removed those". The table is **whatever the diary says**. A write only counts once its diary entry is written, so a crash can never leave a half-written table. This is called an **ACID transaction**.

    ### What you get from that

    - **MERGE:** update rows that exist and insert new ones in one safe step (your gold engine-state table).
    - **Time travel:** read the table as it was at an earlier version.
    - **Schema enforcement:** wrong columns are rejected.
    - **Exactly-once with streaming:** Spark plus a checkpoint plus Delta means each micro-batch lands in the table exactly once, even after a crash.

    ### Bronze, silver, gold

    - **Bronze:** exactly what arrived from Kafka, untouched, so you can always replay.
    - **Silver:** checked, cleaned and deduplicated readings. Broken ones go to the dead-letter table.
    - **Gold:** answers: each engine's current health, alerts and fleet summaries.

    **deltalake (delta-rs):** a small Python library that reads Delta tables **without Spark**. Your Streamlit dashboard uses it to read gold quickly.

    **Next:** read the rest of section 9, then the next section, which builds the whole project file by file.
  `),

  zerotools: C(`
    > **Read this first.** Your project uses a handful of everyday developer tools. Here's what each one is, from zero, and why the project needs it.

    ## The terminal

    The **terminal** (also called the command line or shell) is a window where you type commands instead of clicking. For example:
    - «cd my-folder» moves into a folder;
    - «ls» lists files;
    - «python file.py» runs a Python program.

    Every step in the build guide is a command typed here. On Windows you use **WSL2**, a real Linux running inside Windows, because the tools work best on Linux.

    ## Python, packages and pip

    - **Python** is the language the project is written in.
    - A **package** is code someone else wrote that you can reuse, e.g. pyspark, confluent-kafka, deltalake, streamlit, pytest.
    - **pip** downloads and installs packages. **requirements.txt** lists every package the project needs, so «pip install -r requirements.txt» installs them all at once.

    ## Virtual environment (venv)

    A **venv** is a private box of packages for one project. *Why?* Project A may need version 1 of a package and project B version 2; separate boxes stop them clashing.
    - «python -m venv .venv» creates the box.
    - «source .venv/bin/activate» steps into it.

    ## Java

    Spark runs on the **JVM**, so you install **Java 17**. You never write Java; it just has to be there. If Spark complains it can't find Java, the **JAVA_HOME** setting (a variable telling programs where Java is) is usually the fix.

    ## Docker and docker compose

    - **Docker** runs software inside a **container**: a sealed box that has the program and everything it needs, so it works the same on every computer. You don't install Kafka yourself; Docker downloads a ready Kafka box and runs it.
    - **An image** is the recipe or template; **a container** is a running copy of it.
    - **docker-compose.yml** describes several containers to start together (Kafka and Kafka UI). «docker compose up -d» starts them in the background; «docker compose down» stops them.
    - **The Dockerfile** in your project describes an image containing Python, Java and the code, so someone can run the whole pipeline without installing anything else.

    ## localhost and ports

    - **localhost** means "this same computer".
    - A **port** is a numbered door a program listens on:
      - Kafka listens on **9092**;
      - Kafka UI on **8080**;
      - the Streamlit dashboard on **8501**.
    - So http://localhost:8080 means "the program behind door 8080 on my computer".

    ## JSON

    **JSON** is a simple text format for data, made of names and values in curly braces, for example a reading with an engine_id, a cycle number and sensor values. Your producer turns each reading into JSON text before sending it to Kafka, and Spark turns it back into columns with **from_json**.

    ## Git and GitHub

    - **Git** saves snapshots (commits) of your code over time.
    - **GitHub** stores them online.
    - **GitHub Actions (CI)** runs your tests automatically every time you push. Your .github/workflows/ci.yml does this.

    ## pytest

    **pytest** runs **unit tests**: small functions that check your code gives the right answer, for example "a reading with pressure 9,999 is flagged out of range". «pytest -q» runs them all.

    ## Streamlit

    **Streamlit** turns a Python script into a web dashboard with almost no web code. Your dashboard/app.py reads the gold tables and draws the fleet health charts.

    ## The NASA C-MAPSS data

    A free dataset from NASA that simulates turbofan jet engines running **until they fail**. Each row is one engine at one cycle, with 21 sensor readings. Because every engine eventually fails, you can check whether your alerts warn **before** the failure, which your calibrate.py measures.

    **Next:** the next section ("Build the Turbofan telemetry project") uses all of these, step by step.
  `),
};
