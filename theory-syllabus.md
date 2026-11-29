# DE Arcade: theory syllabus (what each topic actually covers)

Scope note: every topic below is studied in its **DE 1 version**: plain-language, interview-level depth (what it is, why it exists, how it works at a basic level, typical use, and short model interview answers). A deeper "Full depth" version exists for each topic but is **not** being studied. **Core** = studied as a main topic for the job description. **Awareness** = read for the basics only; do not assume depth. The sub-points listed under each topic are the actual section headings of the text, so anything not listed was not covered. Section 10 is the hands-on project walkthrough (my own project, built and run end to end), not theory.

**Progress so far:** sections 1, 2, 4 and 6 read. Others are planned or in progress.


## 1. Data engineering foundations

- **What is data engineering?** (Core): What a data engineer actually does; Why it matters; In this JD (Cummins DE 1)
- **Data engineer vs data analyst vs data scientist** (Core): How data engineers work with each role
- **The data lifecycle** (Core): Each stage with an example (warranty claims); The "undercurrents" (things that apply to every stage)
- **Structured, semi-structured and unstructured data** (Core): The three shapes; Why the shape matters to a data engineer
- **OLTP vs OLAP** (Core): Why not just run reports on the OLTP database?
- **Database vs warehouse vs lake vs lakehouse** (Core): The storage options; File formats
- **Data pipelines and their architecture** (Core): The parts of a pipeline; Qualities of a good pipeline; Words you'll hear
- **ETL vs ELT** (Core): The difference, step by step; Why ELT has become the default
- **Batch vs stream processing** (Core): How to choose
- **Real-time vs near-real-time** (Core): Why the definition matters; A near-real-time design (engine telemetry)
- **Data ingestion and data integration** (Core): Full vs incremental; Push vs pull; Common source types and how to ingest them; Ingestion good practices
- **Source systems vs destination systems** (Core): What to find out about every source; Common destinations
- **Data consumers and downstream systems** (Core): Why thinking about consumers matters

## 2. Database concepts

- **Relational databases** (Core): What it looks like; Rules the database enforces (constraints); Why relational databases exist; What happens when you run a query (simple version); How it stays safe when many people use it at once; When to use a relational database; Where a data engineer meets relational databases; Common mistakes
- **NoSQL databases** (Core): Why NoSQL exists; The four families; How NoSQL databases handle huge scale; The golden rule: design for your questions; When to use NoSQL, and when not; Where a data engineer meets NoSQL; Common mistakes
- **SQL vs NoSQL** (Core): How to decide; The CAP idea, simply; Today the line is blurry; Big companies use several databases at once; Common mistakes
- **Row-oriented vs column-oriented storage** (Core): Two ways to save the same table; Why column storage is better for analytics; Why row storage is better for apps; Which formats use which layout; Common mistakes
- **Primary keys, foreign keys and unique constraints** (Core): The main kinds of keys; Why keys matter; Who enforces key rules?; Natural key vs surrogate key; What makes a good key; Common mistakes
- **Indexing and why it matters** (Core): The idea; How a normal index works (B-tree), simply; Indexes on several columns: order matters; What indexes cost; Why the database sometimes ignores your index; How analytics systems do it instead; Where a data engineer meets indexes
- **Normalisation vs denormalisation** (Core): The problem normalisation solves; The normal forms (the rules); Why analytics does the opposite (denormalises); How it fits in a data platform; Common mistakes
- **Transactions and ACID** (Core): Why transactions are needed; ACID, one letter at a time; What can go wrong when transactions run at the same time; How readers and writers avoid waiting for each other; Transactions in data engineering; Common mistakes
- **Replication** (Awareness): The usual setup: one leader, several followers; Synchronous vs asynchronous; Replication lag: why a copy can be behind; Where you'll see replication; Replication is not a backup; Common mistakes
- **Partitioning** (Core): The idea; Ways to split; What partitioning gives you; How to choose the partition column; Common mistakes
- **Horizontal vs vertical scaling** (Awareness): Side by side; Why adding machines doesn't always help; Reads are easy to scale, writes are hard; Before adding machines, do less work; Elasticity in the cloud
- **Schema and schema evolution** (Core): Two approaches; Which changes are safe?; How tools help; A safe way to make breaking changes: expand, migrate, contract; Common mistakes
- **File formats: CSV, JSON, Avro, Parquet, ORC** (Core): The main formats; "Splittable": why one big gzip file is slow; The usual pipeline; Common mistakes
- **Compression and encoding** (Awareness): Why compression makes things faster; Two layers of compression in Parquet; The gzip splitting trap; Common mistakes

