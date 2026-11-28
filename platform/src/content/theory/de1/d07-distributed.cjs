const { T } = require('../_t.cjs');
const C = md => ({ ...T(md), level: 'core' });
const A = md => ({ ...T(md), level: 'aware' });

module.exports = {
  bigdata: A(`
    > **In one line:** "big data" means data that **one ordinary computer can't store or process in the time you need**, because there's too much of it, it arrives too fast, or it comes in too many forms. The **5 Vs** describe what makes it hard, and what makes it worth the effort.

    ## The 5 Vs

    | V | Meaning | Engine-maker example | What it forces you to do |
    |---|---|---|---|
    | **Volume** | How much | 864 million sensor readings a day, 15 TB a year | Spread storage and processing over many machines; compress; partition |
    | **Velocity** | How fast it arrives and must be used | Readings every second; alerts needed within a minute | Streaming, buffering in Kafka, processing only new data |
    | **Variety** | How many forms | Tables, JSON events, PDF manuals, photos, logs | Store raw data first; flexible formats |
    | **Veracity** | How trustworthy | Sensors drift, clocks are wrong, duplicates | Validation, quality checks, deduplication |
    | **Value** | Is it worth processing? | Predicting failures saves warranty costs | Prioritise; keep what has value |

    ## When is data really "big"?

    It depends on your tools and your time budget:
    - **50 GB:** a modern laptop or server with DuckDB or Polars handles it in minutes. **Not big.**
    - **5 TB a day, or a million events per second:** too much for one machine. **Big.**

    A good engineer doesn't reach for a cluster by reflex. *Why?* Distributed systems add cost and complexity. Use them when one machine truly can't meet the need. Also, the hard part is often not volume but **variety** (hundreds of sources), **velocity** (latency targets) and **veracity** (quality).

    ## How big data systems work: the core ideas

    1. **Split the storage:** break data into blocks or files spread across many machines (HDFS, cloud object storage).
    2. **Process in parallel:** many machines each work on their own piece at the same time.
    3. **Divide and combine:** split the work into many independent tasks, then combine the results (the "map" and "reduce" idea).
    4. **Expect failures:** with thousands of machines, something is always failing, so keep copies of data and redo failed work automatically.
    5. **Scale out:** add more machines to add capacity.

    These ideas came from Google's papers in 2003-2004, became **Hadoop**, and then evolved into **Spark**, cloud storage and lakehouses.

    ## Interview answers

    - **"What are the 5 Vs? Give an IoT example of each."** Use the table above.
    - **"Is 100 GB big data?"** "Usually not. A single machine with DuckDB or Polars handles it. It depends on the time budget and the tools; big data starts when one machine can't do the job in time."
  `),

  distcomp: A(`
    > **In one line:** distributed computing splits one job across **many machines working in parallel** and talking over a network. You gain capacity and survive machine failures, but you pay with **network costs, coordination, and partial failures**, which a single machine never has.

    ## How a distributed job works

    «««flow
    Coordinator plans the job -> Splits the input into partitions -> Workers process partitions in parallel -> Data is exchanged (shuffled) when needed -> Results combined -> Output written
    »»»
    - **Coordinator** (called the **driver** in Spark): decides what runs where and tracks progress.
    - **Workers:** do the actual computing on their pieces.
    - **Partitions:** the pieces of data. They're the unit of parallel work.
    - **Shuffle:** moving data between workers so that all records with the same key end up together, which group-bys and joins need.

    ## Why it's hard

    New engineers often assume the network is reliable, instant and free. None of that is true. So:
    - **Partial failure:** some machines fail while others keep going, and you can't always tell a slow machine from a dead one.
    - **No shared clock:** each machine's clock drifts, so ordering events across machines by timestamp is unreliable.
    - **The network is the bottleneck:** moving data costs far more time than computing on it.
    - **Stragglers:** one slow machine delays the whole step, because the step finishes only when the last piece is done.

    ## Design principles

    1. **Move as little data as possible:** filter and drop unneeded columns early, and send small tables to every machine instead of shuffling big ones.
    2. **Make tasks independent and repeatable,** so a failed task can simply be re-run elsewhere.
    3. **Make outputs safe to write twice** (idempotent), so retries don't duplicate data.
    4. **Balance the pieces:** avoid one partition being much bigger than the rest (called **skew**).
    5. **Expect failures:** retries, checkpoints.
    6. **Prefer fewer, larger tasks** over millions of tiny ones, because each task has fixed overhead.

    ## One level deeper: why more machines doesn't always help

    If part of a job can only run on one machine (for example collecting all results onto the driver, or sorting everything into one final file), that part sets the limit. If 10% of the work can't be split, no cluster can make the job more than 10 times faster. This is called **Amdahl's law**.

    ## Common mistakes

    - **Collecting a huge result onto the driver** (Spark collect()), which crashes it.
    - **Random or time-based values in tasks,** which give different results when a task is retried.
    - **Calling an external API for every row inside a task,** which repeats on retries and overloads the API.

    ## Interview answers

    - **"What makes distributed systems hard?"** "Partial failures, network cost and delays, no shared clock, coordination, and stragglers where one slow machine holds up the whole step."
    - **"How do you design a job to run well on a cluster?"** "Minimise data movement, keep tasks independent and repeatable, write idempotently, balance partitions to avoid skew, and avoid sending everything to one machine."
  `),

  diststore: A(`
    > **In one line:** distributed storage spreads data across many machines, so it can grow without limit, survive machine failures and be read in parallel. The two kinds you'll meet are **HDFS** (Hadoop's file system) and **cloud object storage** (Amazon S3, Azure ADLS Gen2, Google Cloud Storage). Object storage is now the default for data lakes.

    ## HDFS (Hadoop Distributed File System)

    - Files are split into large **blocks** (128 MB by default), and **each block is copied to 3 different machines**.
    - A **NameNode** keeps the map of which blocks make up which file and where they are. **DataNodes** store the blocks.
    - Processing runs on the same machines that store the data. This is called **data locality**: move the computation to the data, not the data to the computation.
    - To add storage, you add machines, which also adds compute, whether you need it or not.

    ## Cloud object storage (S3, ADLS, GCS)

    - Data is stored as **objects** (a file's bytes plus some information about it), identified by a key like bronze/claims/2026-11-26/part-0001.parquet, inside containers or buckets.
    - "Folders" are really just name prefixes. The exception is **ADLS Gen2 with hierarchical namespace**, which has real folders and fast, all-at-once renames.
    - **Extremely durable** (designed for "11 nines"), effectively unlimited, accessed over the web (HTTP), and you pay per GB stored plus per request.
    - **Storage and compute are separate:** any number of Spark clusters, warehouses or tools can read the same data, and you can shut the compute down while the data stays.

    ## HDFS vs object storage

    | | HDFS | Object storage |
    |---|---|---|
    | Growing | Add machines (storage and compute together) | Independent and effectively unlimited |
    | Cost | Machines running 24/7 | Pay for what you store and request |
    | Durability | 3 copies within one cluster | Very high, across zones |
    | Operations | You run it | The cloud provider runs it |
    | Renaming a folder | Instant | Slow on S3 (copy and delete each file); instant on ADLS Gen2 |
    | Lots of small files | Overloads the NameNode's memory | Costs many requests and slow listings |

    **Why this matters:** object stores can't change many files in one all-or-nothing step, and listing millions of files is slow. That's exactly why **table formats like Delta Lake and Iceberg** exist: they keep a transaction log that lists the table's files and makes changes all-or-nothing.

    ## Costs to watch

    - **Storage itself is cheap.** **Requests** (millions of tiny reads and listings) and **egress** (reading data from another region or cloud) are where bills surprise you. Small files multiply request costs.
    - **Storage tiers:** hot, cool and archive. Archive is very cheap, but reading from it takes hours to "rehydrate", so never put tables people query in archive.

    ## Interview answers

    - **"HDFS vs S3/ADLS for a data lake?"** "Object storage separates storage from compute, grows without limit, is managed and very durable, and you pay for what you use. HDFS couples storage and compute and must be operated yourself. Table formats like Delta make object storage behave like a reliable table store."
    - **"What is data locality and is it still relevant?"** "Running the computation on the machines that hold the data, as in HDFS. With cloud object storage, compute and storage are separate, so fast parallel network reads replaced it."
  `),

  cluster: A(`
    > **In one line:** a cluster is a group of machines working as one system. In Spark, one **driver** plans and coordinates the work, many **executors** on **worker nodes** do it, and a **cluster manager** hands out CPU and memory.

    ## The roles

    | Role | What it does |
    |---|---|
    | **Driver** | Runs your program, builds the plan, splits it into tasks, sends the tasks out, retries failures, collects small results |
    | **Executor** | A process on a worker machine with some CPU cores and memory; runs tasks, holds cached data |
    | **Task** | The smallest unit of work: one task processes one partition of data |
    | **Cluster manager** | Hands out machines and resources (YARN in Hadoop, Kubernetes, or Databricks' own) |

    ## How a Spark job runs

    1. You submit the application, and the **driver** starts.
    2. The driver asks for **executors**, for example 20 executors with 4 cores and 16 GB each.
    3. When your code needs a result, the driver turns the plan into **jobs, then stages, then tasks** (one task per partition).
    4. Tasks are sent to executor cores; executors read the data, compute, and write results.
    5. The driver tracks progress and retries failed tasks.
    6. When finished, the executors are released.

    ## Sizing basics

    - **How many tasks run at once = total executor cores.** 20 executors × 4 cores = 80 tasks at the same time.
    - **Partitions should be 2 to 4 times the number of cores,** each roughly 100-200 MB, so every core stays busy.
    - **Executor memory:** too little and data spills to disk, or the job runs out of memory; too much and garbage-collection pauses get long. 4 to 5 cores per executor is a common sweet spot.
    - **Driver memory** only needs to be large if you pull results back to it, which you should avoid.

    ## Cluster types on Databricks

    - **Job cluster:** created for one job run and shut down after. **Use for production:** cheaper and isolated.
    - **All-purpose cluster:** long-running and shared, for notebooks and development. Set auto-termination so it doesn't run (and cost money) overnight.
    - **Serverless:** Databricks manages the machines; it starts fast with nothing to size.

    ## Saving money (one level deeper)

    - **Autoscaling:** adds executors when tasks are waiting and removes idle ones. Great for batch jobs with uneven stages.
    - **Spot or low-priority machines** are 60-90% cheaper but can be taken away at any time. Fine for workers on batch jobs that can retry; **never for the driver**, because if the driver dies, the whole application dies.

    ## Common mistakes

    - **Driver runs out of memory** from collect() or toPandas() on big data.
    - **Executor runs out of memory** from a huge skewed partition.
    - **Idle cores** because there are fewer partitions than cores.
    - **Everything on one shared cluster,** where jobs slow each other down.

    ## Interview answers

    - **"Explain the Spark driver and executors."** "The driver runs the program, builds the plan, splits it into tasks and schedules them. Executors run on worker nodes and execute the tasks on partitions of data."
    - **"What decides how many tasks run in parallel?"** "The total number of executor cores. The number of partitions decides how many tasks exist in total."
    - **"Job cluster vs all-purpose cluster?"** "Job clusters are created per run and terminated after: cheaper and isolated, so they suit production. All-purpose clusters are shared and long-running, for interactive work."
  `),

  parallel: A(`
    > **In one line:** parallel processing splits data into **partitions** and processes them **at the same time** on many cores. **How many partitions there are, how big they are, and how the data is split** decides whether a job is fast, slow, or crashes.

    ## Partitions in Spark

    - A DataFrame is made of partitions, and **one task processes one partition**.
    - **When reading files,** Spark makes roughly one partition per 128 MB of data.
    - **After a shuffle** (a groupBy or join), there are 200 partitions by default (spark.sql.shuffle.partitions). Spark's **adaptive query execution (AQE)** usually adjusts this automatically, merging tiny partitions and splitting huge ones.
    - **When writing,** each partition writes at least one file.

    ## Getting the number right

    | Too few partitions | Too many partitions |
    |---|---|
    | Idle cores (8 partitions on 80 cores) | Overhead from managing millions of tiny tasks |
    | Huge partitions that spill to disk or run out of memory | Thousands of tiny output files |
    | One slow task holds everything up | The driver struggles to track all the tasks |

    **Rule of thumb:** about **2 to 4 partitions per core**, each roughly **100-200 MB**, and let AQE tune the shuffle partitions.

    ## repartition vs coalesce

    - **repartition(n)** or **repartition(column):** fully reshuffles the data into evenly sized partitions. It can increase or decrease the count, and can group by a key. It costs a shuffle.
    - **coalesce(n):** merges existing partitions **without a full shuffle**. It's cheap, but it can only decrease the count, and the result may be uneven.

    **Typical uses:**
    - coalesce before writing a **small** result, to avoid lots of tiny files.
    - repartition(date_column) before writing a table partitioned by date, so each date gets a few big files.

    **Trap:** coalesce(1) early in a job forces **the whole computation onto one core**, because it doesn't create a stage boundary.

    ## What limits parallelism

    Parallelism is capped by the narrowest point:
    - **One giant gzip file** can only be read by one task, because gzip can't be split.
    - **Kafka:** the number of topic partitions.
    - **Database reads (JDBC):** the numPartitions setting.
    - A window function with no PARTITION BY puts everything in one task.

    ## Common mistakes

    - **Many small input files** create thousands of tiny partitions. Compact them.
    - **One giant partition** from uneven keys (skew).
    - **Fixed partition settings** that suited small dev data but not big production data.

    ## Interview answers

    - **"repartition vs coalesce?"** "repartition does a full shuffle and can increase or decrease partitions evenly, or by a key. coalesce only decreases, by merging partitions without a full shuffle, so it's cheaper but can be uneven."
    - **"How many partitions should a job have?"** "Roughly 2 to 4 per core, each about 100-200 MB, and let AQE adjust shuffle partitions."
    - **"Why does my job write 10,000 tiny files?"** "Each partition writes its own files. I'd repartition by the output partition column or coalesce before writing, and compact with OPTIMIZE."
  `),

  shuffle: A(`
    > **In one line:** a **shuffle** moves data between machines so that **all records with the same key end up on the same machine**. Group-bys, joins, DISTINCT and sorting need it. It's the most expensive thing a distributed job does: data is written to disk, sent over the network and read back.

    ## Why shuffles are needed

    Dealer 14's claims are spread across 200 different partitions on different machines. To calculate SUM(amount) per dealer, all of dealer 14's rows must be brought together in one place. Moving them there is the shuffle.

    ## How it works (simply)

    1. **Map side:** each task works out which target partition each row belongs to (based on its key), optionally pre-sums values per key, and writes the rows to local disk grouped by target.
    2. **Stage boundary:** the next step can't start until every map task has finished.
    3. **Reduce side:** each task fetches its rows from **every** map task across the network, then continues.

    **Why it's expensive:** disk writes, network transfer, converting data to bytes and back, and a waiting point for all tasks. With 2,000 tasks on each side, that's up to 4 million small network fetches.

    ## What causes a shuffle

    | Operation | Shuffles? |
    |---|---|
    | select, filter, withColumn | No |
    | groupBy + aggregation, distinct, dropDuplicates | **Yes** |
    | join of two large tables | **Yes**, both sides |
    | **broadcast join** (one side small) | **No shuffle of the big table** |
    | orderBy (global sort) | Yes |
    | repartition | Yes |
    | window functions with PARTITION BY | Yes |
    | coalesce | No |

    ## How to reduce shuffle cost

    1. **Filter and select columns early,** so less data is shuffled.
    2. **Broadcast small tables** in joins: send a copy of the small table to every machine instead of shuffling the big one.
    3. **Pre-aggregate before joining:** sum the big table down to the join key first.
    4. **Avoid unnecessary repartition and orderBy calls.** Sort only at the end, if at all.
    5. **Handle skew** (one key with far more rows than the others).

    **Good news about sums and counts:** Spark pre-sums within each task before shuffling, so only one row per key per task moves. That's why SUM and COUNT scale well, while exact COUNT(DISTINCT) is heavier.

    ## Spotting shuffle problems in the Spark UI

    For each stage, look at **Shuffle Write** and **Shuffle Read** sizes, and **Spill** (data that didn't fit in memory). Warning signs: shuffle sizes bigger than the input data, lots of spill, or a few tasks far slower than the rest (skew).

    ## Interview answers

    - **"What is a shuffle and why is it expensive?"** "Redistributing data across machines so the same keys end up together, for group-bys and joins. It involves disk writes, network transfer and a stage boundary."
    - **"How do you avoid a shuffle in a join?"** "Broadcast the smaller table, so the large table doesn't move."
    - **"A stage shows 400 GB of shuffle for 100 GB of input. What do you check?"** "A join multiplying rows because of duplicate keys, missing pre-aggregation, or unnecessary repartitions."
  `),

  skew: A(`
    > **In one line:** **data skew** means some keys have **far more rows** than others. After a shuffle, one task gets a giant partition while the rest finish quickly, and the whole step waits for that one slow task. It's the most common reason a Spark job is slow, and **adding machines doesn't fix it**.

    ## How to recognise it

    - In the **Spark UI**, most tasks in a stage take seconds, but one or two take tens of minutes.
    - The biggest task's input is 50-100 times the median.
    - The job seems stuck at "199/200 tasks complete".
    - One executor runs out of memory while the others are idle.

    ## Where it comes from

    - **Hot keys:** one dealer with 40% of all claims, or one very common engine model.
    - **NULL or placeholder keys:** every row with a missing dealer_id (NULL, 0 or "UNKNOWN") lands in the same partition. These are the most common hot keys, and usually shouldn't be joined at all.
    - **One huge day,** for example a backfill.
    - **A hot key on both sides of a join:** 10,000 × 10,000 rows = 100 million rows for one key.

    ## Why adding machines doesn't help

    All rows for one key must be processed together, so the giant partition still runs on **one core**, however many machines you add. Increasing the number of shuffle partitions doesn't help either, because all of that key's rows still go to the same partition.

    ## Fixes, from easiest to most manual

    | Fix | How | When |
    |---|---|---|
    | **Filter out junk keys** | Remove or handle NULL and placeholder keys before the join | NULLs never match in an inner join anyway |
    | **Broadcast join** | Send the small table to every machine, so nothing is shuffled by key | One side is small |
    | **AQE skew join** | Spark's adaptive execution automatically splits oversized partitions (on by default in Spark 3+) | Joins |
    | **Salting** | Split a hot key into N sub-keys with a random number, then combine the results | Big-to-big joins or group-bys with hot keys |
    | **Handle hot keys separately** | Process the few giant keys on their own path, then union with the rest | A few known giant keys |

    ## Salting, simply

    Dealer 14 has 5 million rows. Add a "salt" column with a random number from 0 to 9, so the rows become (14, 0), (14, 1) … (14, 9). Now they're spread over 10 tasks instead of 1.
    - **For a group-by:** sum by (dealer, salt) first, then sum those results by dealer.
    - **For a join:** the other table's rows for dealer 14 must be copied 10 times, once per salt value, so they can still match.

    ## Interview answers

    - **"What is data skew and how do you detect it?"** "Some keys have far more rows than others, so one task takes much longer. In the Spark UI, the max task time and input are far above the median."
    - **"How do you fix a skewed join?"** "Filter or handle NULL keys, broadcast the smaller side if possible, rely on AQE skew join handling, or salt the hot keys."
    - **"Why doesn't adding nodes fix skew?"** "All rows for the hot key still go to one task on one core. More nodes only help the tasks that were already fast."
  `),

  faulttol: A(`
    > **In one line:** fault tolerance is a system's ability to **keep working correctly when parts of it fail**. Data systems achieve it in two ways: **keeping copies** (replication), and **being able to redo work** (recomputing, retrying, replaying from logs and checkpoints).

    ## The two strategies

    | Strategy | How | Examples | Cost |
    |---|---|---|---|
    | **Keep copies** | Store every piece of data on several machines | HDFS (3 copies of each block), Kafka replicas, cloud storage | Extra storage |
    | **Redo the work** | Remember how data was produced, and rebuild lost pieces | Spark recomputing lost partitions, re-running failed tasks, replaying Kafka or bronze | Extra compute time |

    Plus **checkpoints:** saving progress regularly, so recovery doesn't start from zero.

    ## How each system copes with failure

    - **HDFS:** if a machine dies, the NameNode re-copies its blocks from the surviving copies.
    - **Spark:**
      - A failed task is retried on another executor, up to 4 times.
      - A lost partition is **recomputed** from its **lineage**, the recorded chain of steps that produced it.
      - If shuffle files were lost with an executor, the step that produced them is re-run.
    - **Spark Structured Streaming:** saves its Kafka positions and state to a **checkpoint** after each micro-batch. After a crash, it restarts from the last checkpoint. With a sink that's safe to re-write (like Delta), the result is exactly-once.
    - **Kafka:** each partition is copied to several servers. If the leader dies, an up-to-date copy takes over, and consumers continue from their saved positions.
    - **Orchestrators:** retry failed tasks, which is safe if the tasks are idempotent.

    ## Why recomputing needs deterministic inputs (one level deeper)

    Recomputing a lost piece only gives the same result if:
    - the inputs are still there and unchanged (files in storage, data in Kafka), and
    - the steps are deterministic (no random values or current time).

    Reading "the latest data" from a live API can't be recomputed identically. **Land the data first** (bronze), then process it.

    ## Common mistakes

    - **Very long chains of steps** (for example iterative loops) make recomputation slow. Checkpoint, or save intermediate results.
    - **Deleting or sharing a streaming checkpoint** causes duplicates or missing data on restart.
    - **Correlated failures:** all copies in the same zone, or a bad configuration pushed to every machine. Copies don't help then.

    ## Interview answers

    - **"How does Spark recover from losing an executor?"** "Its tasks are retried elsewhere, lost partitions are recomputed from lineage, and steps whose shuffle files were lost are re-run."
    - **"How does Structured Streaming recover after a crash?"** "It restarts from the offsets and state saved in its checkpoint and replays from the source. With an idempotent sink like Delta, results are exactly-once."
    - **"Replication vs recomputation?"** "Replication costs storage but recovers instantly; recomputation costs compute time but needs no extra copies."
  `),

  tputlat: A(`
    > **In one line:** **latency** is how long **one** item takes from start to finish. **Throughput** is how **many** items the system handles per second. Grouping items into batches raises throughput but adds latency. Tuning a data system is mostly choosing the right balance.

    ## The intuition

    **A bus vs taxis.** A bus carries 60 people efficiently, but each person waits for it to fill up and stop at every stop: high throughput, higher latency. A taxi leaves immediately: low latency, but fewer people moved per rupee.

    ## Where the trade-off appears

    | Setting | More batching → | Less batching → |
    |---|---|---|
    | Kafka producer (linger.ms, batch.size) | More throughput, better compression, more delay | Lower delay, more requests |
    | Streaming trigger interval | Bigger, more efficient micro-batches, fewer files | Fresher data, more overhead, more small files |
    | Database inserts | 10,000 rows per insert | One row per insert |
    | File sizes | Fewer, bigger files | Many small files |

    ## Measuring it

    - **Latency as percentiles:** p50 (the median), p95 and p99. *Why not the average?* The slow tail is what users notice and what breaks SLAs. A good average can hide a terrible p99. (The Turbofan project's report prints p50, p95 and p99.)
    - **Throughput:** records per second or MB per second.
    - **Capacity:** the highest throughput the system sustains before latency shoots up. Run normally at well below it (around 50-70%), leaving room for spikes.
    - **Lag:** if data arrives faster than it's processed, a backlog builds and latency keeps growing. Watch the lag trend.

    ## A useful rule (Little's law)

    **Items in flight = throughput × latency.** At 10,000 events per second with 5 seconds of end-to-end delay, about 50,000 events are inside the system at any moment, in buffers and state. Memory must hold them.

    ## Design guidance

    - Decide what matters for each use: **dashboards and ML training** need throughput; **alerts and user-facing features** need low latency.
    - **Batch where it's cheap** (ingestion, writes), and keep the time-critical path short.
    - **Tune batching to the latency target, not to zero.**

    ## Interview answers

    - **"Throughput vs latency?"** "Latency is the time for one item; throughput is items per second. Batching raises throughput but adds latency, so I tune it to the latency requirement."
    - **"My streaming job's latency keeps growing during the day. Why?"** "Input is arriving faster than it's processed, so lag builds up. It could be skew, growing state, or slow small-file writes. I'd add partitions and consumers, fix the bottleneck, or tune batching."
  `),

  eventual: A(`
    > **In one line:** **eventual consistency** means that after a change, copies of the data may **disagree for a short while**, but if no new changes arrive, they **all end up the same**. It gives speed and availability at the cost of sometimes **reading slightly old data**.

    ## A simple example

    You update your profile picture on a social app. Your friend in another country still sees the old picture for a few seconds, because the update hasn't reached the copy of the data near them yet. Soon everyone sees the new one. That's eventual consistency.

    ## Strong vs eventual

    - **Strong consistency:** every read sees the latest saved value, as if there were only one copy. Safer, but slower, because copies must coordinate.
    - **Eventual consistency:** reads may be briefly out of date. Faster and more available.
    - **Read-your-own-writes** is a common middle ground: **you** always see your own changes, even if others see them a moment later.

    ## Where a data engineer meets it

    - **Read replicas and CDC:** a copy of a database, or a CDC-fed table, is always slightly behind the source.
    - **Caches** in front of databases and APIs.
    - **NoSQL databases** like Cassandra at low consistency settings.
    - **The analytics platform itself:** your warehouse is "eventually consistent" with the business systems, since data shows up minutes or hours later. **Dashboards should show "data as of" a time,** rather than pretending to be live.

    ## Living with it

    - **Know how stale data can get** (seconds? minutes?) and monitor the lag.
    - **Process data in a way that tolerates ordering issues:** use versions or sequence numbers, and apply a change only if it's newer than what you have.
    - **Reconcile periodically.**
    - **Choose strong consistency where it matters** (payments, stock reservations) and eventual consistency where it doesn't (counts on a dashboard, sensor data).

    ## When two places change the same record

    - **Last write wins** by timestamp: simple, but clock differences can silently drop real updates.
    - Most data pipelines avoid this problem by having **one writer per key**, and using the source's sequence numbers.

    ## Interview answers

    - **"What is eventual consistency? Where would you accept it?"** "Copies may briefly disagree but converge when changes stop. Fine for dashboards, telemetry and caches; not for balances or inventory reservations."
    - **"A user saves a change, refreshes, and sees the old data. Why?"** "The read hit a replica that hadn't received the change yet. Fix it by reading from the primary for that user, or with read-your-writes guarantees."
  `),

  cap: A(`
    > **In one line:** the **CAP theorem** says that when the network between parts of a distributed database breaks, the database must choose between **Consistency** (refuse to answer rather than give old data) and **Availability** (always answer, even with possibly old data). It can't guarantee both during the break.

    ## The three letters

    - **C, Consistency:** every read gets the latest value, or an error. (This is **not** the C in ACID, which is about rules.)
    - **A, Availability:** every request gets an answer, not an error.
    - **P, Partition tolerance:** the system keeps working even when the network between its machines breaks (a **network partition**).

    Network breaks **do** happen in real systems, so P isn't optional. The real choice is **C or A when the network breaks**.

    ## A simple example

    Your database has copies in Mumbai and Frankfurt, and the link between them goes down. A write arrives in Mumbai.
    - **Choosing C:** Frankfurt refuses reads (or Mumbai refuses the write), because it can't guarantee its copy is current. No wrong answers, but some requests fail.
    - **Choosing A:** both keep answering. Frankfurt may return the old value, and the two sides sort out their differences when the link comes back.

    **Examples:**
    - CP systems (prefer consistency): ZooKeeper, HBase, Google Spanner.
    - AP systems (prefer availability): Cassandra and DynamoDB at their default settings, DNS.
    - **Many systems let you choose per request:** in Cassandra, a QUORUM (majority) read behaves more like CP, and a ONE read like AP.

    ## PACELC: the everyday version

    Network breaks are rare, but there's also a constant trade-off when everything is healthy. Keeping copies in sync means waiting for other machines, which adds delay. So **Else** (no break), systems choose between **Latency** and **Consistency**. That's all PACELC adds.

    ## Why a data engineer should care

    - **Kafka settings express the same trade-off:** acks=all with min.insync.replicas=2 means a write isn't confirmed until at least 2 copies have it. Writes fail if too few copies are available (consistency over availability), but no confirmed data is lost.
    - **Serving data to apps:** is a health score 2 seconds old acceptable? Usually yes, so AP is fine. Reserving the last spare part in stock? No, so CP.

    ## Common misunderstandings

    - **"Pick 2 of 3":** there's no real "CA" distributed system, because network breaks will happen.
    - **CAP's C is not ACID's C.**
    - **CAP is about behaviour during a network break,** not everyday speed. That's PACELC.

    ## Interview answers

    - **"Explain CAP with an example."** "Two data centres lose their connection and a write arrives on one side. A consistent system refuses requests it can't answer correctly; an available system answers anyway with possibly stale data, and reconciles later."
    - **"Is Cassandra CP or AP?"** "AP by default, but tunable per request: quorum reads and writes make it behave more consistently."
  `),

  semantics: C(`
    > **In one line:** delivery guarantees describe what happens to messages when something fails. **At-most-once:** a message might be lost, but is never duplicated. **At-least-once:** never lost, but might be duplicated. **Exactly-once:** each message affects the result exactly once. In practice, exactly-once is achieved as **at-least-once delivery plus processing that's safe to repeat**.

    ## It depends on when progress is saved

    A consumer reads a message, processes it (for example writes it to a table), and saves its position (the **offset**) so it knows where to continue after a restart.

    | Order of steps | If it crashes in between | Guarantee |
    |---|---|---|
    | Save position, **then** process | The message is never processed | **At-most-once** (data lost) |
    | Process, **then** save position | The message is processed **again** after the restart | **At-least-once** (duplicates) |
    | Save the output and the position **together**, in one step, or write in a repeat-safe way | Neither loss nor double effect | **Effectively exactly-once** |

    ## When to use each

    - **At-most-once:** when losing a little is fine, like sampled metrics for a live chart.
    - **At-least-once:** the default for most pipelines. You **must** deduplicate, or write idempotently, downstream.
    - **Exactly-once:** when duplicates or losses are unacceptable: money, billing counts, warranty claims.

    ## How exactly-once is actually achieved

    You need all three:
    1. **A source you can replay from a position:** Kafka offsets, a list of processed files, or bronze table versions.
    2. **Progress saved durably:** the positions (and any state) in a checkpoint.
    3. **A sink that's safe to re-write:**
       - **Idempotent:** MERGE on a unique key, insert only if the event ID is new, or overwrite by partition.
       - **Transactional:** the output and the progress are committed together.

    **Spark Structured Streaming into Delta Lake is exactly-once** because the Kafka offsets for each micro-batch are saved in the checkpoint, and Delta records each batch's ID in its log. If a batch is replayed after a crash, Delta recognises it and doesn't write it twice.

    ## Kafka's own features (one level deeper)

    - **Idempotent producer** (enable.idempotence=true, on by default in recent versions): if the producer retries a send, Kafka discards the duplicate.
    - **Transactions:** a producer can write to several partitions and save its consumer positions in one all-or-nothing step. Readers using read_committed only see committed data.
    - These give exactly-once **within Kafka**. Writing to a database or lakehouse still needs an idempotent or transactional sink.

    ## Common mistakes

    - **Exactly-once inside, at-least-once at the edges.** Sending alert emails or calling APIs from a stream means a replay re-sends them. Use unique IDs per alert, or a "sent" table.
    - **foreachBatch in Spark is at-least-once** unless you make the write idempotent, for example with MERGE.
    - **Deleting or changing the checkpoint location** causes reprocessing from the start (duplicates) or from the latest position (lost data).
    - **Duplicates already in the source:** a device re-sends the same reading. Exactly-once processing won't remove those, so dedupe by an event ID set by the device.

    ## Interview answers

    - **"Explain at-most-once, at-least-once and exactly-once."** Use the table: it's about saving progress before or after processing, or both together.
    - **"How do you get exactly-once from Kafka into a Delta table?"** "Spark Structured Streaming with a checkpoint for the offsets, writing to Delta, which records batch IDs so replayed batches are skipped. For upserts, MERGE on a unique key in foreachBatch."
    - **"How did you prove exactly-once in your Turbofan project?"** "I killed the job mid-stream, restarted it, injected duplicates, then compared counts and distinct event IDs against a manifest: 54,787 sent, 54,787 in silver, no duplicates and nothing missing."
  `),

  sizing: A(`
    > **In one line:** back-of-envelope sizing turns a vague requirement like "10,000 engines sending data" into **numbers**: events per second, data per day, storage per year, and the partitions and cluster size you need, in two minutes on a whiteboard. Interviewers use it to see whether you can reason about scale.

    ## Numbers worth remembering

    | Fact | Value |
    |---|---|
    | Seconds in a day | 86,400 (about 100,000) |
    | 1 million events per day | About 12 per second on average |
    | Peak vs average | Plan for 2 to 10 times the average |
    | Parquet vs raw JSON or CSV | Usually 5 to 10 times smaller |
    | Copies | Kafka and HDFS keep 3 |
    | A Kafka partition | ~5-10 MB per second is a comfortable planning number |
    | A Spark task | Comfortable with ~100-200 MB of input |

    ## The method (say it out loud)

    1. **Clarify the inputs:** how many sources, how often each sends, how big each event is, how long to keep data, how spiky it is.
    2. **Events per second** = sources × events per source per second.
    3. **MB per second** = events per second × bytes per event.
    4. **Per day** = MB per second × 86,400.
    5. **Stored** = per day × days kept, ÷ compression, × copies.
    6. **What follows from it:** Kafka partitions (peak MB/s ÷ MB/s per partition, plus headroom), Spark tasks (data per run ÷ 128 MB), storage cost.
    7. **Sanity-check** the result and state your assumptions.

    ## Worked example: engine telemetry

    - 10,000 engines × 1 reading per second = **10,000 events per second**. Peak at 3× = 30,000 per second.
    - × 500 bytes per JSON event = **5 MB per second** (15 MB per second at peak).
    - × 86,400 seconds = **about 432 GB per day** of raw JSON.
    - As Parquet, about 8 times smaller: **about 54 GB per day**, roughly **20 TB per year**.
    - **Kafka:** 15 MB per second at peak ÷ 5 MB per partition = 3 partitions minimum, so choose **12** for headroom and parallel consumers. Keeping 7 days of raw data: 432 GB × 7 × 3 copies ≈ **9 TB** of broker storage.
    - **Daily Spark batch:** 54 GB ÷ 128 MB ≈ **420 tasks**, so a cluster with about 100 cores finishes in a few rounds.

    ## Follow-ups interviewers ask

    - **Bursts:** a fleet reconnects and uploads a day of buffered data at once.
    - **Hot keys:** one engine sends 100 times more data than the others.
    - **Small files:** a 10-second trigger × 12 partitions creates about 100,000 files a day without compaction.
    - **Growth:** the fleet doubles every year.
    - **Queries:** a dashboard scanning a whole year without partition filters reads 20 TB each time.

    ## Interview tip

    Say your assumptions out loud, round aggressively, and sanity-check. **Interviewers grade the reasoning, not the exact number.**
  `),

  sysdesign: C(`
    > **In one line:** designing a data pipeline end to end means walking from **requirements** to **sources, ingestion, storage, processing, serving, quality, orchestration, security, operations and cost**, and explaining your trade-offs at each step. Interviews test **how you structure your thinking** more than which tools you name.

    ## A framework to use every time (say the steps out loud)

    1. **Clarify the requirements (spend about 5 minutes asking questions):**
       - Who uses the data, and for what decisions?
       - How fresh must it be: real time, every few minutes, daily?
       - How much data, and how fast is it growing? What are the peaks?
       - What are the sources? How do they change? Do records get deleted? How good is their quality?
       - How exact must it be? Are provisional numbers OK? Is exactly-once needed?
       - How much history, and are there compliance rules (personal data, export control)?
       - What's the budget, and what platform and skills does the team already have?
    2. **Size it** (back-of-envelope numbers).
    3. **Draw the architecture:** sources → ingestion → storage layers → processing → serving → users.
    4. **Go deep on the hard parts:** usually incremental loading or CDC, late data, deduplication, the data model and grain, and scaling the busiest paths.
    5. **Reliability:** idempotent steps, retries, quarantine, checkpoints, backfills, quality gates, reconciliation. Answer "what if this part fails?" for each component.
    6. **Operations:** orchestration, monitoring, alerting, SLAs, on-call, CI/CD.
    7. **Governance and security:** access control, personal data, catalog, lineage, retention.
    8. **Cost and trade-offs:** what you chose, what you rejected and why, and how it grows to 10 times the size.

    ## Worked outline: engine telemetry plus warranty analytics

    - **Requirements:** 10,000 engines sending 1 reading per second; fault alerts within 1 minute; daily engine health scores; claims analytics joining telemetry with CRM claims; 2 years of history; dealers can only see their own engines.
    - **Size:** about 10,000 events per second, about 430 GB a day raw, about 55 GB a day as Parquet.
    - **Ingestion:** devices → IoT Hub → Kafka or Event Hubs (12+ partitions, keyed by engine_id, with a schema registry). CRM claims via CDC, or incremental API pulls every 15 minutes.
    - **Storage (Delta on ADLS):**
      - **Bronze:** raw events and CDC changes.
      - **Silver:** deduplicated, typed readings, partitioned by date and clustered by engine_id; claims kept current via MERGE; dimensions with history.
      - **Gold:** daily engine health, the claims fact and dimensions, and aggregates for dashboards.
    - **Processing:** Spark Structured Streaming for bronze, silver and the alerts (event-time windows, watermarks, dedupe by event_id); batch Spark or dbt for gold.
    - **Serving:** Power BI on gold through a SQL warehouse, with row-level security per dealer; the latest health score in a fast store for the service app; feature tables for the failure model.
    - **Reliability:** checkpoints plus Delta for exactly-once; quarantine for bad readings; a lookback window for late data in the daily gold; replay from bronze; reconciling claims against the CRM.
    - **Operations:** Airflow or Databricks Workflows; alerts on lag, freshness, volume and quality; SLAs (gold ready by 06:00; 95% of alerts within 60 seconds); CI/CD with tests.
    - **Governance:** Unity Catalog with owners, tags for personal data in claims, lineage, and retention (raw readings 90 days, aggregates 2+ years).
    - **Cost:** autoscaling job clusters, compaction, downsampling old raw data, partition pruning.
    - **Trade-offs:** streaming only for alerts and bronze, batch for analytics; one lakehouse instead of a separate lake and warehouse, to avoid copies.

    ## What interviewers look for

    - You **ask questions before designing.**
    - You **state assumptions and numbers.**
    - You **justify each choice and name an alternative.** For example: "I'd use a micro-batch every minute instead of continuous streaming, because the SLA is 5 minutes and it halves cost and complexity."
    - You think about **failure**, not just the happy path.
    - You keep it **as simple as the requirements allow.**

    ## Typical follow-ups

    "What if the volume grows 10 times?", "What if the source sends duplicates?", "How do you backfill?", "How do you know the numbers are correct?" Answer with the mechanism: partitions and autoscaling, dedupe plus idempotent MERGE, parameterised idempotent runs from bronze, and reconciliation plus quality checks.
  `),
};
