const { T } = require('../_t.cjs');
const C = md => ({ ...T(md), level: 'core' });

module.exports = {
  whatde: C(`
    > **In one line:** **data engineering** is building and running the systems that **collect data from many sources, clean and organise it, and deliver it reliably** to the people and tools that use it: analysts, dashboards, data scientists and AI. Data engineers build the "roads and pipes" that data travels on.

    ## What a data engineer actually does

    - **Ingests** data from source systems: databases, files, APIs, streams of device events.
    - **Transforms** it: removes duplicates, fixes types, joins sources and applies business rules.
    - **Models** it into tables people can easily query, like facts and dimensions.
    - **Stores** it in the right place (lake, warehouse, lakehouse) in the right format.
    - **Automates and schedules** pipelines so they run without anyone clicking anything.
    - **Ensures quality** with checks and tests, and **monitors** pipelines so problems are caught early.
    - **Secures and governs** data: access, personal data, retention and documentation.

    ## Why it matters

    Analysts and data scientists can't do anything useful with broken, late or inconsistent data. A commonly quoted estimate is that they spend most of their time just finding and cleaning data. Good data engineering means one trusted, documented, up-to-date dataset instead of everyone cleaning their own copy.

    ## In this JD (Cummins DE 1)

    You'd build pipelines on Azure and Databricks that bring together data like **warranty claims, engine telemetry, manufacturing and parts data**, model it as reusable **data products**, apply **quality checks and governance**, and deliver it to Power BI dashboards, analysts and AI/ML use cases.

    ## Interview answers

    - **"What does a data engineer do?"** "Builds and maintains reliable pipelines that ingest data from source systems, clean and model it, and deliver it to analytics, reporting and ML, with quality checks, monitoring and governance."
    - **"Why do you want to be a data engineer?"** Connect it to something real: you enjoy building systems that make data trustworthy and usable, and mention your project.
  `),

  roles: C(`
    > **In one line:** data teams have several roles. **Data engineers** build the pipelines and platforms; **analytics engineers** model clean data for analysis; **data analysts** answer business questions and build dashboards; **data scientists / ML engineers** build predictive models; **platform engineers** run the infrastructure. They overlap, but each has a main focus.

    | Role | Main focus | Typical tools |
    |---|---|---|
    | **Data engineer** | Ingestion, pipelines, storage, data quality, reliability | Python, SQL, Spark, Databricks, Data Factory, Kafka |
    | **Analytics engineer** | Turning clean data into business-ready models and metrics | SQL, dbt, semantic models |
    | **Data analyst** | Answering business questions, reports and dashboards | SQL, Excel, Power BI |
    | **Data scientist** | Statistics and ML models to predict or explain | Python, notebooks, ML libraries |
    | **ML engineer** | Putting models into production and keeping them working | Python, MLflow, feature stores, APIs |
    | **Platform / cloud engineer** | Infrastructure, security, networking, CI/CD | Terraform, Azure, Kubernetes |
    | **Data steward / owner** | Definitions, quality rules, access approvals | Catalog, glossary |

    ## How data engineers work with each role

    - **With analysts:** agree on definitions and grain, then deliver clean gold tables.
    - **With data scientists:** provide feature tables with history and no "future" data leaking in.
    - **With owners and stewards:** implement their quality and access rules.
    - **With platform engineers:** use the platform's templates, security and CI/CD.

    ## Interview answer

    - **"Data engineer vs data scientist vs data analyst?"** "The engineer builds reliable pipelines and datasets; the analyst uses them to answer business questions and build reports; the scientist builds predictive models on them."
  `),

  lifecycle: C(`
    > **In one line:** the **data engineering lifecycle** is the path data takes: **generation** at the source → **ingestion** → **storage** → **transformation** → **serving** to users, with **security, governance, quality, orchestration and monitoring** running underneath every stage.

    ## Each stage with an example (warranty claims)

    1. **Generation:** a dealer enters a claim in the CRM system. The data engineer doesn't own this system but must understand it: what fields exist, how often it changes, how to read it.
    2. **Ingestion:** a Data Factory pipeline copies new and changed claims every night into the lake.
    3. **Storage:** raw files land in ADLS bronze; cleaned Delta tables are kept in silver and gold.
    4. **Transformation:** Databricks jobs deduplicate claims, join them with dealers and engines and calculate approval rates.
    5. **Serving:** gold tables feed a Power BI dashboard, analysts' SQL and an ML model that predicts failures.

    ## The "undercurrents" (things that apply to every stage)

    - **Security:** who can access what at each stage.
    - **Data management and governance:** catalog, ownership, lineage, retention.
    - **Quality:** checks at ingestion, after transformation, before serving.
    - **Orchestration:** scheduling and ordering the steps (Databricks Jobs, Data Factory).
    - **Monitoring:** knowing when anything fails or is late.
    - **Software engineering practices:** Git, testing, CI/CD.

    ## Interview answer

    - **"Describe the data lifecycle."** "Data is generated in source systems, ingested into the platform, stored in layers, transformed into clean, modelled tables and served to dashboards, analysts and ML, with security, governance, quality, orchestration and monitoring throughout."
  `),

  datatypes: C(`
    > **In one line:** data comes in three shapes. **Structured** data fits neat rows and columns (database tables, CSV). **Semi-structured** data has some structure but it's flexible and nested (JSON, XML, logs). **Unstructured** data has no fixed structure (PDFs, images, audio, free text). Each needs different storage and processing.

    ## The three shapes

    | Type | What it looks like | Examples at Cummins | How it's usually stored and handled |
    |---|---|---|---|
    | **Structured** | Fixed columns and types | Claims table, parts master, production orders | Relational databases, Delta tables; queried with SQL |
    | **Semi-structured** | Nested fields; fields may vary between records | Telemetry JSON from engines, API responses, event logs | Landed as JSON files, then parsed into columns in silver |
    | **Unstructured** | No columns at all | Service manuals (PDF), technician notes, photos of failed parts | Object storage; processed with text extraction, ML or GenAI |

    ## Why the shape matters to a data engineer

    - **Structured** data is easy to query, but source systems change their schemas, so you still need checks.
    - **Semi-structured** data is flexible for producers but has to be **flattened** (nested fields turned into columns) before analysts can use it. Fields can be missing or have different types in different records.
    - **Unstructured** data is now valuable for **GenAI and RAG** (searching manuals and service notes), so it needs extraction, chunking and metadata.

    **A related idea: schema-on-write vs schema-on-read.**
    - *Schema-on-write:* a warehouse checks the structure **when data is written**, so bad data is rejected early.
    - *Schema-on-read:* a lake stores raw files and applies a structure **when data is read**. It's flexible, but problems are found later.
    - The lakehouse uses both: raw in bronze, enforced schemas from silver onwards.

    ## Interview answer

    - **"Structured vs semi-structured vs unstructured?"** "Structured data has fixed columns, like database tables; semi-structured is nested and flexible, like JSON; unstructured has no schema, like PDFs and images. Each needs different storage and processing."
  `),

  oltpolap: C(`
    > **In one line:** **OLTP** systems run the business: many small, fast reads and writes of individual records (submit a claim, update an order). **OLAP** systems analyse the business: few, large queries that scan and aggregate millions of rows (claims by month and model). They're designed in opposite ways, which is why data is copied from OLTP to OLAP.

    | | OLTP (transactions) | OLAP (analytics) |
    |---|---|---|
    | Purpose | Run daily operations | Analyse and report |
    | Typical query | Read or update **one** claim by ID | SUM over **millions** of claims grouped by month |
    | Users | Applications, many at once | Analysts, dashboards |
    | Data model | Normalised (3NF): many tables, little repetition | Denormalised: star schema of facts and dimensions |
    | Storage layout | Row-oriented: whole rows together | Column-oriented: each column stored together |
    | Data | Current state | History over years |
    | Examples | SQL Server, Oracle, Postgres behind the CRM or ERP | Databricks SQL, Synapse, Snowflake, Power BI models |

    ## Why not just run reports on the OLTP database?

    - **Big analytical queries slow down the operational system,** so dealers trying to submit claims would suffer.
    - **OLTP keeps current state,** often overwriting history that analysis needs.
    - **Normalised tables need many joins** for analysis, and row storage reads every column even when you need two.
    - **Data from several systems** (CRM, ERP, telemetry) has to be combined, which one OLTP database can't do.

    So data engineers **copy data from OLTP systems into an OLAP platform** (the lakehouse), reshaping it on the way. That's ETL/ELT.

    ## Interview answer

    - **"OLTP vs OLAP?"** "OLTP handles many small transactions on current data with normalised, row-oriented tables; OLAP handles large analytical queries over history with denormalised, columnar storage. We move data from OLTP to OLAP so reporting doesn't slow down operations."
  `),

  storage: C(`
    > **In one line:** the main places to store data are **relational databases** (for applications), **data warehouses** (structured analytics), **data lakes** (cheap raw files of any type) and **lakehouses** (lake files plus a table format like Delta for reliability). File formats matter too: **CSV and JSON** are simple but slow; **Parquet** is columnar, compressed and fast for analytics.

    ## The storage options

    | Option | Good for | Example |
    |---|---|---|
    | **Relational database** | Applications, transactions | SQL Server behind the CRM |
    | **NoSQL database** | Huge scale or flexible structures for applications | Cosmos DB, Cassandra, MongoDB |
    | **Data warehouse** | Clean, structured BI | Synapse, Snowflake |
    | **Data lake** | All raw data cheaply, any format | Files in ADLS |
    | **Lakehouse** | One copy for BI, data science and ML, reliably | Delta tables on ADLS, used through Databricks |

    ## File formats

    | Format | Row or column | Pros | Cons |
    |---|---|---|---|
    | **CSV** | Row | Simple, readable everywhere | No types, no compression, slow to query, commas inside values cause trouble |
    | **JSON** | Row | Handles nested data | Large, slow to parse |
    | **Parquet** | **Column** | Compressed, stores types, reads only needed columns, keeps min/max stats to skip data | Not human-readable; files can't be edited in place |
    | **Avro** | Row | Compact, has a schema; good for streaming messages | Slower than Parquet for analytics |
    | **Delta** | Column (Parquet + log) | Everything Parquet has, plus transactions, updates and time travel | Needs a Delta-aware engine |

    **Why columnar is faster for analytics:** a query like "average claim_amount by model" needs 2 columns out of 40. Parquet reads only those 2, and similar values in a column compress very well, so far less data is read from storage.

    ## Interview answer

    - **"Why use Parquet instead of CSV?"** "Parquet is columnar and compressed with types and statistics, so queries read only the needed columns and skip irrelevant data. It's much smaller and faster than CSV for analytics."
  `),

  pipelines: C(`
    > **In one line:** a **data pipeline** is an automated series of steps that **moves data from sources, transforms it and loads it** into a destination, on a schedule or continuously. A good pipeline is **reliable, idempotent (safe to rerun), monitored, tested and documented**.

    ## The parts of a pipeline

    1. **Source:** where data comes from (CRM database, files, API, Kafka).
    2. **Ingestion:** copying it in, full or incremental.
    3. **Transformation:** cleaning, joining, applying rules, aggregating.
    4. **Destination:** where it ends up (silver and gold Delta tables).
    5. **Orchestration:** what runs it, in what order, with retries (Databricks Jobs, Data Factory, Airflow).
    6. **Quality checks and monitoring:** is the output right and on time?

    ## Qualities of a good pipeline

    - **Idempotent:** running it twice for the same day gives the same result, with no duplicates. *How?* MERGE on a key, or overwrite only that day's partition.
    - **Incremental:** processes only new or changed data instead of everything every time.
    - **Recoverable:** after a failure it can be rerun or backfilled for a specific date range.
    - **Observable:** logs, row counts, alerts and lineage.
    - **Tested:** code tests and data quality checks.
    - **Parameterised:** a run date or environment passed in, not hard-coded.

    ## Words you'll hear

    - **DAG:** the graph of tasks and their dependencies in an orchestrator.
    - **Backfill:** rerunning a pipeline for past dates, for example after fixing a bug.
    - **SLA:** when the output must be ready, e.g. 7 a.m.
    - **Upstream / downstream:** sources feeding your step / consumers depending on it.

    ## Interview answers

    - **"What makes a pipeline production-ready?"** "It's idempotent, incremental, parameterised, tested, monitored with alerts, documented, and deployed through CI/CD with retries and a way to backfill."
    - **"What does idempotent mean?"** "Running it more than once with the same input gives the same result, so reruns after failures don't create duplicates."
  `),

  etlelt: C(`
    > **In one line:** **ETL** (Extract, Transform, Load) cleans and reshapes data **before** loading it into the destination. **ELT** (Extract, Load, Transform) loads the raw data **first** and transforms it **inside** the destination, using its powerful compute. Modern cloud lakehouses mostly use **ELT**.

    ## The difference, step by step

    - **ETL:** pull data from the CRM → transform it on a separate server (clean, join, aggregate) → load only the finished result into the warehouse. *Common when* warehouse compute was expensive and limited.
    - **ELT:** pull data from the CRM → load it raw into the lake (bronze) → transform it with Spark or SQL inside the lakehouse (silver, gold). *Common now because* cloud storage is cheap and compute scales on demand.

    | | ETL | ELT |
    |---|---|---|
    | Where transformation runs | A separate engine before loading | Inside the warehouse or lakehouse |
    | Raw data kept? | Often not | Yes (bronze), so you can reprocess anytime |
    | Flexibility | New needs may require re-extracting | Just write new transformations on the raw data |
    | Fit | Older on-premises warehouses; masking sensitive data before it lands | Cloud lakehouses (Databricks, Snowflake) |

    ## Why ELT has become the default

    - **Keeping raw data** means that when a bug is found or a new requirement appears, you just rerun the transformation. There's no need to pull from the source again.
    - **Lakehouse compute (Spark, SQL warehouses)** is powerful and elastic.
    - **Transformations live as SQL or PySpark code in Git,** tested and versioned (for example with dbt or Databricks jobs).

    **When ETL still makes sense:** when sensitive data must be masked or removed **before** it's allowed into the platform, or when the destination can't do heavy transformation.

    ## Interview answer

    - **"ETL vs ELT?"** "ETL transforms data before loading it into the target; ELT loads raw data first and transforms it inside the target. In a lakehouse we use ELT: raw data lands in bronze and Spark or SQL builds silver and gold, so we can always reprocess."
  `),

  batchstream: C(`
    > **In one line:** **batch** processing handles data in chunks on a schedule (e.g. every night). **Stream** processing handles data continuously, within seconds of it arriving. Batch is simpler and cheaper; streaming is for when you **really** need fresh data. **Micro-batch** (small batches every minute or so) sits in between.

    | | Batch | Streaming |
    |---|---|---|
    | When it runs | On a schedule: hourly, daily | Continuously |
    | Delay (latency) | Minutes to hours | Seconds to a minute |
    | Complexity | Lower: easy to rerun and debug | Higher: state, late events, always-on jobs |
    | Cost | Compute only while running | Compute running all the time |
    | Examples | Daily claims load, monthly finance reports | Engine fault alerts, live telemetry dashboards |

    ## How to choose

    Ask: **what decision depends on how fresh the data is, and what's the cost of it being an hour old?**
    - A monthly failure-rate report → **daily batch** is plenty.
    - An alert when an engine reports a critical fault so a technician can call the customer → **streaming**.
    - Many "real-time" requests turn out to be fine with **hourly** data once you ask why.

    **On Databricks the line is blurred:** Structured Streaming can run continuously, or with **trigger(availableNow=True)** it processes all new data and stops. That gives you streaming's incremental bookkeeping with batch's cost.

    ## Interview answer

    - **"Batch vs streaming: when would you use each?"** "Batch for scheduled processing where minutes or hours of delay are fine, which is simpler and cheaper; streaming when decisions need data within seconds, like fault alerts. I check what freshness the business actually needs first."
  `),

  realtime: C(`
    > **In one line:** "real-time" means different things: **true real-time** (milliseconds, e.g. engine control), **near real-time** (seconds to a few minutes, e.g. fault alerts, live dashboards) and **frequent batch** (every 15–60 minutes). Data platforms usually deliver **near real-time**, and you should always ask what latency is really needed.

    ## Why the definition matters

    Each step down in delay costs more:
    - more complex code (state, late data, exactly-once);
    - always-on compute;
    - harder debugging.

    Agreeing on "data within 5 minutes" vs "within 1 second" changes the design completely.

    ## A near-real-time design (engine telemetry)

    1. Engines send readings to **IoT Hub / Event Hubs**.
    2. A **Structured Streaming** job writes them to a bronze Delta table every minute.
    3. Another streaming job checks for critical fault codes and writes alerts to a table, or sends them to a service app.
    4. A dashboard reads the latest data; heavy history analysis still runs in daily batch jobs.

    ## Interview answer

    - **"A stakeholder asks for a real-time dashboard. What do you do?"** "Ask what decision it supports and how fresh the data must be. If minutes are fine, use micro-batch streaming or frequent batch. Use true streaming only where seconds matter, because it costs more and is more complex."
  `),

  ingestion: C(`
    > **In one line:** **ingestion** is getting data from source systems into the platform. The main choices are **full vs incremental loads**, **batch vs streaming**, and **push vs pull**. Incremental methods include **watermarks** and **CDC (change data capture)**.

    ## Full vs incremental

    - **Full load:** copy everything every time. Simple and always complete, but slow and costly for big tables. Fine for small reference tables.
    - **Incremental with a watermark:** remember the highest updated_at value already loaded and next time load only rows newer than that.
      - Simple, but it misses **deletes**.
      - It depends on the source updating that column reliably.
    - **CDC (change data capture):** read the source database's **change log**, which records every insert, update and delete. It catches deletes and doesn't load the source database heavily. *Tools:* Debezium, Data Factory CDC, SQL Server CDC.

    ## Push vs pull

    - **Pull:** your pipeline asks the source for data (query a database, call an API on a schedule).
    - **Push:** the source sends data to you (events to Kafka or Event Hubs, files dropped into storage).

    ## Common source types and how to ingest them

    | Source | Typical method |
    |---|---|
    | Relational database (CRM, ERP) | Data Factory copy with a watermark, or CDC |
    | Files (CSV or JSON dropped by partners) | Auto Loader picks up new files |
    | REST APIs | Python job with paging, retries and rate limits |
    | Device or event streams | IoT Hub / Event Hubs / Kafka with Structured Streaming |
    | SaaS apps (Salesforce) | Built-in connectors |

    ## Ingestion good practices

    - **Land raw data unchanged** in bronze, adding load time, source and file name.
    - **Make it idempotent,** so a rerun doesn't duplicate.
    - **Handle schema changes:** detect new or changed columns and alert, rather than silently failing.
    - **Reconcile:** compare row counts with the source.

    ## Interview answers

    - **"Watermark vs CDC?"** "A watermark loads rows whose updated_at is newer than the last load. It's simple but misses deletes and depends on a reliable timestamp. CDC reads the database's change log, so it captures inserts, updates and deletes with little load on the source."
    - **"How would you ingest a 500 million row table that changes daily?"** "An initial full load, then incremental daily loads using CDC or a watermark, MERGEd into a Delta table on the primary key."
  `),

  srcdst: C(`
    > **In one line:** **sources** are where data comes from (application databases, ERP and CRM systems, files, APIs, devices); **destinations** are where it's delivered (lakehouse tables, warehouses, BI models, APIs, other applications). A data engineer must understand each source's quirks and each destination's needs.

    ## What to find out about every source

    - **What system and who owns it?** (CRM owned by the warranty IT team)
    - **How to access it:** database connection, API, file drop or stream. Is it on-premises or in the cloud?
    - **How much data and how often does it change?**
    - **Is there a reliable updated_at column or CDC?** How are deletes handled?
    - **Keys:** what uniquely identifies a record?
    - **Data quality quirks:** free-text fields, duplicates, time zones, codes that changed meaning.
    - **Limits:** API rate limits, maintenance windows, not overloading a production database.
    - **Sensitivity:** personal data, export-controlled data.

    ## Common destinations

    - **Lakehouse tables** (bronze, silver, gold Delta) for analysts and data science.
    - **BI semantic models** (Power BI) for dashboards.
    - **Feature tables** for ML.
    - **Reverse ETL:** sending results **back** into operational systems, e.g. a "likely failure" score sent to the service CRM.
    - **APIs or files for partners** (dealers, suppliers), filtered to their own data.

    ## Interview answer

    - **"What do you check before building a pipeline from a new source?"** "Ownership, access method, volume and change rate, how to detect changes and deletes, keys, quality quirks, load limits and data sensitivity."
  `),

  consumers: C(`
    > **In one line:** **data consumers** are everyone and everything that uses the data: **business users** through dashboards, **analysts** writing SQL, **data scientists and ML models**, **GenAI assistants**, **applications**, and **external partners**. Each needs data shaped, delivered and secured differently.

    | Consumer | What they need | How you serve them |
    |---|---|---|
    | **Executives and managers** | A few trusted KPIs, refreshed reliably | Power BI dashboards on certified gold tables and semantic models |
    | **Analysts** | Clean, documented, easy-to-join tables | Gold star schemas in the catalog, a SQL warehouse |
    | **Data scientists** | Detailed history, labels, point-in-time correct features | Silver tables, feature tables |
    | **ML models in production** | Fresh features with the same logic as in training | A feature store, scheduled feature pipelines |
    | **GenAI / RAG assistants** | Clean, chunked documents with metadata and permissions; well-described tables | Vector indexes, good catalog descriptions |
    | **Applications** | Fast lookups via API, or data pushed back | APIs, reverse ETL |
    | **External partners (dealers, suppliers)** | Only their own data, securely | Filtered shares (Delta Sharing) or extracts |

    ## Why thinking about consumers matters

    The JD's "Data-as-a-Product" idea starts here: you design each dataset for the people who'll use it. Ask them about the grain, definitions, freshness and format **before** building, and measure whether they actually use it after.

    ## Interview answer

    - **"Who are the consumers of a data platform, and how do their needs differ?"** "Business users need trusted dashboards, analysts need clean documented tables, data scientists need detailed history and features, applications need APIs and partners need secure filtered access. I design each data product around its users."
  `),
};