## 3. SQL in depth

- **How a query is processed: logical order vs physical execution** (Core): The order SQL is processed in; What this order explains; The most-tested trap: ON vs WHERE in a LEFT JOIN; Written order vs real execution; Common mistakes
- **NULL and three-valued logic** (Core): Why NULL behaves strangely; The WHERE trap; The NOT IN trap (very common in interviews); NULLs in aggregates; NULLs in joins and grouping; Useful functions; Design advice
- **Joins in depth: fan-out, semi/anti joins and join algorithms** (Core): The join types; Fan-out: why joins multiply rows; Quick question interviewers love; How databases perform joins (one level deeper); Common mistakes
- **Aggregation in depth: GROUP BY, HAVING, conditional and grouping sets** (Core): GROUP BY rules; Many metrics in one query (conditional aggregation); Subtotals and grand totals; Which numbers can you add up?; Exact vs approximate distinct counts (one level deeper); Common mistakes
- **Window functions in depth: ranking, offsets and frames** (Core): GROUP BY vs window function; How a window is defined; The main functions; The most important pattern: keep the latest row per key; Traps (one level deeper)
- **Subqueries, CTEs and recursive queries** (Core): Kinds of subqueries; CTEs: naming the steps; Recursive CTEs: walking a hierarchy; Which to use
- **SQL patterns: top-N, dedupe, gaps and islands, sessions, as-of joins** (Core): 1. Latest row per key (deduplication); 2. Top N per group; 3. Gaps and islands (consecutive runs); 4. Sessions (group events with a time gap); 5. Running totals, moving averages, year-over-year; 6. Pivot (rows to columns); 7. As-of join (the value at a point in time); 8. Reconciliation (compare two tables); 9. Funnel; 10. Median; How interviews twist these
- **Query plans, EXPLAIN and sargable predicates** (Core): EXPLAIN vs EXPLAIN ANALYZE; What to look for; Sargable filters (the most useful idea here); A method for fixing a slow query
- **Isolation levels, MVCC, locks and concurrency anomalies** (Core): The problems isolation prevents; The isolation levels; How databases do it (simply); Preventing lost updates; Why a data engineer cares
- **MERGE, upserts and DML at scale** (Core): What MERGE does; The rules that break pipelines; MERGE on big lakehouse tables (one level deeper); Alternatives to MERGE
- **Types, dates, time zones and numeric precision** (Core): Numbers; Text; Dates and times; Hidden conversions

## 4. Data modelling

- **What is data modelling?** (Core): Why it matters; What a model describes; The main modelling styles; How a data engineer approaches modelling; Common mistakes
- **Conceptual, logical and physical models** (Core): The three levels; Physical design choices in a lakehouse; Traceability; Common mistakes
- **Entity relationship diagrams** (Core): Reading crow's foot notation; The relationship types and how they become tables; Why a data engineer reads ERDs; Don't trust the diagram blindly
- **Fact tables** (Core): What's in a fact table; The three types of fact table; Which measures can be added up; How to design one; Common problems
- **Dimension tables** (Core): What's in a dimension table; Kinds of dimensions worth knowing; Common problems
- **Star schema vs snowflake schema** (Core): Star schema; Snowflake schema; Star vs snowflake; A typical star query; Why star schemas are fast (one level deeper); Related shapes; Common mistakes
- **Slowly changing dimensions** (Core): The problem; The main types; How a Type 2 load works; How facts find the right version; Things that go wrong
- **OLTP models vs analytical models** (Core): OLTP vs analytical models; Converting an app model into a star (claims example); Things to watch for
- **Grain** (Core): Why grain is the most important decision; Examples; Detailed vs summarised grain; How grain mistakes happen; Protecting the grain
- **Surrogate keys vs natural keys** (Core): Why surrogate keys are needed; Ways to generate them; Natural keys still matter; How a fact gets its surrogate key; Common mistakes

