const { T } = require('../_t.cjs');
const C = md => ({ ...T(md), level: 'core' });
const A = md => ({ ...T(md), level: 'aware' });

module.exports = {
  cloudwhat: C(`
    > **In one line:** cloud computing means **renting** computers, storage and ready-made services from a provider (Microsoft Azure, AWS, Google Cloud) over the internet, **paying only for what you use**, instead of buying and running your own servers.

    ## Why data teams moved to the cloud

    - **No waiting for hardware.** On-premises, a new server can take weeks to buy and set up. In the cloud you get one in minutes.
    - **Scale up and down.** A nightly Spark job can use 50 machines for one hour and then release them. You pay for one hour, not for 50 machines sitting idle all day.
    - **Storage is cheap and nearly unlimited.** Object storage (like Azure Data Lake Storage) costs a few rupees per GB per month, so companies can keep raw data for years.
    - **Ready-made services.** Instead of installing and patching Kafka, Spark or a database yourself, you use a managed version and the provider handles the upkeep.
    - **Separation of storage and compute** (the most important idea): data sits in cheap storage, and compute clusters are started only when needed, then stopped. On old Hadoop clusters, storage and compute lived on the same machines, so you paid for both all the time.

    ## Key words

    | Word | Meaning |
    |---|---|
    | **Region** | A geographic location with data centres, e.g. Central India. You choose it for speed and for legal reasons (data must stay in India) |
    | **Availability zone** | Separate data centres within one region; spreading across them survives one building failing |
    | **Elasticity** | Automatically adding or removing resources as load changes |
    | **Managed service** | The provider runs the software (patches, backups, scaling); you just use it |
    | **Pay-as-you-go** | Billed per second, per hour or per GB actually used |

    ## The trade-offs (say these to sound balanced)

    - **Costs can grow quietly:** a cluster left running all weekend is a real bill. Cost monitoring is part of the job.
    - **Vendor lock-in:** using very provider-specific services makes moving later harder. Open formats like Parquet and Delta reduce this.
    - **Shared responsibility:** the provider secures the data centres and hardware; **you** still secure your data, access and configuration.

    ## Interview answers

    - **"Why cloud for data engineering?"** "Elastic compute you pay for only when it runs, cheap unlimited storage, managed services so we don't run infrastructure, and separating storage from compute so each scales on its own."
    - **"What does separating storage and compute mean?"** "Data lives in object storage, and compute clusters read it when needed and are shut down after. You can scale or stop compute without touching the data, and several engines can read the same data."
  `),

  iaas: C(`
    > **In one line:** cloud services come in three levels of "how much the provider manages for you": **IaaS** (you rent virtual machines and manage everything on them), **PaaS** (you get a ready platform and just bring your code or data) and **SaaS** (you use finished software). Data engineers mostly use **PaaS**.

    ## The pizza comparison

    - **IaaS (Infrastructure as a Service)** is like buying the ingredients: you get a virtual machine, and you install the operating system updates, Spark, monitoring and everything else yourself. *Example:* Azure Virtual Machines, AWS EC2.
    - **PaaS (Platform as a Service)** is like ordering a pizza to bake at home: the platform is ready; you bring your code or data. *Example:* Azure Databricks, Azure SQL Database, Azure Data Factory.
    - **SaaS (Software as a Service)** is like eating at a restaurant: finished software you just log into. *Example:* Power BI service, Salesforce, Microsoft 365.
    - **Serverless** is PaaS taken further: you don't even choose or see machines; you submit work and pay per run or per query. *Example:* Azure Functions, Databricks serverless SQL, BigQuery.

    ## Who manages what

    | Layer | IaaS | PaaS | SaaS |
    |---|---|---|---|
    | Hardware, network, data centre | Provider | Provider | Provider |
    | Operating system and patches | **You** | Provider | Provider |
    | Runtime (Spark, database engine) | **You** | Provider | Provider |
    | Your code, data, access settings | **You** | **You** | Mostly provider; you still manage users and data |

    ## Why data teams prefer PaaS and serverless

    Time spent patching servers and tuning clusters is time not spent building pipelines. Managed services also come with backups, scaling and security features built in. IaaS is used only when you need full control, for example running special software that has no managed version.

    ## Interview answers

    - **"IaaS vs PaaS vs SaaS with examples?"** "IaaS: rented VMs where you manage the OS and software, like Azure VMs. PaaS: a managed platform where you bring code, like Databricks or Azure SQL. SaaS: finished software, like Power BI service."
    - **"What is serverless?"** "You don't manage or even see servers; the provider runs your code or query on demand and bills per use, like Azure Functions or serverless SQL warehouses."
  `),

  cloudtypes: A(`
    > **In one line:** **public cloud** is shared provider infrastructure (Azure, AWS), **private cloud** is cloud-style infrastructure run for one company (often in its own data centre), **hybrid** mixes on-premises systems with public cloud, and **multi-cloud** uses more than one public provider.

    ## Each type in plain words

    - **Public cloud:** you rent from Azure, AWS or Google. Cheapest to start, fastest to scale. Most new data platforms live here.
    - **Private cloud:** the company runs its own cloud-like platform. More control and sometimes required for strict rules, but you buy and run the hardware.
    - **Hybrid cloud:** some systems stay on-premises (for example a factory's manufacturing system or an old SAP installation), while the analytics platform lives in the public cloud. Data flows between them through secure network links.
    - **Multi-cloud:** using two providers, for example Azure for the data platform and AWS for one product team. Usually because of acquisitions or specific services, not by design.

    ## Why it matters for a company like Cummins

    Large manufacturers are almost always **hybrid**: plant systems, ERP and engineering data often sit on-premises, and the data engineer builds pipelines that move that data securely into the cloud lakehouse. That's why tools like the **self-hosted integration runtime** in Azure Data Factory exist: a small agent inside the company network that can reach on-premises databases and send data to the cloud.

    ## Interview answer

    - **"What is hybrid cloud and why do companies use it?"** "Running some systems on-premises and others in public cloud, connected securely. Companies keep systems that are hard to move, or legally must stay local, on-premises, and put analytics in the cloud for scale."
  `),

  objstore: C(`
    > **In one line:** **object storage** (Azure Data Lake Storage Gen2 / Blob, Amazon S3, Google Cloud Storage) stores files of any type as "objects" in containers, cheaply and almost without limit. It's the foundation of every data lake and lakehouse: all the Parquet and Delta files live here.

    ## How it's different from a normal disk

    - **It's accessed over the network through an API,** not attached to one machine. Any number of clusters can read the same files at once.
    - **Very cheap per GB,** and it grows automatically. You never "run out of disk".
    - **Very durable:** the provider keeps multiple copies, so losing data to hardware failure is extremely unlikely.
    - **Files are written whole.** You can't edit the middle of a file; you write a new file. *Why does this matter?* That's why table formats like Delta write new files and track versions instead of updating files in place.

    ## Azure words to know

    | Word | Meaning |
    |---|---|
    | **Storage account** | The top-level resource that holds your storage |
    | **Container** | A top-level folder-like grouping, e.g. raw, bronze, silver, gold |
    | **ADLS Gen2** | Blob storage with a real folder structure (hierarchical namespace), which makes renaming folders fast and permissions per folder possible. The standard for Azure data lakes |
    | **abfss://** | The address format Spark uses, e.g. abfss://silver@mylake.dfs.core.windows.net/claims/ |

    ## Storage tiers (cost vs speed)

    - **Hot:** frequently read data. Higher storage cost, cheap to read.
    - **Cool / Cold:** rarely read data. Cheaper to store, more expensive to read.
    - **Archive:** almost never read (old backups, legal records). Very cheap to store, but takes hours to bring back.

    **Lifecycle rules** move files between tiers automatically, for example "move raw files to cool after 30 days and delete after 2 years". This is a simple way to implement retention.

    ## Good practices

    - **Organise by layer and date:** /bronze/crm/claims/ingest_date=2026-11-29/.
    - **Avoid millions of tiny files:** listing and opening each file has a cost, so many tiny files make queries slow. Aim for files of roughly 100 MB to 1 GB.
    - **Access through identities** (managed identities, service principals), not shared storage keys.

    ## Interview answers

    - **"Why is object storage used for data lakes?"** "It's cheap, scales without limit, is highly durable, and many compute engines can read the same files at once, which is what lets storage and compute be separate."
    - **"What is ADLS Gen2?"** "Azure Blob storage with a hierarchical namespace, so it has real folders, fast renames and folder-level permissions. It's Azure's standard data lake storage."
  `),

  lakearch: C(`
    > **In one line:** a **data warehouse** stores clean, structured data for fast SQL reporting; a **data lake** stores all raw data of any type cheaply in files; a **lakehouse** combines them by adding a **table format** (like Delta Lake) on top of lake files, giving warehouse features (reliable updates, schemas, fast SQL) on cheap lake storage. Data inside is usually organised as **bronze, silver and gold** layers (the medallion architecture).

    ## The three in plain words

    | | Data warehouse | Data lake | Lakehouse |
    |---|---|---|---|
    | What it stores | Clean, structured tables | Anything: CSV, JSON, Parquet, images, logs | Anything, with tables managed on top |
    | Cost | Higher | Low | Low |
    | Reliability of updates | Strong (transactions) | Weak: half-written files, no updates | Strong, thanks to the table format |
    | Good for | BI and reporting | Raw storage, data science | BI, data science, ML and streaming on one copy |
    | Example | Azure Synapse dedicated pool, Snowflake | Plain files in ADLS | Databricks with Delta Lake on ADLS |

    **Why lakes alone went wrong ("data swamp"):** with plain files there were no transactions, so a failed job could leave half the files written; no schema checks, so bad data crept in; and no easy updates or deletes. The lakehouse fixes these problems while keeping the cheap storage.

    ## Medallion architecture (bronze, silver, gold)

    - **Bronze (raw):** data exactly as it arrived from the source, plus load metadata (load time, source file). *Why keep it raw?* So you can always reprocess from the original if a later step had a bug.
    - **Silver (cleaned):** duplicates removed, types fixed, invalid rows quarantined, keys standardised, sources joined. One reliable version of each business entity, like claims, engines and dealers.
    - **Gold (business-ready):** facts and dimensions, aggregates and data products shaped for specific uses: dashboards, ML features, reports.

    **Example for warranty claims:** CRM JSON files land in bronze → silver.claims has one clean row per claim with valid dealer and engine keys → gold.fact_claims plus gold.claims_monthly_by_model feed Power BI.

    ## Interview answers

    - **"Lake vs warehouse vs lakehouse?"** "A warehouse is structured and reliable but costly; a lake is cheap raw files without reliability; a lakehouse adds a table format like Delta to lake storage so you get transactions, schemas and fast SQL on cheap storage."
    - **"Explain the medallion architecture."** "Bronze keeps raw data as it arrived for replay, silver is cleaned and conformed entities, and gold is business-ready models and aggregates for consumers."
  `),

  tableformats: C(`
    > **In one line:** a **table format** (Delta Lake, Apache Iceberg, Apache Hudi) is a layer of **metadata on top of Parquet files** that turns a folder of files into a real table, with **transactions, updates and deletes, schema checks, time travel and faster queries**. Delta Lake is the default on Databricks.

    ## The problem it solves

    A folder of Parquet files has no idea which files belong to the "current" table. If a job crashes halfway, readers see half the new files. You can't update one row. Nothing stops someone writing the wrong columns.

    ## How Delta Lake works (simply)

    - The data is still ordinary **Parquet files.**
    - Next to them is a folder called **_delta_log** holding a list of numbered commits (00000.json, 00001.json, ...). Each commit says "these files were added, these were removed".
    - **The current table is whatever the log says.** A writer adds new files and then writes one commit; if it crashes before the commit, readers never see the half-written files. That's how you get **ACID transactions** (all-or-nothing writes) on simple storage.
    - An **update** doesn't edit files (object storage can't). It writes new files with the changed rows and marks the old files as removed in the log.

    ## Features you should be able to name

    | Feature | What it means | Why it's useful |
    |---|---|---|
    | **ACID transactions** | Writes are all-or-nothing; readers see a consistent version | No half-loaded tables |
    | **MERGE, UPDATE, DELETE** | Change individual rows | Upserts from CDC, GDPR deletes |
    | **Schema enforcement** | Rejects writes with wrong columns or types | Bad data can't sneak in |
    | **Schema evolution** | Allows adding new columns when you say so | Sources can grow safely |
    | **Time travel** | Query an older version: «SELECT * FROM claims VERSION AS OF 12» | Debugging, audits, recovering from a bad load |
    | **OPTIMIZE** | Combines small files into bigger ones | Faster reads |
    | **Z-ORDER / liquid clustering** | Places related rows together in files | Queries can skip files that don't match |
    | **VACUUM** | Physically deletes old files no longer needed | Saves storage; completes real deletion |

    ## Delta vs Iceberg vs Hudi

    All three do similar things. **Delta** is native to Databricks; **Iceberg** is widely supported by many engines (Snowflake, AWS, Trino); **Hudi** focuses on frequent upserts. Today tools increasingly read more than one format, so the choice matters less than it used to.

    ## Interview answers

    - **"What is Delta Lake?"** "An open table format on top of Parquet files. A transaction log tracks which files make up each version of the table, giving ACID writes, MERGE and DELETE, schema enforcement and time travel on object storage."
    - **"How does time travel work?"** "Every write creates a new version in the transaction log, and old files are kept until VACUUM, so you can query the table as it was at an earlier version or timestamp."
    - **"Why run OPTIMIZE?"** "Frequent small writes create many small files that slow down reads. OPTIMIZE combines them into larger files."
  `),

  filemove: C(`
    > **In one line:** getting data **into** the cloud lake means picking the right way to move it: **batch copies** with an orchestration tool (Azure Data Factory), **incremental file loading** with Databricks Auto Loader, **streaming** through Kafka or Event Hubs, or **bulk transfer** for huge one-time moves. You also need to make every load **safe to rerun**.

    ## The common ways

    | Method | How it works | Use for |
    |---|---|---|
    | **Azure Data Factory (ADF) copy activity** | A scheduled pipeline copies tables or files from a source (SQL Server, SAP, SFTP, APIs) into the lake | Daily or hourly batch loads from business systems |
    | **Self-hosted integration runtime** | A small agent installed inside the company network that lets ADF reach on-premises systems | On-premises databases and file shares |
    | **Databricks Auto Loader** | Watches a storage folder and loads **only new files**, remembering which it has processed | Files arriving continuously from other systems |
    | **Streaming (Event Hubs / Kafka)** | Events sent one by one as they happen | Telemetry, clickstreams, near-real-time data |
    | **Bulk transfer (AzCopy, Data Box)** | Command-line copy or even a shipped physical disk | One-time migration of many terabytes |

    ## Full vs incremental loads

    - **Full load:** copy the whole table every time. Simple, but slow and expensive for big tables. Fine for small reference tables like a list of plants.
    - **Incremental load:** copy only new or changed rows, using a **watermark** (for example "updated_at greater than the last value I loaded") or **CDC** (change data capture: reading the database's change log). Necessary for large tables.

    ## Making loads safe (the parts interviewers like)

    - **Idempotent loads:** running the same load twice must not create duplicates. Use MERGE on a key, or overwrite only the affected date partition.
    - **Land raw first:** copy into bronze unchanged, then transform. If transformation has a bug, you can re-run it without pulling from the source again.
    - **Record metadata:** source file name, load time and run ID on every row, so you can trace and fix problems.
    - **Check what arrived:** compare row counts with the source and check that the files are complete before processing.
    - **Secrets in Key Vault,** never in pipeline code.

    ## Interview answers

    - **"How would you load data from an on-premises SQL Server into the lake daily?"** "An ADF pipeline using a self-hosted integration runtime, copying incrementally with a watermark column into bronze as Parquet, then a Databricks job merging it into a silver Delta table, with row-count checks and alerts."
    - **"What is Auto Loader?"** "A Databricks feature that incrementally picks up new files from a storage folder, keeping track of which files it already processed so each file loads exactly once."
  `),

  clouddw: A(`
    > **In one line:** a **cloud data warehouse** (Snowflake, Azure Synapse, Google BigQuery, Amazon Redshift, Databricks SQL) is a managed service for running fast SQL over large structured data, with storage and compute billed separately and scaled on demand.

    ## What makes them fast

    - **Columnar storage:** they read only the columns a query needs.
    - **Massively parallel processing (MPP):** a query is split across many machines that each work on part of the data.
    - **Partition and file pruning:** they keep min and max values per file, so they skip files that can't match the filter.
    - **Result caching:** repeated identical queries return instantly.

    ## The main options in one line each

    - **Snowflake:** runs on any cloud; separate "virtual warehouses" (compute clusters) for each team; very easy to use.
    - **Azure Synapse Analytics:** Microsoft's warehouse; dedicated pools (provisioned) or serverless SQL over lake files.
    - **BigQuery:** fully serverless; you pay per amount of data scanned.
    - **Databricks SQL warehouses:** SQL compute that queries Delta tables in the lakehouse directly, so there is no separate warehouse copy.

    **Why the lakehouse trend matters here:** instead of copying data from the lake into a separate warehouse, many companies now run warehouse-style SQL directly on Delta tables. One copy of the data means less cost and fewer mismatched numbers.

    ## Interview answer

    - **"What makes a cloud warehouse different from a normal database?"** "It's built for analytics: columnar storage, parallel processing across many machines and separate scaling of storage and compute, rather than fast single-row transactions."
  `),

  clusters: C(`
    > **In one line:** a **cluster** is a group of virtual machines that work together to run Spark: one **driver** that plans the work and several **workers** that do it. In Databricks you choose cluster types and sizes, and use **job clusters** that start for a job and shut down after, to control cost.

    ## The parts

    - **Driver:** runs your notebook or job's main program, plans the work and collects results. If the driver runs out of memory (for example from collecting a huge result to it), the whole job fails.
    - **Workers:** run the actual tasks on pieces of the data in parallel.
    - **Node type:** the VM size, with more memory, more CPU or local SSD depending on the work.

    ## Types of compute in Databricks

    | Type | What it is | Use for |
    |---|---|---|
    | **All-purpose cluster** | Stays on while people use it interactively | Developing in notebooks |
    | **Job cluster** | Created when a scheduled job starts, deleted when it ends | Production pipelines (cheaper) |
    | **SQL warehouse** | Compute for SQL queries and BI tools | Dashboards, analysts |
    | **Serverless** | Databricks manages the machines; starts in seconds | Jobs and SQL without cluster setup |

    ## Settings that control cost and speed

    - **Autoscaling:** set a minimum and maximum number of workers, and Databricks adds workers when there's more work.
    - **Auto-termination:** shut down an idle cluster after, say, 30 minutes. *Why?* Forgotten clusters running over a weekend are one of the most common cloud cost surprises.
    - **Spot instances:** spare cloud capacity at a big discount, but it can be taken back at short notice. Fine for workers on retry-safe jobs, not for the driver.
    - **Cluster policies:** rules set by admins that limit sizes and enforce tags, so nobody accidentally starts a huge cluster.

    ## Interview answers

    - **"All-purpose vs job cluster?"** "All-purpose clusters are for interactive development and stay up while used. Job clusters are created for one scheduled run and terminated after, which is cheaper and isolated for production."
    - **"How do you keep cluster costs down?"** "Job clusters for production, autoscaling, auto-termination, spot workers for retry-safe jobs, right-sized node types and cluster policies."
  `),

  cloudsec: C(`
    > **In one line:** cloud security for data means **who can get in** (identity), **what they can do** (permissions), **how data is protected** (encryption), **how secrets are stored** (Key Vault) and **which networks can reach what** (private networking), all under the **shared responsibility model**: the provider secures the cloud itself; you secure what you put in it.

    ## Identity: who is it?

    - **Microsoft Entra ID** (formerly Azure Active Directory) holds all users and groups.
    - **Service principals and managed identities** are identities for **applications and pipelines**, not people. A Databricks job reads storage using a managed identity, so there's no password to leak.
    - **Rule:** pipelines never run under a person's account. *Why?* When that person leaves, the pipeline breaks, and their personal access is far broader than the job needs.

    ## Permissions: what can they do?

    - **RBAC (role-based access control):** roles like "Storage Blob Data Reader" are given to groups on a resource.
    - **Least privilege:** give only what's needed, e.g. a job that reads bronze and writes silver gets exactly those rights.
    - **Data-level permissions** are handled by Unity Catalog (table, row and column rules).

    ## Protecting data

    - **Encryption at rest:** stored data is encrypted on disk (on by default in Azure). Some companies manage their own keys (customer-managed keys).
    - **Encryption in transit:** data moving over the network uses TLS (HTTPS).
    - **Secrets in Azure Key Vault:** passwords, connection strings and API keys are stored in Key Vault and read at run time. They're never written in notebooks or Git. In Databricks you read them through **secret scopes** with dbutils.secrets.get.

    ## Networking

    - **Private endpoints:** storage and databases get a private address inside the company's virtual network, so they aren't reachable from the public internet.
    - **VNet injection:** Databricks clusters run inside the company's own virtual network.
    - **Firewalls and IP allow-lists** to limit who can connect.

    ## Monitoring

    Turn on **audit logs** (who accessed what), alerts on unusual access, and regular reviews of who has which permissions.

    ## Interview answers

    - **"How would you store a database password used by a pipeline?"** "In Azure Key Vault, read at run time through a Databricks secret scope, never written in code, with access to the secret limited to the job's identity."
    - **"What is a managed identity?"** "An identity Azure creates for a resource like a Data Factory or Databricks workspace, used to access other resources without storing any password."
    - **"What is the shared responsibility model?"** "The cloud provider secures the physical infrastructure; the customer secures their data, identities, access and configuration."
  `),

  clouds: A(`
    > **In one line:** the three big providers offer equivalent building blocks under different names. Know the Azure names well (the JD is Azure and Databricks) and be able to map them to AWS and Google.

    ## The name map

    | Need | Azure | AWS | Google Cloud |
    |---|---|---|---|
    | Object storage / data lake | **ADLS Gen2 / Blob Storage** | S3 | Cloud Storage |
    | Batch orchestration and copy | **Data Factory** | Glue, Step Functions | Cloud Composer, Data Fusion |
    | Spark platform | **Azure Databricks**, Synapse Spark | EMR, Databricks on AWS | Dataproc |
    | Data warehouse | **Synapse**, Fabric Warehouse | Redshift | BigQuery |
    | Event streaming | **Event Hubs** (Kafka-compatible) | Kinesis, MSK | Pub/Sub |
    | Serverless functions | **Azure Functions** | Lambda | Cloud Functions |
    | Secrets | **Key Vault** | Secrets Manager | Secret Manager |
    | Identity | **Entra ID** | IAM | Cloud IAM |
    | IoT ingestion | **IoT Hub** | IoT Core | (partners) |
    | Catalog / governance | **Purview**, Unity Catalog | Glue Catalog, Lake Formation | Dataplex |

    ## How to answer "have you used AWS / GCP?"

    "I've worked mostly with [your tool], but the concepts transfer directly: S3 is the equivalent of ADLS, Glue or Step Functions of Data Factory, Redshift of Synapse. The patterns (object storage, managed Spark, orchestration, IAM) are the same across providers."
  `),

  azure: C(`
    > **In one line:** a typical **Azure data platform** uses **ADLS Gen2** for storage, **Data Factory** to bring data in and schedule jobs, **Databricks** to transform it into Delta tables, **Event Hubs / IoT Hub** for streaming data, **Key Vault** for secrets, **Unity Catalog / Purview** for governance and **Power BI** for reporting.

    ## The services and their jobs

    | Service | Job in the platform |
    |---|---|
    | **ADLS Gen2** | Stores every layer (bronze, silver, gold) as Parquet and Delta files |
    | **Azure Data Factory (ADF)** | Copies data from 100+ sources (SQL Server, SAP, SFTP, REST APIs), schedules and chains pipelines |
    | **Azure Databricks** | Spark notebooks and jobs that clean, join and model data; SQL warehouses for analysts |
    | **Event Hubs** | Receives streams of events; speaks the Kafka protocol |
    | **IoT Hub** | Receives telemetry from devices such as engines, securely, at large scale |
    | **Key Vault** | Holds passwords, keys and certificates |
    | **Unity Catalog** | Permissions, lineage and catalog for Databricks tables |
    | **Microsoft Purview** | Company-wide catalog, classification and glossary |
    | **Azure Monitor / Log Analytics** | Logs, metrics and alerts for the whole platform |
    | **Power BI** | Dashboards and semantic models for business users |
    | **Microsoft Fabric** (newer) | An all-in-one SaaS analytics platform built around OneLake |

    ## How they fit together (walk through this in an interview)

    1. **ADF** copies dealer and claims data from on-premises SQL Server and SAP into **ADLS bronze** every night, using a self-hosted integration runtime.
    2. **Engine telemetry** streams through **IoT Hub / Event Hubs**, and a Databricks streaming job writes it to bronze Delta tables.
    3. **Databricks jobs** clean and join the data into **silver**, then build **gold** facts, dimensions and aggregates.
    4. **Unity Catalog** controls who can see which tables, with lineage captured automatically.
    5. **Power BI** reads gold tables through a Databricks SQL warehouse.
    6. **Key Vault** stores all connection secrets; **Azure Monitor** and job alerts notify the team when something fails.

    ## ADF words to know

    - **Pipeline:** a workflow of steps (activities).
    - **Activity:** one step, e.g. Copy, Run Databricks notebook, Lookup, ForEach.
    - **Linked service:** the connection details for a source or destination.
    - **Dataset:** a pointer to specific data in a linked service, e.g. one table.
    - **Trigger:** what starts a pipeline: a schedule, a file arriving or a manual run.
    - **Integration runtime:** the compute that does the copying (Azure-hosted, or self-hosted inside the company network).

    ## Interview answers

    - **"Describe an end-to-end Azure data pipeline."** Walk through the six steps above.
    - **"ADF vs Databricks: when to use which?"** "ADF for moving data and orchestrating schedules with many ready connectors; Databricks for heavy transformation in Spark. Commonly ADF copies into the lake and triggers Databricks jobs, though Databricks Workflows can also orchestrate on its own."
  `),

  databricks: C(`
    > **In one line:** **Databricks** is a managed platform for data engineering, analytics and ML built on **Apache Spark** and **Delta Lake**. It gives you notebooks, clusters, scheduled **Jobs/Workflows**, **Lakeflow (Delta Live Tables) pipelines**, **SQL warehouses**, and **Unity Catalog** for governance, all in one workspace. It's central to this JD.

    ## The pieces and what each one is for

    | Piece | What it does |
    |---|---|
    | **Workspace** | The web environment where you write notebooks, see jobs and browse data |
    | **Notebooks** | Interactive documents mixing Python, SQL and Scala cells |
    | **Clusters / serverless compute** | The machines that run your code |
    | **Jobs (Workflows / Lakeflow Jobs)** | Schedule notebooks, Python files or SQL as tasks with dependencies, retries and alerts |
    | **Lakeflow Declarative Pipelines (formerly Delta Live Tables)** | You declare tables and their quality rules; Databricks handles ordering, retries and incremental processing |
    | **Auto Loader** | Incrementally ingests new files from cloud storage |
    | **SQL warehouses** | Compute for SQL queries, dashboards and BI tools |
    | **Unity Catalog** | One place for permissions, lineage and discovery across tables, files and ML models |
    | **Repos / Git folders** | Connect notebooks to Git for version control |
    | **MLflow** | Tracks ML experiments and manages models |
    | **Asset Bundles** | Define jobs and pipelines as code and deploy them through CI/CD |

    ## Unity Catalog's three-level names

    Tables are named **catalog.schema.table**, for example prod.warranty.fact_claims.
    - **Catalog:** usually an environment or a business area (dev, prod, or quality).
    - **Schema:** a group of related tables (warranty, telemetry).
    - **Table / view:** the data itself.

    ## A typical Databricks pipeline

    1. Auto Loader reads new JSON files into **bronze** Delta tables.
    2. A notebook or Lakeflow pipeline cleans and deduplicates into **silver**, using MERGE for updates.
    3. SQL builds **gold** aggregates.
    4. A **Job** runs all three daily with retries and email or Teams alerts on failure.
    5. Power BI reads gold through a **SQL warehouse**; Unity Catalog controls access.

    ## Interview answers

    - **"What is Databricks and why use it?"** "A managed Spark and Delta Lake platform that combines data engineering, SQL analytics and ML in one place, with governance through Unity Catalog. It saves running Spark yourself and gives a lakehouse on cheap cloud storage."
    - **"What is Delta Live Tables / Lakeflow?"** "A declarative way to build pipelines: you define each table and its quality expectations, and Databricks works out the order, runs incrementally and tracks data quality."
    - **"How do you schedule and monitor Databricks pipelines?"** "With Databricks Jobs: tasks with dependencies, retries, timeouts and failure alerts, plus the job run history and Spark UI for debugging."
  `),

  iac: A(`
    > **In one line:** **Infrastructure as Code (IaC)** means describing cloud resources (storage accounts, Databricks workspaces, clusters, permissions) in **code files** that are kept in Git and applied automatically, instead of clicking around the portal. Common tools are **Terraform**, **Bicep / ARM** (Azure) and **Databricks Asset Bundles**.

    ## Why it matters

    - **Repeatable:** dev, test and prod are built from the same code, so they really match.
    - **Reviewed:** changes go through pull requests like application code, so mistakes are caught before they happen.
    - **Recoverable:** if an environment is broken or deleted, you rebuild it from code.
    - **Auditable:** Git history shows who changed what and when.
    - *The problem it avoids:* "configuration drift", where someone clicks a change in prod and nobody knows why prod behaves differently from test.

    ## What it looks like

    A short Terraform example that creates a storage account:
    «««
    resource "azurerm_storage_account" "lake" {
      name                     = "cumminsdatalake"
      resource_group_name      = "rg-data"
      location                 = "centralindia"
      account_tier             = "Standard"
      account_replication_type = "ZRS"
      is_hns_enabled           = true   # ADLS Gen2
    }
    »»»
    You run **terraform plan** to see what would change, then **terraform apply** to make it so.

    **Databricks Asset Bundles** do the same for Databricks jobs and pipelines: a YAML file describes the job, and the CI/CD pipeline deploys it to dev, then test, then prod.

    ## Interview answer

    - **"What is Infrastructure as Code?"** "Defining cloud resources in version-controlled code, such as Terraform or Bicep, so environments are repeatable, reviewed through pull requests and can be rebuilt automatically."
  `),

  cost: A(`
    > **In one line:** in the cloud you pay for what runs, so a data engineer helps keep costs down by **right-sizing and stopping compute**, **storing data efficiently** and **watching spend**. Most waste comes from compute left running and from queries that read far more data than needed.

    ## Where the money goes

    - **Compute** (clusters, SQL warehouses) is usually the largest cost.
    - **Storage** is cheap per GB but grows forever if old data is never removed.
    - **Data movement:** copying data out of a region or out of the cloud costs extra ("egress").

    ## Practical ways to save

    - **Compute:**
      - use job clusters for production;
      - turn on auto-termination and autoscaling;
      - use spot instances for workers on retry-safe jobs;
      - pick node sizes that match the work;
      - use serverless for small, spiky workloads.
    - **Queries and data layout:**
      - partition or cluster tables so queries skip most files;
      - OPTIMIZE to remove small files;
      - select only the columns you need;
      - process incrementally instead of reprocessing all history every day.
    - **Storage:**
      - lifecycle rules to move old raw data to cool or archive tiers;
      - VACUUM old Delta files;
      - delete unused tables.
    - **Visibility:**
      - **tag** every cluster and job with team and project, so costs can be split by owner;
      - set **budgets and alerts** in Azure Cost Management;
      - review the most expensive jobs every month.

    ## Interview answer

    - **"How would you reduce the cost of a Databricks pipeline?"** "Run it on a job cluster with autoscaling and auto-termination, use spot workers if it's retry-safe, process incrementally instead of full reloads, optimise file sizes and partitioning so less data is read, and tag it so its cost is visible."
  `),
};
