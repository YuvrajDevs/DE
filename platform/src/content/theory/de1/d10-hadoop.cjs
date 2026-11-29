const { T } = require('../_t.cjs');
const A = md => ({ ...T(md), level: 'aware' });

module.exports = {
  hadoopwhat: A(`
    > **In one line:** **Hadoop** was the first popular open-source system for storing and processing **very large data across many cheap machines**. It has three main parts: **HDFS** (storage), **MapReduce** (processing) and **YARN** (resource management). Today cloud storage and Spark have mostly replaced it, but its ideas are still everywhere, and many companies still run or are migrating Hadoop clusters.

    ## Why it mattered

    Before Hadoop, handling terabytes meant buying very expensive specialised machines. Hadoop showed you could use **hundreds of ordinary servers**: split the data across them, process each piece where it's stored, and survive machines failing.

    ## The parts

    - **HDFS (Hadoop Distributed File System):** splits files into large blocks and stores copies across machines.
    - **MapReduce:** a way of writing parallel jobs in two steps, map and reduce.
    - **YARN:** decides which job gets which machines' CPU and memory.
    - **The ecosystem around it:** **Hive** (SQL on Hadoop), **HBase** (a NoSQL database on HDFS), **Sqoop** (copying from relational databases), **Oozie** (scheduling).

    ## Why companies moved away

    - On Hadoop, storage and compute live on the **same machines**, so you pay for both all the time and can't scale them separately.
    - Running a cluster (upgrades, failed disks, tuning) needs a dedicated team.
    - **Spark** is faster than MapReduce, and cloud object storage is cheaper and easier than HDFS.

    **Migration pattern you might work on:** HDFS data → ADLS; Hive tables → Delta tables in Unity Catalog; MapReduce / Hive jobs → Spark on Databricks; Oozie → Databricks Jobs or Data Factory.

    ## Interview answer

    - **"What is Hadoop and why is it less used now?"** "An open-source framework for storing (HDFS) and processing (MapReduce, with YARN managing resources) big data on clusters of cheap machines. Cloud object storage and Spark replaced it because they separate storage from compute, are faster and need less maintenance."
  `),

  hdfs: A(`
    > **In one line:** **HDFS** stores big files by splitting them into large **blocks** (128 MB by default) and keeping **3 copies of each block** on different machines. A **NameNode** keeps track of where every block is; **DataNodes** store the blocks.

    ## How it works

    - A 1 GB file becomes 8 blocks of 128 MB, each copied to 3 different DataNodes.
    - **If a machine dies,** the NameNode notices and makes new copies of its blocks from the remaining ones.
    - **Data locality:** jobs are sent to the machines that already hold the blocks, instead of moving data over the network.
    - **Write once, read many:** files are written whole and not edited in place, like cloud object storage.
    - **Weak spots:**
      - the NameNode holds all file information in memory, so **millions of small files** overload it (the original "small file problem");
      - the NameNode must be made highly available, or it's a single point of failure.

    **Cloud equivalent:** ADLS Gen2 or S3. They're durable, nearly unlimited and separate from compute.

    ## Interview answer

    - **"How does HDFS store data?"** "Files are split into large blocks, each replicated (by default 3 times) across DataNodes, with the NameNode tracking block locations. It's built for large files written once and read many times."
  `),

  mapreduce: A(`
    > **In one line:** **MapReduce** processes data in two steps. **Map** runs on each piece of data in parallel and outputs key-value pairs; the system then **shuffles** all pairs with the same key to the same place; **Reduce** combines each key's values. It's slow because it writes to disk between steps, which is why Spark replaced it.

    ## Example: counting claims per engine model

    1. **Map:** each machine reads its block of claims and outputs (engine_model, 1) for every claim, e.g. (X15, 1), (B6.7, 1), (X15, 1).
    2. **Shuffle and sort:** all pairs with key X15 are sent to the same reducer.
    3. **Reduce:** the reducer for X15 adds up the 1s → (X15, 48,210).

    That's exactly what «SELECT engine_model, COUNT(*) FROM claims GROUP BY engine_model» does. Spark and Hive still use the same map, shuffle, reduce idea underneath. **The shuffle is the costly part,** just as in Spark.

    ## Why Spark is faster

    MapReduce writes results to disk after every map and reduce step, and a multi-step job chains several MapReduce jobs, each reading and writing disk. Spark keeps intermediate data in memory and plans the whole multi-step job at once.

    ## Interview answer

    - **"Explain MapReduce."** "Map processes data in parallel into key-value pairs, a shuffle groups the pairs by key, and reduce aggregates each key's values. It's reliable but slow because it writes to disk between steps; Spark does the same in memory with a better optimiser."
  `),

  hive: A(`
    > **In one line:** **Hive** lets you query files in HDFS (or cloud storage) using **SQL** (called HiveQL). It turns SQL into distributed jobs. Its lasting contribution is the **Hive metastore**: a catalog of table names, columns and file locations that Spark and many other tools still use or copy.

    ## Key ideas

    - **Tables over files:** a Hive table is a definition (columns, types, format) pointing at a folder of files. The files stay where they are.
    - **Schema-on-read:** the structure is applied when the data is read, not checked when files are written.
    - **Managed vs external tables:**
      - dropping a *managed* table deletes the files too;
      - dropping an *external* table deletes only the definition and leaves the files.
      - The same distinction exists in Databricks and Unity Catalog.
    - **Metastore:** the database storing all table definitions. Before Unity Catalog, Databricks used a Hive metastore per workspace.

    ## Interview answer

    - **"What is Hive and the Hive metastore?"** "Hive is a SQL engine over files in HDFS or cloud storage. Its metastore holds table definitions (columns, formats, locations), which Spark and Databricks also used. Unity Catalog is the modern replacement with governance on top."
  `),

  hivepart: A(`
    > **In one line:** **partitioning** stores a table's files in **folders by a column's value** (e.g. claim_date=2026-11-29/), so queries that filter on that column read only the matching folders (**partition pruning**). **Bucketing** splits data into a fixed number of files by hashing a column, which helps joins. The same ideas apply to Spark and Delta today.

    ## Partitioning

    «««
    /claims/claim_date=2026-11-28/part-0001.parquet
    /claims/claim_date=2026-11-29/part-0001.parquet
    »»»
    A query with «WHERE claim_date = '2026-11-29'» reads only one folder instead of the whole table.

    - **Choose a column that's commonly filtered and has few distinct values:** date, month or region.
    - **Don't partition by high-cardinality columns** like claim_id or engine serial. That creates millions of tiny folders and files and makes everything slower.

    ## Bucketing

    Rows are hashed by a column (e.g. dealer_id) into a fixed number of buckets (files). Two tables bucketed the same way on the join key can be joined without a full shuffle. It's used less with Delta, where **Z-ORDER / liquid clustering** cover similar needs.

    ## Interview answer

    - **"Partitioning vs bucketing?"** "Partitioning splits data into folders by column value so filters skip irrelevant folders, and is best on low-cardinality columns like date. Bucketing hashes a column into a fixed number of files, which helps joins and aggregations on that column."
  `),

  hbase: A(`
    > **In one line:** **HBase** is a **wide-column NoSQL database** that runs on top of HDFS. It gives **fast reads and writes of individual rows by key** over billions of rows, which plain HDFS files can't do.

    ## Key points

    - Data is looked up by a **row key**; rows are stored sorted by that key.
    - Columns are grouped into **column families**, and each row can have different columns.
    - **Good for:** fast lookups and writes at huge scale, such as the latest status of each device or time series stored by device_id plus time.
    - **Bad for:** SQL-style joins and ad-hoc analytics.
    - **Row key design is everything:** a key starting with the timestamp sends all new writes to one server (a "hotspot"). A key like device_id followed by the timestamp spreads the load.

    **Cloud equivalents:** Azure Cosmos DB, Google Bigtable, Amazon DynamoDB.

    ## Interview answer

    - **"What is HBase used for?"** "Fast key-based reads and writes over very large data on Hadoop, such as time-series or device state lookups. Not for joins or analytics."
  `),

  hadoopspark: A(`
    > **In one line:** Spark is **not** a replacement for all of Hadoop. It replaces **MapReduce** (processing). Spark can run on Hadoop (reading HDFS, scheduled by YARN), but today it more often runs on **cloud storage with Databricks**, which replaces HDFS and YARN as well.

    | | Hadoop MapReduce | Spark |
    |---|---|---|
    | Speed | Slow: disk between every step | Fast: in memory, optimised plans |
    | Ease of use | Verbose Java code | SQL, Python, DataFrames |
    | Workloads | Batch only | Batch, SQL, streaming, ML |
    | Storage | HDFS | HDFS, ADLS, S3, Delta |

    ## Interview answer

    - **"Hadoop vs Spark?"** "Hadoop is a storage and processing ecosystem; Spark is a processing engine. Spark replaced MapReduce because it's much faster and easier, and it can use HDFS or, more commonly now, cloud object storage."
  `),

  cassandra: A(`
    > **In one line:** **Apache Cassandra** is a **wide-column NoSQL database** built for **huge volumes of writes** and **always being available**, spread across many servers and even data centres with no single master. You design tables **around the queries** you'll run, not around entities.

    ## Key points

    - **No master:** every node is equal, so there's no single point of failure.
    - **Very fast writes,** which suits time series and event data (e.g. telemetry from millions of engines).
    - **Partition key:** decides which node stores the row, e.g. engine_id. **Clustering key:** decides the sort order inside the partition, e.g. event_time.
    - **Query-first design:** you often keep the same data in several tables, each shaped for one query, because joins aren't supported.
    - **Tunable consistency:** you choose per query how many copies must respond (the CAP trade-off: availability vs consistency).

    ## Interview answer

    - **"When would you use Cassandra?"** "For very high write volumes and high availability across regions, such as time-series telemetry, with tables designed around known queries using partition and clustering keys."
  `),

  dynamodb: A(`
    > **In one line:** **Amazon DynamoDB** is a fully managed **key-value / document NoSQL database** on AWS that returns single items in milliseconds at any scale. The Azure equivalent is **Cosmos DB**. You look things up by a **partition key** (and optionally a **sort key**), and design the table around your access patterns.

    ## Key points

    - **Fully managed and serverless:** no servers; it scales automatically, and you pay per request or per provisioned capacity.
    - **Partition key** (e.g. engine_id) spreads data across servers; **sort key** (e.g. event_time) orders items within a partition, allowing range queries.
    - **Good for:** application data needing fast lookups (user sessions, device state, carts).
    - **Not for:** analytics, joins or ad-hoc queries. Data is exported or streamed to the lakehouse for analysis.
    - **Hot partitions:** if one key gets most of the traffic, it's throttled, so choose keys that spread load.

    ## Interview answer

    - **"DynamoDB / Cosmos DB vs a relational database?"** "They're managed NoSQL stores for fast key-based access at massive scale with flexible items, designed around access patterns. Relational databases support joins, complex queries and strong relational integrity."
  `),

  mongodb: A(`
    > **In one line:** **MongoDB** is a **document database**: it stores records as flexible **JSON-like documents**, where each document can have nested fields and different fields from its neighbours. It's popular for applications whose data structure changes often.

    ## Key points

    - **Document** = one record, like one JSON object; **collection** = a group of documents (like a table).
    - **Nested data:** an engine document can contain an array of its service events, so one read fetches everything about it.
    - **Flexible schema:** new fields can be added without changing a table definition. That's convenient, but it means data engineers ingesting it must handle missing and changing fields.
    - **Indexes and queries** on any field; an aggregation pipeline for grouping.
    - **Ingesting into the lakehouse:** read the documents (or a change stream) into bronze as JSON, then **flatten** nested fields into silver columns.

    ## Interview answer

    - **"When would you choose MongoDB?"** "When application data is naturally document-shaped and nested, and its structure changes often, such as product catalogues or device profiles. For analytics, I'd ingest and flatten it into the lakehouse."
  `),

  scalajava: A(`
    > **In one line:** Spark itself is written in **Scala**, which runs on the **JVM** (the Java Virtual Machine), so Scala and Java are Spark's "native" languages. Most data engineers today use **PySpark (Python) or SQL**, which give the same performance for DataFrame work. Knowing that Scala exists and why is enough for DE 1.

    ## What to know

    - **DataFrame and SQL code runs at the same speed** whether written in Python or Scala, because all of them become the same optimised plan running in the JVM.
    - **Python is slower only for Python UDFs** (row-by-row Python functions), because data must move between the JVM and Python.
    - **Scala is still used** for some older codebases, custom low-level Spark code and some streaming systems. **Java** appears in Kafka clients and older Hadoop jobs.
    - **The JD lists Python, SQL and Spark;** you aren't expected to write Scala.

    ## Interview answer

    - **"Do you know Scala?"** "I work in PySpark and SQL. Since DataFrame code compiles to the same plan in the JVM, performance is the same as Scala for most work. I understand Spark is written in Scala and could read basic Scala code if needed."
  `),
};