## 5. Python for data engineering

- **The Python data model: references, mutability and hashing** (Core): Names point to objects; Mutable vs immutable; The classic bug: a mutable default argument; Copies: shallow vs deep; Equality and hashing; Why this matters for memory
- **Iterators and generators: constant-memory processing** (Core): The problem; Generators: one item at a time; Iterables vs iterators; Useful itertools functions; Reading big data in chunks with libraries; Things to watch
- **Concurrency: the GIL, threads, processes and asyncio** (Awareness): The GIL in plain words; Which tool for which job; Threads example: calling an API many times; Processes: things to know; asyncio (briefly); In data platforms
- **Errors, retries, logging and cleanup** (Core): Three kinds of errors, three responses; Retrying properly; Exceptions done well; Cleanup with "with" blocks (context managers); Logging that helps at 3 a.m.
- **Files and formats: CSV, JSON Lines, Parquet, encodings** (Core): CSV: the traps; JSON and JSON Lines; Parquet with pyarrow; Writing files safely (atomic writes); Compression
- **pandas vs Polars vs DuckDB vs PySpark** (Core): The four tools; Why pandas uses so much memory; Vectorise, don't loop; Why "lazy" tools are faster on big files; pandas gotchas that produce wrong numbers; Moving between tools
- **Databases and APIs from Python: batching, pagination, rate limits** (Core): Databases from Python; Reading a database with Spark (JDBC); API pagination; Rate limits; Saving progress (resumable extraction); Secrets
- **Testing data code with pytest** (Core): Design code so it can be tested; pytest basics; Edge cases to always test; Testing DataFrames; Other kinds of tests; In CI (automatic checks on every change)
- **Environments, packaging, typing and project layout** (Core): Environments and pinned versions; Project layout; Configuration outside the code; Code quality tools; Entry points and exit codes
- **Dates, time zones, Decimal and float in Python** (Core): The rules; Daylight saving time (one level deeper); Decimal for money

## 6. Pipeline engineering

