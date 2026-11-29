const { T } = require('../_t.cjs');
const C = md => ({ ...T(md), level: 'core' });
const A = md => ({ ...T(md), level: 'aware' });

module.exports = {
  sparkwhat: C(`
    > **In one line:** **Apache Spark** is an engine for processing **very large data in parallel across many machines**. You write code (in PySpark, SQL or Scala) as if working with one table, and Spark splits the data into pieces and processes them at the same time on a cluster. Databricks is built on Spark.

    ## Why Spark exists

    One computer can only hold and process so much. If you have 2 TB of engine telemetry, a laptop with pandas can't even load it. Spark splits the data into many **partitions** (chunks) and gives them to many machines to process at once. Twenty machines each handling 100 GB finish far faster than one machine handling 2 TB.

    ## Why it replaced Hadoop MapReduce

    MapReduce wrote intermediate results to disk after every step, which is slow. Spark keeps data **in memory** between steps where it can, and plans the whole job before running it, so it's often many times faster. It also offers one engine for batch work, SQL, streaming and ML.

    ## What you can do with it

    - **Spark SQL / DataFrames:** filter, join, aggregate big tables. This is what data engineers use 90% of the time.
    - **Structured Streaming:** process data continuously as it arrives.
    - **MLlib:** machine learning on big data.

    ## A tiny PySpark example

    «««python
    claims = spark.read.table("silver.claims")
    result = (claims
              .filter(claims.status == "APPROVED")
              .groupBy("engine_model")
              .agg({"claim_amount": "sum"}))
    result.write.mode("overwrite").saveAsTable("gold.approved_by_model")
    »»»
    The same thing in Spark SQL:
    «««sql
    SELECT engine_model, SUM(claim_amount) AS total
    FROM silver.claims
    WHERE status = 'APPROVED'
    GROUP BY engine_model;
    »»»

    ## When you don't need Spark

    For small data (a few GB or less), plain SQL in a database or pandas is simpler and often faster, because Spark has overhead for planning and coordinating machines.

    ## Interview answers

    - **"What is Spark?"** "A distributed engine that processes large datasets in parallel across a cluster, keeping data in memory where possible, with APIs for SQL, DataFrames, streaming and ML."
    - **"Why Spark over pandas?"** "pandas runs on one machine and needs the data to fit in its memory; Spark spreads the data and work across many machines, so it handles data far larger than one machine."
  `),

  sparkarch: C(`
    > **In one line:** a Spark application has one **driver** (the coordinator that plans the work) and many **executors** (worker processes that do the work). The driver splits a job into **stages**, and each stage into **tasks**, one task per **partition** of data, and the executors run those tasks in parallel.

    ## The parts

    - **Driver:** runs your main program, builds the plan, sends tasks out and collects results. There's only one, so if you pull a huge result back to it (with collect()), it runs out of memory.
    - **Executors:** processes on the worker machines. Each has some memory and some **cores**, and each core runs one task at a time.
    - **Cluster manager:** hands out machines (in Databricks this is handled for you).

    ## Job, stage, task, partition

    - **Partition:** one chunk of the data. A 10 GB table might be 80 partitions of about 128 MB each.
    - **Task:** the work done on one partition. 80 partitions means 80 tasks.
    - **Stage:** a group of tasks that can run without moving data between machines. A new stage begins whenever data must be **shuffled** (reorganised across machines, for example for a groupBy or join).
    - **Job:** everything triggered by one **action** (like write or count).

    **Example:** reading claims, filtering and then grouping by model is one job with two stages: stage 1 reads and filters each partition; then a shuffle moves all rows of the same model to the same place; stage 2 adds them up.

    **How parallel is it?** With 5 executors × 4 cores, 20 tasks run at once. 80 tasks run in about 4 waves.

    ## Interview answers

    - **"Explain Spark architecture."** "A driver plans the job and schedules tasks; executors on worker nodes run tasks in parallel, one per partition per core. Jobs split into stages at shuffle boundaries, and stages into tasks."
    - **"What happens if you collect() a huge DataFrame?"** "All the data is pulled to the driver, which can run out of memory and crash the job. Write it to a table or take a small sample instead."
  `),

  rdddf: C(`
    > **In one line:** an **RDD** is Spark's original low-level building block, a distributed collection of objects with no column structure. A **DataFrame** is a distributed table with **named columns and types**, which Spark can optimise automatically. Today you almost always use **DataFrames** (or Spark SQL).

    ## The difference that matters

    - **RDD:** Spark just sees "some Python objects" and runs your functions on them. It can't understand what you're doing, so it can't optimise it.
    - **DataFrame:** Spark knows the columns and types and what each step does (filter, join, aggregate). Its optimiser (**Catalyst**) can reorder steps, push filters down to the files, read only needed columns and pick the best join method.
    - **Result:** DataFrame code is usually much faster and also shorter and easier to read.

    | | RDD | DataFrame |
    |---|---|---|
    | Structure | None (objects) | Named, typed columns |
    | Optimised automatically | No | Yes (Catalyst) |
    | Written as | Functions like map, reduce | Column operations or SQL |
    | Use today | Rarely, for special low-level cases | Almost always |

    **Dataset** is the typed version of a DataFrame in Scala and Java. In PySpark you only use DataFrames.

    ## Interview answer

    - **"RDD vs DataFrame?"** "An RDD is a low-level distributed collection without a schema, so Spark can't optimise it. A DataFrame has named, typed columns, so the Catalyst optimiser can plan it efficiently. I use DataFrames or Spark SQL."
  `),

  lazy: C(`
    > **In one line:** Spark is **lazy**: **transformations** (filter, select, join, groupBy) only build up a plan and don't run anything. Work happens only when you call an **action** (count, show, write, collect). Waiting lets Spark see the whole plan and optimise it before running.

    ## Transformations vs actions

    | Transformations (build the plan) | Actions (run the plan) |
    |---|---|
    | select, filter / where, withColumn | show, count, collect, take |
    | join, groupBy, agg, orderBy | write / saveAsTable |
    | distinct, union, dropDuplicates | foreach |

    ## Why lazy is useful

    Because Spark sees the whole plan first, it can:
    - **push filters down** to read only matching data from files;
    - **read only the needed columns** from Parquet;
    - **combine steps** so data is read once instead of several times;
    - **pick the best join method.**

    ## A gotcha

    If you call several actions on the same DataFrame, Spark **recomputes the whole plan each time**, re-reading the source. If you'll reuse a result several times, **cache** it (see the Cache topic).

    ## Interview answer

    - **"What is lazy evaluation?"** "Transformations just build a plan; nothing runs until an action like write or count. This lets Spark optimise the whole plan, for example pushing filters down and reading only needed columns."
  `),

  dag: A(`
    > **In one line:** the **DAG (directed acyclic graph)** is Spark's plan of steps: boxes for operations, arrows for the data flowing between them, never looping back. Spark turns your code into a DAG, splits it into **stages** at every shuffle, and runs the stages in order.

    ## How a query becomes work

    1. You write DataFrame code or SQL.
    2. Spark builds a **logical plan** (what to do).
    3. The **Catalyst optimiser** improves it (pushing filters down, pruning columns).
    4. Spark picks a **physical plan** (how to do it, e.g. which join type).
    5. The plan becomes a DAG of stages and tasks, which run on executors.

    You can see the plan with **df.explain()** and the DAG of stages in the **Spark UI**.

    **Fault tolerance link:** because Spark remembers the DAG (the "lineage" of each partition), it can recompute a lost partition from its inputs if a machine fails.

    ## Interview answer

    - **"What is the DAG in Spark?"** "The graph of operations Spark builds from your code. It's split into stages at shuffle boundaries and executed as tasks; it also lets Spark recompute lost partitions."
  `),

  narrowwide: C(`
    > **In one line:** a **narrow** transformation works on each partition by itself (filter, select, withColumn), so no data moves between machines. A **wide** transformation needs rows from many partitions brought together (groupBy, join, distinct, orderBy), which forces a **shuffle**: data is written, sent over the network and re-read. Shuffles are the **most expensive** part of most Spark jobs.

    ## The difference, with an example

    - **filter(status = 'APPROVED')** is **narrow**: each partition checks its own rows. Nothing moves.
    - **groupBy("engine_model").sum("claim_amount")** is **wide**: rows for model "X15" are spread across all partitions, so Spark must **shuffle** them so that all "X15" rows end up together before adding them up.

    | Narrow (cheap) | Wide (causes a shuffle) |
    |---|---|
    | select, filter, withColumn | groupBy / agg |
    | map-like column work | join (unless one side is broadcast) |
    | union | distinct, dropDuplicates |
    | | orderBy, repartition |

    ## What is data skew?

    **Skew** means one key has far more rows than the others. For example, 40% of all claims come from one big dealer. After the shuffle, that dealer's rows all go to **one task**. That task takes 30 minutes while the others take 30 seconds, and the whole stage waits for the slowest task.
    - **Fixes:** let Spark's **AQE** split skewed partitions automatically; **broadcast** the small table in a join; or add a random "salt" number to the big key to spread it over several tasks.

    ## Reducing shuffle cost

    - **Filter and select columns early,** so less data is shuffled.
    - **Broadcast small tables** in joins, so the big table doesn't move.
    - **Avoid unnecessary distinct or orderBy** in the middle of a pipeline.

    ## Interview answers

    - **"Narrow vs wide transformations?"** "Narrow ones work within each partition, like filter or select. Wide ones need data from many partitions, like groupBy or join, and cause a shuffle across the network, which is expensive and starts a new stage."
    - **"What is data skew and how do you handle it?"** "When some keys have far more rows than others, so one task does most of the work. Handle it with AQE skew-join handling, broadcasting the small side, or salting the hot key."
  `),

  cache: A(`
    > **In one line:** **cache()** / **persist()** tells Spark to **keep a DataFrame in memory (or on disk) after it's first computed**, so later actions reuse it instead of recomputing it from the source. It helps only when the **same result is used several times**.

    ## When it helps and when it doesn't

    - **Helps:** you compute a cleaned DataFrame and then use it for three different aggregations and a write. Without caching, Spark rereads and recleans the source four times.
    - **Doesn't help:** a result you use once. Caching just wastes memory and time.
    - **Can hurt:** caching something huge can push other data out of memory and cause spilling to disk.

    «««python
    clean = raw.filter("claim_amount > 0").dropDuplicates(["claim_id"]).cache()
    clean.count()                       # first action fills the cache
    by_model = clean.groupBy("engine_model").count()
    by_dealer = clean.groupBy("dealer_id").count()
    clean.unpersist()                   # free memory when done
    »»»

    **Storage levels:** cache() uses memory and spills to disk if needed; persist() lets you choose (memory only, disk only, and so on). On Databricks, the **disk cache** also automatically caches Parquet and Delta files on the workers' local SSDs.

    ## Interview answer

    - **"When would you cache a DataFrame?"** "When it's expensive to compute and reused by several actions. Not for results used once, and I unpersist it when done."
  `),

  sparkft: A(`
    > **In one line:** Spark recovers from failures automatically. If a task or machine fails, Spark **reruns the lost tasks** on another executor, rebuilding lost partitions from the **lineage** (the recorded steps that produced them). For streaming, **checkpoints** let a job resume where it stopped.

    ## How it works

    - Each partition remembers **how it was made** (read file X, filter, then map). If the executor holding it dies, Spark repeats just those steps for just that partition.
    - **Failed tasks are retried** (by default up to 4 times) before the job fails.
    - **Shuffle files** are kept so later stages can reread them; if they're lost, Spark recomputes the earlier stage.
    - **The driver is the weak point:** if the driver fails, the application fails, and the scheduler (e.g. a Databricks Job with retries) must restart it.

    ## For pipelines

    Make jobs **idempotent** (safe to rerun), for example MERGE on a key or overwrite a partition, so a restarted job doesn't create duplicates. Streaming jobs use a **checkpoint folder** that records progress, so after a restart they continue from the last processed point.

    ## Interview answer

    - **"How is Spark fault tolerant?"** "It tracks the lineage of each partition and recomputes only lost partitions on other executors, retrying failed tasks. Streaming uses checkpoints to resume. The driver is a single point of failure handled by job retries."
  `),

  sparksql: A(`
    > **In one line:** **Spark SQL** lets you query big data with normal SQL, and it runs on the same engine and optimiser as DataFrames, so SQL and PySpark are equally fast. You can mix them freely.

    ## Using it

    «««python
    claims = spark.read.table("silver.claims")
    claims.createOrReplaceTempView("claims_v")

    top = spark.sql("""
      SELECT dealer_id, COUNT(*) AS n
      FROM claims_v
      WHERE claim_date >= '2026-01-01'
      GROUP BY dealer_id
      ORDER BY n DESC
      LIMIT 10
    """)
    »»»

    - **Temp view:** gives a DataFrame a name for SQL within the current session.
    - **Tables in Unity Catalog** (catalog.schema.table) can be queried directly with SQL from notebooks, SQL warehouses and BI tools.
    - **Same engine:** Spark turns both SQL and DataFrame code into the same optimised plan.

    **Choosing between them:** SQL is great for readable transformations and is shared with analysts; PySpark is better when you need loops, functions, parameters or complex logic. Many teams write gold models in SQL and ingestion logic in PySpark.

    ## Interview answer

    - **"Is Spark SQL slower than DataFrames?"** "No, both go through the same Catalyst optimiser and produce the same plan; choose whichever is clearer."
  `),

  sss: A(`
    > **In one line:** **Structured Streaming** is Spark's way of processing data **continuously** as it arrives (from Kafka, Event Hubs or new files), using the same DataFrame code as batch. Spark treats the stream as a table that keeps growing and processes new rows in small **micro-batches**, tracking progress in a **checkpoint**.

    ## A short example

    «««python
    stream = (spark.readStream.format("kafka")
              .option("subscribe", "engine-telemetry")
              .load())

    (stream.selectExpr("CAST(value AS STRING) AS json")
           .writeStream
           .option("checkpointLocation", "/chk/telemetry_bronze")
           .trigger(processingTime="1 minute")
           .toTable("bronze.telemetry"))
    »»»

    ## Words to know

    - **Micro-batch:** every trigger interval (e.g. 1 minute), Spark processes the rows that arrived since the last batch.
    - **Checkpoint:** a folder recording which data has been processed. After a crash, the job resumes from there. Each stream needs its own checkpoint.
    - **Trigger:** how often to run: every N seconds or minutes, or **availableNow**, which processes everything new and then stops. That's a cheap way to run "incremental batch" jobs on a schedule.
    - **Output modes:** append (only new rows), update (changed aggregates), complete (the whole result).
    - **Watermark:** how long to wait for late events before finalising a time window, e.g. withWatermark("event_time", "10 minutes"). It also lets Spark discard old state.
    - **Exactly-once into Delta:** with a checkpoint and a Delta sink, each micro-batch is written exactly once even after restarts.

    ## Kafka source options you'll set

    | Option | What it does | Why it matters |
    |---|---|---|
    | **kafka.bootstrap.servers** | Where Kafka is | On Azure this is the Event Hubs Kafka endpoint (port 9093, with SASL settings) |
    | **subscribe** | Which topic(s) to read | |
    | **startingOffsets** | Where a **brand-new** query starts: earliest or latest | Used only on the very first run. After that, the **checkpoint** decides, so changing this later does nothing |
    | **maxOffsetsPerTrigger** | Maximum events read per micro-batch | **Backpressure:** after downtime, a huge backlog is processed in steady, safe-sized batches instead of one giant batch that runs out of memory |
    | **failOnDataLoss** | Fail if offsets the job needs have already been deleted by Kafka retention | Keep true in production, so missing data is loud, not silent |

    The Kafka value arrives as **bytes**. You CAST it to a string and parse it with **from_json** and a fixed schema. Rows that fail to parse come out as null, which is how you detect malformed messages and send them to a **dead-letter table** instead of dropping them.

    ## foreachBatch: the production pattern for MERGE

    A streaming write can only append rows directly. To **upsert** (update the current state of each engine, or insert alerts only once), you use **foreachBatch**. Spark hands you each micro-batch as a normal DataFrame plus a batch ID, and you can run any batch code on it, such as a Delta MERGE:
    «««python
    def upsert_state(batch_df, batch_id):
        target = DeltaTable.forName(spark, "gold.engine_state")
        (target.alias("t")
               .merge(batch_df.alias("s"), "t.engine_id = s.engine_id")
               .whenMatchedUpdateAll()
               .whenNotMatchedInsertAll()
               .execute())

    (silver_stream.writeStream
        .foreachBatch(upsert_state)
        .option("checkpointLocation", "/chk/gold_state")
        .start())
    »»»
    **Why this stays exactly-once:** if the job crashes after the MERGE but before the checkpoint records the batch, Spark **reruns the same batch** on restart. MERGE on a key is **idempotent**, so running it twice gives the same table. (Plain appends inside foreachBatch are not idempotent; for those, Delta's txnAppId and txnVersion options let Delta skip a batch it already wrote.)

    ## Deduplication in a stream

    - **dropDuplicates(["event_id"])** alone would remember every ID forever, so state grows without limit.
    - **withWatermark("event_time", "10 minutes").dropDuplicatesWithinWatermark(["event_id"])** remembers IDs only as long as the watermark allows, so duplicates arriving within that time are removed and memory stays bounded.

    ## State store

    Stateful operations (windows, deduplication) keep their memory in a **state store** saved in the checkpoint. For large state, use the **RocksDB state store** (spark.sql.streaming.stateStore.providerClass set to RocksDBStateStoreProvider), which keeps state on local disk instead of the Java heap and avoids memory problems. It's the recommended setting on Databricks.

    ## Running streams in production

    - **One checkpoint per query, never shared or deleted.** Deleting it means the query starts over (from startingOffsets), causing duplicates or gaps.
    - **Changing a query:**
      - small changes (filters, new output columns) are usually safe with the same checkpoint;
      - changing stateful logic (keys, windows, aggregation) is not, and needs a new checkpoint plus a planned backfill.
    - **Monitor every query:** query.lastProgress (or a StreamingQueryListener) reports input rows per second, processed rows per second, batch duration and Kafka offsets. Alert when processing falls below input (**lag growing**), when batch duration keeps rising, or when the query stops.
    - **Restart automatically:** on Databricks, run the stream as a **Job** with retries. The checkpoint makes the restart safe.
    - **Keep tables healthy:** streaming writes create many small files, so schedule **OPTIMIZE** (or enable auto-compaction) and **VACUUM**.
    - **Shuffle partitions:** set spark.sql.shuffle.partitions to suit the data size (the default 200 is far too many for a small stream). It's stored in the checkpoint, so choose it before the first run.
    - **Time zone:** set spark.sql.session.timeZone to UTC so event times mean the same thing everywhere.

    ## Interview answers

    - **"How do you upsert from a stream into Delta?"** "With foreachBatch: each micro-batch is MERGEd into the target on its key. Because MERGE is idempotent, a batch replayed after a crash gives the same result, so the output stays exactly-once."
    - **"What does maxOffsetsPerTrigger do?"** "It caps how many Kafka events each micro-batch reads, so a backlog after downtime is worked through in safe-sized batches. It's a form of backpressure."
    - **"How do you monitor a streaming job?"** "Track lastProgress or a listener for input vs processed rate, batch duration and offsets; alert on growing lag or a stopped query; run it as a job with retries."
    - **"How does Spark Structured Streaming work?"** "It treats the stream as an unbounded table and processes new data in micro-batches with the same DataFrame API as batch, storing progress in a checkpoint so it can restart without loss or duplicates, and using watermarks to handle late data."
  `),

  joinstrat: A(`
    > **In one line:** Spark joins two big tables with a **sort-merge join** (both sides are shuffled by the join key, then matched), but if one table is small it uses a **broadcast join**: it sends a full copy of the small table to every executor, so the **big table never moves**. Broadcast joins are often the single biggest speed-up.

    ## The main join strategies

    | Strategy | How it works | When |
    |---|---|---|
    | **Broadcast hash join** | Small table copied to every executor; each partition of the big table joins locally | One side is small (by default under about 10 MB, often raised to a few hundred MB) |
    | **Sort-merge join** | Both sides shuffled by key and sorted, then merged | Both tables are large |
    | **Shuffle hash join** | Both sides shuffled; one side built into a hash table | Medium cases |

    ## Example

    Joining 2 billion telemetry rows with a 5,000-row engine-model table: broadcasting the model table avoids shuffling 2 billion rows.
    «««python
    from pyspark.sql.functions import broadcast
    joined = telemetry.join(broadcast(engine_models), "model_id")
    »»»

    **Watch out:** broadcasting a table that's too big can run the driver or executors out of memory. Spark's **AQE** can also switch to a broadcast join automatically during the job if a side turns out to be small after filtering.

    ## Interview answer

    - **"What is a broadcast join and when do you use it?"** "Spark sends a copy of the small table to every executor so the large table doesn't need to be shuffled. I use it when joining a large fact table to a small dimension."
  `),

  aqe: A(`
    > **In one line:** **AQE (Adaptive Query Execution)** lets Spark **change its plan while the job is running**, using real statistics from finished stages. It can **merge small shuffle partitions**, **switch to a broadcast join** and **split skewed partitions**. It's on by default in modern Spark and Databricks.

    ## The three things it does

    1. **Coalescing shuffle partitions:** Spark shuffles into 200 partitions by default. If the data is small, many are tiny. AQE combines them into fewer, right-sized ones, so there's less overhead.
    2. **Switching join strategy:** if a table turns out to be small after filtering, AQE switches from a sort-merge join to a broadcast join.
    3. **Handling skewed joins:** if one partition is far bigger than the rest, AQE splits it into smaller pieces processed in parallel.

    *Why at run time?* Before running, Spark only has estimates of data sizes, which are often wrong. After a stage finishes, it knows the real sizes.

    ## Interview answer

    - **"What is AQE?"** "Adaptive Query Execution re-optimises the plan at run time using real stage statistics: merging small shuffle partitions, switching to broadcast joins and splitting skewed partitions."
  `),

  partsize: A(`
    > **In one line:** Spark's speed depends a lot on **how data is split**. Aim for **partitions of roughly 100–200 MB** in memory and **files of roughly 128 MB–1 GB** on storage. Too many tiny pieces waste time on overhead; too few huge pieces mean little parallelism and memory problems. **repartition** and **coalesce** change the number of partitions.

    ## Two separate things

    - **In-memory partitions:** chunks of data Spark processes as tasks. The setting spark.sql.shuffle.partitions (default 200) controls how many partitions exist after a shuffle; AQE adjusts it automatically.
    - **Storage layout:** how files are organised on disk, e.g. partitionBy("claim_date") creates a folder per date, so queries filtering one date read only that folder (**partition pruning**).

    ## repartition vs coalesce

    | | repartition(n) | coalesce(n) |
    |---|---|---|
    | Can increase partitions | Yes | No, only decrease |
    | Shuffle | Full shuffle (expensive) | No full shuffle (cheap) |
    | Result | Even sizes | Possibly uneven |
    | Use | Spread data evenly, or by a key before writing | Reduce the number of output files |

    ## Partitioning tables on disk: be careful

    - **Partition by a low-cardinality column** that queries filter on, usually a date. Partitioning by something like claim_id would create millions of tiny folders.
    - **The small file problem:** many small files slow reads. Fix with **OPTIMIZE** in Delta, or by writing fewer, bigger files.
    - **Liquid clustering** (Delta) is a newer, more flexible alternative to fixed partitioning plus Z-ORDER.

    ## Interview answers

    - **"repartition vs coalesce?"** "repartition does a full shuffle and can increase or decrease partitions evenly; coalesce only reduces them without a full shuffle, which is cheaper, so it's used to cut the number of output files."
    - **"How would you partition a claims table?"** "By a date column like claim_date (or month) that most queries filter on, keeping partitions large enough. Never by a high-cardinality ID."
  `),

  sparkmem: A(`
    > **In one line:** each executor has a fixed amount of memory shared between **execution** (joins, sorts, aggregations) and **storage** (cached data). When data doesn't fit, Spark **spills** it to disk (slow but works) or, worse, fails with **out-of-memory (OOM)** errors. Most memory problems come from **skew, oversized partitions, collect() or broadcasting something too big**.

    ## Common causes and fixes

    | Symptom | Likely cause | Fix |
    |---|---|---|
    | Driver OOM | collect() / toPandas() on big data, or a huge broadcast | Write to a table instead; take small samples; don't broadcast big tables |
    | One executor OOM, others fine | **Skew:** one huge partition | AQE skew handling, salting, filter early |
    | Lots of spill, slow stages | Partitions too big for memory | More shuffle partitions; bigger-memory nodes |
    | Cached data crowds out work | Caching too much | Cache only what's reused, unpersist when done |

    **Spill** isn't an error, but it means data was written to disk and reread, which slows the job. The Spark UI shows the amount of spill for each stage.

    ## Interview answer

    - **"A Spark job fails with out-of-memory. What do you check?"** "Whether it's the driver (collect or big broadcast) or executors; in the Spark UI, whether one task is much bigger (skew); and partition sizes and spill. Then fix the cause: avoid collect, handle skew, increase partitions, or use bigger nodes."
  `),

  udfs: A(`
    > **In one line:** a **UDF (user-defined function)** is your own Python function applied to each row. Plain Python UDFs are **slow**, because Spark must send every row from the JVM to a Python process and back, and the optimiser can't see inside them. Prefer **built-in functions**; if you must use Python, use **pandas UDFs**, which work on batches of rows.

    ## Why plain UDFs are slow

    Spark runs on the JVM (Java). A Python UDF means every row is serialised, sent to a Python worker, processed one at a time and sent back. Catalyst also treats the UDF as a black box, so it can't optimise around it.

    ## Better options, in order

    1. **Built-in functions** (pyspark.sql.functions): when, regexp_replace, date_format, coalesce, and so on. These run inside the JVM at full speed.
    «««python
    from pyspark.sql import functions as F
    df = df.withColumn("phone_clean", F.regexp_replace("phone", "[^0-9]", ""))
    »»»
    2. **Spark SQL expressions** like CASE WHEN.
    3. **Pandas UDFs (vectorised UDFs):** process batches of rows using Apache Arrow, many times faster than row-by-row UDFs.
    4. **Plain Python UDF,** only when nothing else works.

    ## Interview answer

    - **"Why avoid Python UDFs?"** "Each row has to move between the JVM and Python, which is slow, and the optimiser can't see inside them. Built-in functions are much faster; pandas UDFs are the fallback."
  `),

  sparkui: A(`
    > **In one line:** the **Spark UI** shows what a job actually did: its **jobs, stages and tasks**, how long each took, how much data was read, **shuffled and spilled**, and the **query plan**. It's the first place to look when a job is slow.

    ## The tabs and what to look for

    - **Jobs:** which actions ran and how long each took.
    - **Stages:** the most useful tab. For each stage, check input size, **shuffle read/write**, **spill**, and the **task duration summary**.
      - If the max task time is far above the median, you have **skew**.
    - **SQL / DataFrame:** the query plan as a diagram, showing the join type used (broadcast or sort-merge) and rows at each step.
    - **Storage:** what's cached and how much memory it uses.
    - **Executors:** memory use, failed tasks and garbage collection time per executor.

    ## A quick checklist for a slow job

    1. Find the **slowest stage**.
    2. Are tasks **uneven**? That's skew.
    3. Is there a **large shuffle** or **spill**? Filter earlier, broadcast, or add partitions.
    4. Is it reading **far more data** than expected? The filter isn't being pushed down, or partitions aren't pruned.
    5. Are there **thousands of tiny tasks**? Too many small files or partitions; run OPTIMIZE or coalesce.

    ## Interview answer

    - **"How do you debug a slow Spark job?"** "Open the Spark UI, find the slowest stage, compare max and median task times for skew, check shuffle and spill sizes, and look at the SQL plan for join types and how much data was read. Then fix the specific cause."
  `),

  delta: C(`
    > **In one line:** **Delta Lake** is the table format used on Databricks: Parquet files plus a **transaction log** (_delta_log) that gives you **ACID transactions, MERGE/UPDATE/DELETE, schema enforcement and time travel** on cloud storage. As a DE 1 on Databricks you'll use it every day.

    ## The commands you should know

    **Create and write**
    «««python
    df.write.format("delta").mode("append").saveAsTable("silver.claims")
    »»»

    **Upsert with MERGE** (the most common data engineering operation):
    «««sql
    MERGE INTO silver.claims AS t
    USING updates AS s
      ON t.claim_id = s.claim_id
    WHEN MATCHED THEN UPDATE SET *
    WHEN NOT MATCHED THEN INSERT *;
    »»»
    *Why MERGE?* It updates rows that already exist and inserts new ones in one atomic step, and running it twice gives the same result (it's idempotent).

    **Time travel**
    «««sql
    SELECT * FROM silver.claims VERSION AS OF 42;
    SELECT * FROM silver.claims TIMESTAMP AS OF '2026-11-28';
    DESCRIBE HISTORY silver.claims;          -- every version, who changed it, which operation
    RESTORE TABLE silver.claims TO VERSION AS OF 42;   -- undo a bad load
    »»»

    **Maintenance**
    «««sql
    OPTIMIZE silver.claims;                  -- combine small files
    OPTIMIZE silver.claims ZORDER BY (dealer_id);   -- cluster rows for faster filtering
    VACUUM silver.claims RETAIN 168 HOURS;   -- delete old unreferenced files (7 days)
    »»»

    ## Key ideas explained

    - **ACID:** a write either fully succeeds or isn't visible at all; readers always see a consistent version, even while a write is happening.
    - **Schema enforcement:** a write with wrong columns or types is rejected. **Schema evolution** (option mergeSchema = true) lets you add new columns deliberately.
    - **Time travel depends on old files:** VACUUM removes files older than the retention period, after which those old versions can't be read. That's also why VACUUM is needed to truly delete data for privacy.
    - **Change Data Feed:** an option that records row-level changes, so downstream jobs can read only what changed.
    - **Liquid clustering:** a newer replacement for fixed partitioning and Z-ORDER that can be changed later.

    ## Interview answers

    - **"What does Delta add over plain Parquet?"** "A transaction log, which gives ACID writes, MERGE, UPDATE and DELETE, schema enforcement and evolution, time travel and file maintenance like OPTIMIZE and VACUUM."
    - **"How would you load CDC updates into a Delta table?"** "Deduplicate the batch to the latest change per key, then MERGE into the target on the key: update when matched, insert when not matched, and delete when the change is a delete."
    - **"How do you undo a bad load?"** "Check DESCRIBE HISTORY and RESTORE the table to the version before the bad write."
  `),
};