- **Full load vs incremental load** (Core): Full load; Incremental load; Ways to know "what changed"; Applying the changes to the target; The pattern good pipelines use; Keeping incremental loads correct (one level deeper); Common mistakes
- **Change data capture** (Core): The problem it solves; Kinds of CDC; What a CDC event looks like; The usual flow; Rules for applying CDC correctly; What goes wrong
- **Idempotency** (Core): Why it matters so much; Not idempotent vs idempotent; The standard idempotent write patterns; The whole run must be idempotent, not just one step; Idempotency and "exactly once"; Common mistakes
- **Deduplication** (Core): Where duplicates come from; Kinds of duplicates; The standard pattern: keep the latest row per key; Choosing which copy wins; Dedupe in streaming; Where to dedupe; Common mistakes
- **Reconciliation** (Core): Why it's needed; Levels of reconciliation, from cheap to thorough; Doing it right; Reconcile at every boundary; Control files; Common mistakes
- **Schema validation** (Core): What to check; Where and how; Three ways to handle failures; Rejection-rate threshold; Schema changes as policy
- **Data contracts** (Core): The problem it solves; What a contract contains; How contracts are enforced; Schema vs contract vs SLA; Trade-offs; Common mistakes
- **Data quality dimensions** (Core): The dimensions, with a check for each; Types of checks; Severity: does a failed check stop the pipeline?; Where checks run; Measuring quality over time; Common mistakes
- **Error handling** (Core): Sort errors first; Principles; Useful patterns; Decisions to make deliberately (one level deeper); Common mistakes
- **Retries** (Core): Why retries exist; A good retry policy; Retries happen at several levels; Common mistakes
- **Dead-letter queues** (Core): The problem it solves; How it works; Where DLQs live; A DLQ is useless if nobody looks at it; Retry topics vs the DLQ (one level deeper); Common mistakes
- **Pipeline dependencies** (Core): Kinds of dependencies; Time-based vs data-based scheduling; Designing dependencies well; Common mistakes
- **Orchestration** (Core): Why not just use cron?; What an orchestrator gives you; Orchestrate, don't execute; The main tools; What makes orchestration production-grade; Common mistakes
- **Airflow in depth** (Core): The parts of Airflow; Core concepts; The logical date (the most misunderstood part); Best practices; Common mistakes
- **dbt and transformation in the warehouse** (Core): The problem it solves; How it works; The standard layers; An incremental model; Slim CI; Where dbt fits, and where it doesn't; Common mistakes
- **Backfills and reprocessing** (Core): When you backfill; What makes a backfill safe; Strategies; A safe backfill, step by step; Common mistakes
- **Late-arriving and out-of-order data** (Core): Why data arrives late; Two kinds of late data; Strategies for late facts; How long to wait? Measure it; Late dimensions; Picking up late records correctly (one level deeper); Common mistakes
- **Observability** (Core): The five pillars of data observability; What every pipeline run should record; Alerts people trust; Tools; Common mistakes
- **Lineage** (Core): Why it matters; Levels of lineage; How lineage is captured; Where lineage breaks
- **Data SLAs** (Core): The vocabulary; Typical data SLOs; Setting an SLA well; Common mistakes
- **Reliability and fault tolerance** (Core): Failure is normal; The building blocks (each has its own topic); Design for recovery, not just prevention; Measuring reliability; Disaster recovery; Chaos testing; Common mistakes

## 7. Distributed systems and big data

- **Start here: big data from zero** (Core): Step 1: what is "data" here?; Step 2: why one computer stops being enough; Step 3: the big idea, use many computers together; Step 4: the new problems you get with many computers; Step 5: speed in two directions; Step 6: batch vs streaming, in one picture; How this maps to your project
- **What is big data? The 5 Vs** (Awareness): The 5 Vs; When is data really "big"?; How big data systems work: the core ideas
- **Distributed computing** (Awareness): How a distributed job works; Why it's hard; Design principles; One level deeper: why more machines doesn't always help; Common mistakes
- **Distributed storage** (Awareness): HDFS (Hadoop Distributed File System); Cloud object storage (S3, ADLS, GCS); HDFS vs object storage; Costs to watch
- **Cluster architecture: nodes, drivers, workers** (Awareness): The roles; How a Spark job runs; Sizing basics; Cluster types on Databricks; Saving money (one level deeper); Common mistakes
- **Parallel processing and partitioning** (Awareness): Partitions in Spark; Getting the number right; repartition vs coalesce; What limits parallelism; Common mistakes
- **Shuffling** (Awareness): Why shuffles are needed; How it works (simply); What causes a shuffle; How to reduce shuffle cost; Spotting shuffle problems in the Spark UI
- **Data skew** (Awareness): How to recognise it; Where it comes from; Why adding machines doesn't help; Fixes, from easiest to most manual; Salting, simply
- **Fault tolerance and replication** (Awareness): The two strategies; How each system copes with failure; Why recomputing needs deterministic inputs (one level deeper); Common mistakes
- **Throughput vs latency** (Awareness): The intuition; Where the trade-off appears; Measuring it; A useful rule (Little's law); Design guidance
- **Eventual consistency** (Awareness): A simple example; Strong vs eventual; Where a data engineer meets it; Living with it; When two places change the same record
- **CAP theorem** (Awareness): The three letters; A simple example; PACELC: the everyday version; Why a data engineer should care; Common misunderstandings
- **At-most-once, at-least-once, exactly-once** (Core): It depends on when progress is saved; When to use each; How exactly-once is actually achieved; Kafka's own features (one level deeper); Common mistakes
- **Back-of-envelope sizing** (Awareness): Numbers worth remembering; The method (say it out loud); Worked example: engine telemetry; Follow-ups interviewers ask; Interview tip
- **Designing a data pipeline end to end** (Core): A framework to use every time (say the steps out loud); Worked outline: engine telemetry plus warranty analytics; What interviewers look for; Typical follow-ups

## 8. Apache Kafka (concepts)

- **Start here: Kafka from zero** (Core): Step 1: the problem Kafka solves; Step 2: the log, a notebook you only add to; Step 3: topics, named notebooks; Step 4: partitions, splitting one notebook into several; Step 5: producers and consumers; Step 6: brokers and copies; Step 7: when sending goes wrong; Step 8: reading safely; Kafka in your project, end to end
- **What Kafka is and event-driven architecture** (Awareness): Why it exists; The key idea: a log; Words to know; Typical uses in data engineering
- **Brokers, topics and partitions** (Awareness): How it fits together
- **Producers, consumers and consumer groups** (Awareness): Producers; Consumers and consumer groups; Producer settings you'll actually set (production checklist); Creating a topic properly
- **Offsets** (Awareness): How it works; Commit timing
- **Replication, leaders and followers** (Awareness): The settings that matter
- **Retention and compaction** (Awareness): The two modes
- **Ordering guarantees** (Awareness): Details worth knowing
- **Kafka vs traditional message queues** (Awareness): (short summary only)
- **Kafka delivery semantics** (Awareness): Each guarantee in plain words
- **Schema registry and event schema evolution** (Awareness): Why it's needed; Compatibility, simply
- **Consumer lag, rebalancing and scaling** (Awareness): Reading lag; Fixes
- **Stateful streaming: windows, watermarks, state and joins** (Awareness): Windows; Event time and watermarks; Example (Spark)
- **Kafka Connect and Debezium** (Awareness): Common connectors

## 9. Apache Spark (concepts)

- **Start here: Spark, streaming and Delta from zero** (Core): Part A: Spark; What it is; The team: driver and executors; DataFrames; Lazy: Spark plans first, cooks later; Narrow and wide steps; Why Spark needs Java; Part B: Structured Streaming; The idea; Micro-batches; The checkpoint: Spark's bookmark and diary; Event time, late data and watermarks; Deduplication with a watermark; foreachBatch; Dead-letter table; Part C: Delta Lake; The problem; The fix: a diary next to the files; What you get from that; Bronze, silver, gold
- **Start here: the computer tools the project uses** (Core): The terminal; Python, packages and pip; Virtual environment (venv); Java; Docker and docker compose; localhost and ports; JSON; Git and GitHub; pytest; Streamlit; The NASA C-MAPSS data
- **What Spark is and why** (Core): Why Spark exists; Why it replaced Hadoop MapReduce; What you can do with it; A tiny PySpark example; When you don't need Spark
- **Driver and executors** (Core): The parts; Job, stage, task, partition
- **RDDs vs DataFrames** (Core): The difference that matters
- **Transformations, actions and lazy evaluation** (Core): Transformations vs actions; Why lazy is useful; A gotcha
- **DAG execution, jobs, stages, tasks** (Awareness): How a query becomes work
- **Narrow vs wide transformations** (Core): The difference, with an example; What is data skew?; Reducing shuffle cost
- **Caching and persistence** (Awareness): When it helps and when it doesn't
- **Fault tolerance in Spark** (Awareness): How it works; For pipelines
- **Spark SQL and the optimiser** (Awareness): Using it
- **Structured Streaming** (Awareness): A short example; Words to know; Kafka source options you'll set; foreachBatch: the production pattern for MERGE; Deduplication in a stream; State store; Running streams in production
- **Join strategies: broadcast, sort-merge, shuffle hash** (Awareness): The main join strategies; Example
- **Adaptive Query Execution** (Awareness): The three things it does
- **Partition sizing, small files and file layout** (Awareness): Two separate things; repartition vs coalesce; Partitioning tables on disk: be careful
- **Spark memory, spill and out-of-memory errors** (Awareness): Common causes and fixes
- **UDFs, pandas UDFs and built-in functions** (Awareness): Why plain UDFs are slow; Better options, in order
- **Debugging a slow job: Spark UI and explain plans** (Awareness): The tabs and what to look for; A quick checklist for a slow job
- **Delta Lake internals** (Core): The commands you should know; Key ideas explained

## 10. Build the Turbofan telemetry project

- **Why this project exists and why it is good** (Hands-on): The problem in one paragraph; What you will have at the end; Why this is a good project (what a reviewer sees); Why it fits the Cummins Data Engineer 1 posting; Why each big choice was made (short version, details in each chapter); How to use this guide
- **The big picture and the words you need** (Hands-on): The flow, in plain words; Words you must know (one line each); The final folder layout (you will create all of it)
- **Set up your computer** (Hands-on): Tech box: Docker; Tech box: Java for a Python project; Check that everything works; Create the project folder and a virtual environment; Tech box: virtual environment (venv); requirements.txt; .gitignore
- **Run Kafka with Docker** (Hands-on): Tech box: Apache Kafka; Tech box: KRaft mode
- **Get and understand the NASA data** (Hands-on): Tech box: NASA C-MAPSS; The data module; Walkthrough: `telemetry/cmapss.py`; Look at the data yourself (do this, it is where the design comes from)
- **Configuration, the event contract and the health logic** (Hands-on): config.py (created in chapter 4); events.py, walked through
- **Unit tests first** (Hands-on): Walkthrough: `tests/test_events.py`
- **Calibrate the alerts on real failures** (Hands-on): Walkthrough: `scripts/calibrate.py`
- **Create the Kafka topic and the command line** (Hands-on): Walkthrough: `telemetry/admin.py`; Walkthrough: `telemetry/cli.py`
- **The producer: replay the fleet, with chaos** (Hands-on): Walkthrough: `telemetry/producer.py`; Try it
- **The Spark session** (Hands-on): Three Spark ideas you need before reading any job; Walkthrough: `telemetry/spark.py`
- **Bronze: store exactly what arrived** (Hands-on): Walkthrough: `telemetry/jobs/bronze.py`
- **Silver: validate, dead-letter, deduplicate** (Hands-on): Walkthrough: `telemetry/jobs/silver.py`
- **Gold: engine state, alerts and fleet health** (Hands-on): Walkthrough: `telemetry/jobs/gold.py`
- **Run the streaming application** (Hands-on): Walkthrough: `telemetry/jobs/run.py`
- **Report and verify: prove it** (Hands-on): Walkthrough: `telemetry/report.py`
- **The crash demo: exactly-once under chaos** (Hands-on): Walkthrough: `scripts/demo.sh`
- **Dashboard, Docker image and CI** (Hands-on): The dashboard; Tech box: Streamlit; Walkthrough: `dashboard/app.py`; Option B: run everything in Docker (no Java/Python on your machine); Walkthrough: `Dockerfile`; Continuous integration (CI); Tech box: GitHub Actions; Walkthrough: `.github/workflows/ci.yml`
- **Load test and capacity plan** (Hands-on): Walkthrough: `scripts/loadtest.py`
- **Troubleshooting: every error you might hit** (Hands-on): (short summary only)
- **Document it and publish to GitHub** (Hands-on): (short summary only)
- **Explain it in an interview** (Hands-on): The 60-second version; The questions you will get, and where the answer is; How it would run at Cummins (Azure); Be honest about what you did

## 11. Hadoop, NoSQL and the JVM

- **What Hadoop is** (Awareness): Why it mattered; The parts; Why companies moved away
- **HDFS: NameNode, DataNodes, blocks, replication** (Awareness): How it works
- **MapReduce: mapper, shuffle, reducer** (Awareness): Example: counting claims per engine model; Why Spark is faster
- **Hive and the metastore** (Awareness): Key ideas
- **Hive partitions and buckets** (Awareness): Partitioning; Bucketing
- **HBase and Accumulo** (Awareness): Key points
- **Hadoop vs Spark** (Awareness): (short summary only)
- **Cassandra** (Awareness): Key points
- **DynamoDB** (Awareness): Key points
- **MongoDB** (Awareness): Key points
- **Scala and Java for data engineers** (Awareness): What to know

## 12. Cloud and storage architecture

- **What cloud computing is** (Core): Why data teams moved to the cloud; Key words; The trade-offs (say these to sound balanced)
- **IaaS vs PaaS vs SaaS** (Core): The pizza comparison; Who manages what; Why data teams prefer PaaS and serverless
- **Public, private and hybrid cloud** (Awareness): Each type in plain words; Why it matters for a company like Cummins
- **Object storage** (Core): How it's different from a normal disk; Azure words to know; Storage tiers (cost vs speed); Good practices
- **Data lake architecture** (Core): The three in plain words; Medallion architecture (bronze, silver, gold)
- **Open table formats: Delta, Iceberg, Hudi** (Core): The problem it solves; How Delta Lake works (simply); Features you should be able to name; Delta vs Iceberg vs Hudi
- **Moving large files to the cloud** (Core): The common ways; Full vs incremental loads; Making loads safe (the parts interviewers like)
- **Cloud data warehouses** (Awareness): What makes them fast; The main options in one line each
- **Cloud clusters, scalability and elasticity** (Core): The parts; Types of compute in Databricks; Settings that control cost and speed
- **Cloud security fundamentals** (Core): Identity: who is it?; Permissions: what can they do?; Protecting data; Networking; Monitoring
- **Azure vs AWS vs GCP** (Awareness): The name map; How to answer "have you used AWS / GCP?"
- **The Azure data stack and Databricks** (Core): The services and their jobs; How they fit together (walk through this in an interview); ADF words to know
- **Databricks in depth: compute, jobs, Unity Catalog, Auto Loader** (Core): The pieces and what each one is for; Unity Catalog's three-level names; A typical Databricks pipeline
- **Environments, infrastructure as code and secrets** (Awareness): Why it matters; What it looks like
- **Cloud cost** (Awareness): Where the money goes; Practical ways to save

## 13. Governance and data products

- **What data governance is** (Core): Why it exists; The main areas (pillars); How companies organise it; What a data engineer actually does for governance
- **Metadata: technical vs business** (Core): Examples for a silver.claims table; Why it matters; How to manage it
- **Data catalogues and discoverability** (Core): What a good catalog entry shows; The main tools; Making a catalog actually useful (discoverability); Common problems
- **Ownership and stewardship** (Core): The roles; Why ownership matters; Making it work
- **Access control** (Core): The main approaches; Principles; Common problems
- **Retention and privacy** (Core): Laws and rules to know by name; How to implement retention; Privacy by design in pipelines; Handling an "erase my data" request
- **Data quality frameworks** (Core): What the framework includes; The tools; Writing good rules
- **Data as a product and certified datasets** (Core): The qualities of a data product; What a data product contains; Example: "Engine Field Quality" (Quality department); What "certified" means; Data mesh, briefly
- **Semantic models and self-service** (Core): The problem it solves; What a semantic model contains; Examples by tool; Self-service done right; Semantic models and AI; Common problems
- **AI-ready datasets** (Core): For machine learning (tables of data); For GenAI and RAG (documents); Good metadata is now an AI input
- **PII, masking, encryption and right-to-erasure** (Core): Step 1: find and minimise it; Step 2: protect it; Step 3: be able to delete it ("right to erasure")
- **Data mesh vs a central platform** (Core): The four principles; Central team vs data mesh; What a DE 1 does in this world

## 14. AI, ML and IoT

- **Machine learning: supervised, unsupervised, training, inference** (Awareness): The basic types; The ML lifecycle and where the data engineer fits; Words to know
- **Features, labels and feature engineering** (Awareness): Examples for predicting engine failure; The two rules that matter most; Feature store
- **GenAI basics** (Awareness): Key ideas in plain words; Uses at a company like Cummins; What data engineers provide
- **RAG, embeddings and vector databases** (Awareness): How it works; Why RAG instead of retraining the model; What goes wrong (and the data engineer's part in fixing it)
- **IoT, telemetry and time-series data** (Awareness): What IoT data looks like; Typical uses
- **Predictive maintenance** (Awareness): Three approaches to maintenance; The data behind it; The pipeline
- **Real-time IoT ingestion** (Awareness): The flow, step by step; Design tips

## 15. Software engineering and delivery

- **SDLC** (Core): Each stage, for a data pipeline; Models of working; Why it matters for data engineers
- **Agile, Scrum and Kanban** (Core): Scrum in plain words; The meetings (ceremonies); The roles; Definition of done for a data story; Kanban
- **DevOps and CI/CD** (Core): CI: continuous integration; CD: continuous delivery / deployment; Why manual deployment is risky; DataOps extras
- **Version control** (Core): The everyday commands; The normal workflow (feature branch flow); Words to know; Data engineering habits
- **Unit, integration and regression testing** (Core): The kinds of tests; A unit test example (pytest with plain Python); Edge cases to always think about
- **Root cause analysis** (Core): The steps; The 5 Whys, worked example; Fishbone (Ishikawa) diagram
- **Monitoring and alerting** (Core): What to monitor; Logs, metrics and alerts; SLA, SLO, SLI (plain words); Tools
- **Requirements engineering: acceptance criteria, traceability, change impact** (Core): Questions to ask a stakeholder; Functional vs non-functional requirements; Good habits
- **Solution documentation and validation testing** (Core): What to document; Good habits
- **Quality assurance metrics and KPIs** (Core): Useful metrics, grouped; Using KPIs well

## Hands-on practice: SQL in 50

SQL practice in MySQL style, run in the browser. Each item is one concept with a short explanation and exercises. Level: entry-level SQL (no query-plan tuning).

1. SELECT: show columns from a table
2. WHERE: keep only the rows you want
3. AND, OR, IN, BETWEEN: combine conditions
4. LIKE: search inside text
5. ORDER BY and LIMIT: sort and take the top
6. DISTINCT: remove repeated rows
7. NULL: missing values
8. CASE: if / else inside a query
9. Text and date functions
10. COUNT, SUM, AVG, MIN, MAX: summarise
11. GROUP BY: one summary per group
12. HAVING: filter groups
13. COUNT(DISTINCT) and counting with conditions
14. INNER JOIN: combine two tables
15. LEFT JOIN: keep everything from the left, find what is missing
16. Joining three or more tables
17. Self join: a table joined to itself
18. Subqueries: a query inside a query
19. EXISTS and NOT EXISTS
20. CTEs (WITH): build a query in steps
21. ROW_NUMBER: number rows inside each group (dedupe, latest row)
22. RANK and DENSE_RANK: top N per group
23. LAG and LEAD: compare with the previous or next row
24. Running totals and moving averages
25. UNION, EXCEPT and reconciling data

## Hands-on practice: Python in 50

Python practice from zero to DE 1 level, run in the browser. Each item is one concept with 2 exercises. pandas cannot run in the browser, so it is introduced only as an idea (no hands-on pandas).

1. Running code, print and comments
2. Variables and basic types
3. Numbers, maths and comparisons
4. Strings and f-strings
5. String methods: cleaning text
6. if, elif and else: making decisions
7. Lists
8. for loops and range
9. while loops, break and continue
10. Dictionaries
11. Tuples and sets
12. Functions and return
13. Function arguments and defaults
14. Patterns: count, sum and group with a dict
15. List and dict comprehensions
16. Sorting with a key, and min/max by a field
17. Error handling with try and except
18. Working with JSON
19. Reading CSV data
20. Files and the with statement
21. Dates and times with datetime
22. Modules and imports: the standard library
23. Classes basics and dataclasses
24. Generators: processing big data piece by piece
25. Tabular data: filter, group and join (the pandas idea)

## Not covered anywhere on the platform

- LeetCode-style data structures and algorithms practice (two-sum, sliding window, brackets, graph traversal).
- Hands-on pandas (concept only).
- Reading real query execution plans on large tables (only explained at a basic level in the SQL theory).
- Aptitude (quantitative, logical, verbal).
