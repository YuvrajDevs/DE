const { T } = require('../_t.cjs');
const C = md => ({ ...T(md), level: 'core' });

module.exports = {
  govwhat: C(`
    > **In one line:** data governance is the set of **roles, rules, processes and tools** that make sure a company's data is **known, trusted, secure, compliant and used well**: who owns it, what it means, who may see it, how good it must be, and how long it is kept.

    ## Why it exists

    Without governance:
    - nobody knows which "revenue" table is the right one;
    - sensitive data (like customer phone numbers) gets copied everywhere;
    - people can't find data, so they rebuild it;
    - auditors ask questions nobody can answer;
    - AI projects get trained on data nobody trusts.

    Governance turns data from a risk into an asset.

    ## The main areas (pillars)

    | Area | Question it answers | How |
    |---|---|---|
    | **Ownership** | Who is responsible for this data? | Data owners and stewards named for each dataset |
    | **Metadata and catalog** | What data exists and what does it mean? | A searchable catalog, a business glossary |
    | **Quality** | Is the data good enough to use? | Quality checks, SLAs, certification |
    | **Access and security** | Who can see or change what? | Permissions, masking, row and column security |
    | **Privacy and compliance** | Are we allowed to use it this way? | Tagging personal data, laws like DPDP and GDPR, export control |
    | **Retention** | How long do we keep it? | Retention schedules, archiving, deletion |
    | **Lineage** | Where did it come from and where does it go? | Automatic lineage tracking |
    | **Standards** | How do we name, model and document things? | Conventions, templates, reviews |

    ## How companies organise it

    - **Centralised:** one central team defines and enforces everything. Consistent, but slow, and it becomes a bottleneck.
    - **Federated (most common today):** a central team sets the standards and runs the platform and catalog, while each business area (supply chain, quality, finance) owns its own data.
    - **Governance as code:** permissions, quality rules and tags are written in code and enforced automatically by the platform, not kept in spreadsheets. *Why?* Rules nobody enforces just become documents nobody reads.

    ## What a data engineer actually does for governance

    The JD says: "Implements data governance: metadata, access and **retention** for internal and external users". In practice that means:
    - registering every table in the catalog with an owner, description and tags;
    - tagging personal data columns and applying masks or row filters;
    - building quality checks and publishing their results;
    - capturing lineage (by using tools that record it automatically);
    - implementing retention (dropping old partitions, cleaning old versions, lifecycle rules on storage);
    - granting access through groups and approved processes, never to individuals one by one.

    **Critical data elements:** the few fields that drive finance, safety and legal reporting (claim amounts, failure codes, engine serial numbers) get the strictest governance.

    **Rules worth naming in an interview:** India's **DPDP Act 2023** (personal data protection), **GDPR** for EU data, US **export controls** for engineering data (the JD mentions these), and **SOX** for financial reporting.

    ## Interview answers

    - **"What is data governance and what's a data engineer's role in it?"** "It's the roles, rules and tools that make data trusted, secure and compliant. A data engineer implements it: catalog entries with owners, access through groups, masking personal data, quality checks, lineage and retention."
    - **"How would you govern a new dataset end to end?"** "Name an owner, register it in the catalog with a description and grain, classify and tag sensitive columns, set access policies, add quality checks with an SLA, make sure lineage is captured, set retention, and certify it once it meets the standard."
  `),

  metadata: C(`
    > **In one line:** metadata is **data about data**. **Technical** metadata describes structure (columns, types, location). **Business** metadata describes meaning (definitions, owners). **Operational** metadata describes what happened (when it loaded, how many rows, whether checks passed).

    ## Examples for a silver.claims table

    | Type | Example |
    |---|---|
    | **Technical** | Column names and types, where the Delta table is stored, how it's partitioned, file count |
    | **Business** | "One row per warranty claim submitted by a dealer"; owner: Warranty Operations; claim_amount = amount requested, excluding tax, in rupees |
    | **Operational** | Last updated 05:42; 1,203 rows added; 14 of 14 quality checks passed |
    | **Security** | Classified as Confidential; no personal data columns; kept 7 years |
    | **Lineage** | Built from bronze.crm_claim_events by the claims_silver job |
    | **Usage** | Queried by 23 people a week; used by 4 dashboards and 1 ML model |

    ## Why it matters

    - **Discovery:** people find the right data instead of rebuilding it.
    - **Understanding:** everyone reads a column the same way.
    - **Trust:** freshness and quality are visible next to the data.
    - **Automation (metadata-driven pipelines):** one generic pipeline can be driven by a configuration table listing each source, its key, its load type and its schedule. Adding a new source becomes adding a row, not writing new code.
    - **Compliance:** tags like "PII" or "retain 7 years" drive masking and deletion automatically.
    - **AI:** AI assistants that answer questions from data need good descriptions to give correct answers.

    **Active metadata** goes one step further: the metadata *triggers* actions. For example, tagging a column "PII" automatically applies a mask, or a missed freshness target automatically marks downstream reports as possibly out of date.

    ## How to manage it

    - **Capture technical and operational metadata automatically,** from the catalog, the table format and the orchestrator.
    - **Business metadata needs people:** owners and stewards write the definitions. Make "description and owner filled in" part of the definition of done for every new table.
    - **Keep descriptions next to the code** (for example in dbt YAML files or table comments), so they're versioned and deployed along with the table and don't go stale.

    ## Interview answers

    - **"Technical vs business metadata?"** "Technical is structure: columns, types, location, partitions. Business is meaning: definitions, owners, units. There's also operational metadata like load times, row counts and check results."
    - **"What is a metadata-driven pipeline?"** "Generic pipeline code driven by a configuration table that lists sources, keys, load types and schedules, so adding a source is a config change instead of new code."
  `),

  catalog: C(`
    > **In one line:** a **data catalog** is the searchable list of all of a company's datasets, with their **descriptions, owners, quality, lineage and access rules**. It's how people **find** data and decide whether to **trust** it.

    ## What a good catalog entry shows

    For each table:
    - name, description and owner;
    - **grain** (what one row means);
    - column descriptions and tags (for example "PII");
    - freshness and quality status;
    - a "certified" badge if it's an official dataset;
    - lineage (where it comes from, what uses it);
    - how many people use it;
    - how to request access.

    ## The main tools

    | Tool | Notes |
    |---|---|
    | **Databricks Unity Catalog** | Governs Databricks tables, files and models, and **enforces** access (permissions, masks); captures lineage automatically |
    | **Microsoft Purview** | An enterprise-wide catalog that scans Azure, on-premises and other systems; business glossary and classification |
    | AWS Glue / Google Dataplex | The AWS and Google equivalents |
    | Collibra, Alation, DataHub | Other enterprise and open-source catalogs |

    Companies often have **two kinds together**: a technical catalog that **enforces access** (Unity Catalog) and a business-facing catalog for **discovery** (Purview). On Azure, many companies run both, with Unity Catalog's information shown in Purview.

    ## Making a catalog actually useful (discoverability)

    A catalog with 20,000 undocumented tables is no help. It needs care:
    - every new table registered automatically, with an owner, description and grain required before it goes to production;
    - certified datasets shown first in search; old ones clearly marked "deprecated";
    - business glossary terms linked to tables and columns;
    - usage hints such as "most queried" and example queries.

    ## Common problems

    - **Filled automatically but empty of meaning:** tables listed with no descriptions or owners.
    - **Stale entries** for deleted tables, or tables nobody registered.
    - **Permissions not enforced:** the catalog says "restricted", but the underlying storage is open to everyone.

    ## Interview answers

    - **"What is a data catalog and why does it matter?"** "A searchable inventory of datasets with descriptions, owners, quality, lineage and access. It lets people find data and judge whether to trust it, instead of rebuilding it."
    - **"How do you make data discoverable and trusted?"** "Register every table with an owner, description and grain, show quality and freshness, certify official datasets, link glossary terms, and deprecate old copies."
  `),

  ownership: C(`
    > **In one line:** every important dataset needs a **data owner** (the business person accountable for it), a **data steward** (who looks after its definitions and quality day to day) and **data custodians** (the engineers who build and run it). Clear ownership is what makes data problems actually get fixed.

    ## The roles

    | Role | Responsibilities | Example for claims data |
    |---|---|---|
    | **Data owner** | Accountable; approves definitions, access, quality targets and retention | Head of Warranty Operations |
    | **Data steward** | Maintains definitions, watches quality, answers questions, approves access on the owner's behalf | A warranty data analyst |
    | **Custodian / engineer** | Builds and runs the pipelines and storage; implements the controls | The data engineering team |
    | **Producer** | Creates the data at the source; responsible for it being right when entered | The CRM team, dealers |
    | **Consumer** | Uses the data within the rules; reports problems | Analysts, data scientists |

    ## Why ownership matters

    - **Quality questions are business decisions.** "Is a claim with amount 0 valid?" isn't for an engineer to guess. The owner or steward decides; the engineer implements the rule.
    - **Access requests need someone who understands the data** and how sensitive it is.
    - **Definitions need authority.** Without an owner, three teams define "active dealer" three different ways.
    - **Incidents need a contact.** When the source data is wrong, someone must be responsible for fixing it.

    ## Making it work

    - Record the owner in the catalog for every certified dataset.
    - Route access requests to owners automatically.
    - Review unused or ownerless tables every quarter.
    - **Warning signs of missing ownership:** tables nobody claims, quality alerts nobody answers, and access requests stuck on "who can approve this?"

    ## Interview answers

    - **"Data owner vs steward vs custodian?"** "The owner is the accountable business person who decides meaning and access. The steward maintains definitions and quality day to day. The custodian is the engineer who builds and runs the data."
    - **"Who decides whether a data quality rule is right?"** "The business owner or steward. Engineers implement and automate it."
  `),

  access: C(`
    > **In one line:** access control decides **who can see or change which data**: whole tables, or just certain **rows** and **columns**. Access is granted to **groups**, based on **roles** or **tags**, following **least privilege** (only the access someone needs), with approvals, regular reviews and audit logs.

    ## The main approaches

    | Approach | How it works | Example |
    |---|---|---|
    | **RBAC** (role-based) | Permissions are given to roles or groups; people join groups | The claims_readers group can read gold.claims |
    | **ABAC** (attribute-based) | Rules based on tags on the data and attributes of the user | "Mask every column tagged PII unless the user is in privacy_approved" |
    | **Row-level security** | Each user sees only certain rows | A dealer sees only claims where dealer_id is their own |
    | **Column masking** | Sensitive columns are hidden or partly hidden | An email shows as a***@x.com for most users |

    **In Databricks Unity Catalog:**
    «««sql
    GRANT SELECT ON TABLE gold.claims TO claims_readers;
    »»»
    Row filters and column masks are small functions attached to a table, so the rule applies **everywhere the table is queried**, including notebooks. That's safer than the older approach of creating a separate view for each audience.

    ## Principles

    - **Least privilege:** give the minimum access needed. By default, give access to the cleaned gold tables, not the raw data.
    - **Groups, not individuals:** people move teams, and managing access per person becomes impossible.
    - **Separation of duties:** the person who approves access isn't the person requesting it; only the pipelines' service accounts can write to production.
    - **Temporary access for elevated rights,** which expires automatically.
    - **Regular access reviews** (for example quarterly) to remove access people no longer need.
    - **Audit logs** of who accessed what.
    - **External users** (partners, dealers) get a separate, filtered share containing only their own data.

    ## Common problems

    - **Access granted at the storage level** (with storage keys) goes around the catalog's careful row and column rules.
    - **"Temporary" admin access** that's never removed.
    - **Masked data leaking** through joins, or through copies made into less protected places.

    ## Interview answers

    - **"How would you let dealers query claims but only see their own?"** "Row-level security: a row filter on the claims table that compares dealer_id with the user's dealer group, applied wherever the table is queried."
    - **"RBAC vs ABAC?"** "RBAC grants permissions to roles or groups. ABAC uses tags and user attributes, like 'mask anything tagged PII unless the user is approved', which scales better across many tables."
    - **"How do you give external partners access?"** "A separate filtered share, such as Delta Sharing, containing only their data, with contractual controls and audit logs."
  `),

  retentionpol: C(`
    > **In one line:** a **retention policy** says how long each kind of data is kept and what happens after (archive, anonymise or delete). **Privacy** rules say how personal data may be collected, used, shared and erased. Data engineers implement both in how tables are stored and how pipelines run.

    ## Laws and rules to know by name

    - **India's DPDP Act 2023:** consent, using data only for its stated purpose, collecting only what's needed, the right to correction and erasure, and reporting breaches.
    - **GDPR (EU):** similar ideas, including the "right to be forgotten".
    - **Industry rules:** financial records kept for a number of years, warranty and safety records, **export control** (limits on who can access certain engineering data and where it may be stored).
    - **Company policies:** classification levels (public, internal, confidential, restricted) and retention schedules.

    ## How to implement retention

    - **Partition tables by date,** so removing old data means **dropping old partitions**, which takes seconds instead of a slow DELETE.
    - **In Delta tables:** DELETE the old rows, then run **VACUUM** to physically remove the old files once the time-travel window has passed. *Why both?* Delta keeps old file versions for time travel, so a DELETE alone doesn't physically remove the data.
    - **Storage lifecycle rules:** automatically move raw files to cheaper storage after some time, then delete them.
    - **Kafka retention settings** per topic.
    - **Every copy counts:** backups, exports, dead-letter queues and ML training snapshots must follow the policy too.
    - **Legal hold:** data under investigation must **not** be deleted, even if it's past its retention date, so the platform needs a way to exempt it.
    - **Keep a log** of what was deleted, when, and under which policy.

    ## Privacy by design in pipelines

    - **Don't collect what you don't need.** The safest personal data is the data you never stored.
    - **Tag personal data columns** when data first arrives.
    - **Pseudonymise early:** replace real identifiers with tokens, and keep the mapping in one tightly controlled table.
    - **Mask** personal data in reporting tables, and **aggregate** where individuals aren't needed.
    - **Keep personal data in few tables,** so deleting someone's data touches few places.
    - **Anonymised vs pseudonymised:** anonymised data can never be linked back to a person (and is mostly outside privacy law). Pseudonymised data can be linked back with the mapping, so it's still personal data.

    ## Handling an "erase my data" request

    Find every copy (using lineage and tags) → delete or anonymise it everywhere, including old versions (VACUUM) and backups as policy allows → make sure a pipeline rerun won't bring it back → log that it was done.

    ## Interview answers

    - **"How would you implement 2-year retention on a 10 TB table?"** "Partition by date, run a scheduled job that drops partitions older than 2 years (or deletes and then vacuums in Delta), add storage lifecycle rules for raw files, and log each deletion."
    - **"Pseudonymisation vs anonymisation?"** "Pseudonymised data can be re-linked to a person using a mapping, so it's still personal data. Anonymised data can't be re-linked."
  `),

  dqframe: C(`
    > **In one line:** a data quality **framework** turns scattered, one-off checks into a **system**: rules written as code, run automatically at the right points, results stored and visible, failures sent to owners according to how serious they are, and quality measured over time.

    ## What the framework includes

    1. **A library of standard checks:** not null, unique, allowed values, ranges, valid references, freshness, volume, plus custom SQL rules.
    2. **Rules written as code,** versioned and reviewed alongside the pipeline code.
    3. **Checks at the right points:**
       - when data arrives (is it valid?);
       - after transforming it (do keys and totals still hold?);
       - before publishing it (a final gate);
       - continuously (freshness and volume monitors).
    4. **Actions by severity:** stop the pipeline, set bad rows aside (quarantine), or just warn.
    5. **One results table** storing every check run: dataset, rule, pass or fail, number of failing rows, run ID and time, whatever tool produced it.
    6. **Visibility:** dashboards and quality badges in the catalog.
    7. **Ownership:** failures go to the dataset's owner, with a process to find and fix the root cause.
    8. **KPIs (key measures):** the share of important datasets with checks, the pass rate, incidents per month, time to detect and to fix. These are the JD's "quality assurance metrics and KPIs".

    ## The tools

    | Tool | Style | Best fit |
    |---|---|---|
    | **dbt tests** | Tests declared in YAML and SQL | SQL transformations in dbt |
    | **Great Expectations** | Python "expectations" | General Python pipelines |
    | **Soda** | Checks written in YAML | Monitoring many tables |
    | **Lakeflow / DLT expectations** (Databricks) | Rules inside the pipeline: drop the bad row, or fail | Spark pipelines on Databricks |
    | **Lakehouse Monitoring / Monte Carlo** | Automatic profiling and anomaly detection | Catching unexpected changes |

    **Choose by where the logic lives:** SQL models → dbt tests; Spark pipelines → pipeline expectations. In every case, send results to one shared quality table.

    ## Writing good rules

    - **Start from impact on users:** what breaks if this is wrong?
    - **A few strong rules beat hundreds of noisy ones.** Too many alerts and people ignore them all (alert fatigue).
    - **Test your rules:** make sure each one actually fails on known-bad data.
    - **Combine fixed rules with anomaly checks** (comparisons with normal history), because fixed rules miss problems you didn't think of.
    - **Review thresholds** as the data changes over time.

    ## Interview answers

    - **"How would you build a data quality framework?"** "Standard checks written as code, run at ingestion, after transformation and before publishing, with actions by severity, all results stored in one table, failures routed to owners, and KPIs like pass rate and time to resolve."
    - **"How do you avoid alert fatigue?"** "Fewer, meaningful checks tied to user impact, severity levels, grouped alerts, thresholds based on history, and an owner for every alert."
  `),

  dataproduct: C(`
    > **In one line:** **data as a product** means treating important datasets like real products: built for **users**, with a named **owner**, a clear **contract** (structure and meaning), **quality and freshness guarantees**, **documentation**, controlled **access**, **versioning** and support. A **certified** data product is one the company officially trusts. This idea is central to this JD.

    ## The qualities of a data product

    | Quality | Meaning |
    |---|---|
    | **Discoverable** | Listed in the catalog and easy to search |
    | **Addressable** | Has a stable name, like gold.quality.engine_failure_daily_v1 |
    | **Understandable** | Grain, definitions, examples and lineage are documented |
    | **Trustworthy** | Has quality checks, an SLA and certification |
    | **Easy to use** | Works from SQL, BI tools, notebooks or APIs |
    | **Interoperable** | Uses shared keys and dimensions, so it combines with other products |
    | **Valuable** | Answers real business questions |
    | **Governed** | Has access rules, classification and retention |

    ## What a data product contains

    - **Outputs:** the tables, views, APIs or files users consume. Users depend on these outputs, never on the internals.
    - **Inputs:** the sources it reads from, each with a contract.
    - **Code:** pipelines, transformations, tests and infrastructure.
    - **Metadata:** catalog entry, documentation, owner, SLA, contract version.
    - **Monitoring:** freshness, quality, usage and cost.
    - **Policies:** access, retention and privacy.

    ## Example: "Engine Field Quality" (Quality department)

    - **Purpose:** failure rates by engine model, part, plant and build month, for quality engineers, supplier scorecards and a prediction model.
    - **Outputs:** a monthly failure-rate table, a table with one row per failure event, and a feature table for ML.
    - **Inputs:** claims (CRM), engine builds (manufacturing system), parts master (ERP), telemetry summaries.
    - **Guarantees:** refreshed by 07:00 IST on 99% of days; matches CRM claim counts exactly; no duplicate failure events; documented definitions of "failure".
    - **People:** a product owner, a steward from the quality team, and the data engineering team.
    - **Access:** internal quality and engineering teams; suppliers see only their own parts.
    - **Versioning:** a breaking change becomes "_v2", running alongside v1 for a quarter.

    ## What "certified" means

    The owner is accountable; the documentation is complete; quality checks and the SLA are monitored and passing; lineage is captured; security has been reviewed; and the change policy is agreed. Certified products appear first in the catalog, and uncertified copies are discouraged.

    **Why it matters (the JD's "reusable and discoverable"):** one certified "warranty claims" product used by finance, quality and ML is far better than five team-made copies that all give different numbers.

    ## Data mesh, briefly

    **Data mesh** is the organisational idea behind this: each business domain owns its data products, a central platform team makes them easy to build, and shared rules are enforced automatically. Many companies use the "data product" idea without adopting the full mesh.

    ## Interview answers

    - **"What is a data product? Give an example."** "A dataset managed like a product: an owner, a contract, guaranteed quality and freshness, documentation, governed access and versioning. For example, an engine field-quality product giving failure rates by model and part, refreshed daily by 7 a.m. and reconciled with the CRM."
    - **"How is a data product different from a table?"** "A table is just storage. A data product adds an owner, a contract, guarantees, documentation, discoverability and support."
  `),

  semantic: C(`
    > **In one line:** a **semantic model** (or semantic layer) sits between the tables and the people using them, and defines **business metrics and relationships once**, in business language. For example, "approval rate = approved claims ÷ submitted claims". Every dashboard, analyst and AI assistant then uses the same definition. It's what makes **self-service** reporting safe.

    ## The problem it solves

    Ten Power BI reports each calculate "approval rate" with a slightly different formula or filter. Executives see different numbers in different meetings and stop trusting all of them.

    ## What a semantic model contains

    - **Tables and how they relate:** usually a star schema of facts and dimensions.
    - **Measures (metrics) with exact formulas,** written once.
    - **Hierarchies:** country → region → dealer; year → quarter → month.
    - **Business-friendly names,** descriptions and synonyms.
    - **Row-level security,** for example dealers only see their own data.
    - **Calculation rules** like year-to-date or comparison with the previous period.

    ## Examples by tool

    | Tool | Its semantic layer |
    |---|---|
    | **Power BI** | The **semantic model** (formerly called a "dataset"), with measures written in DAX |
    | dbt | Semantic Layer / MetricFlow |
    | Databricks | **Metric views** in Unity Catalog; Genie spaces for natural-language questions |
    | Looker | LookML |

    ## Self-service done right

    - Certified semantic models built on certified gold tables.
    - Users build their own reports **from the governed measures**, instead of copying data out.
    - Clear split: engineers own the tables, BI or analytics engineers own the semantic model, business users own their reports.

    ## Semantic models and AI

    When someone asks an AI assistant "what was the approval rate in the West last quarter?", it can only answer correctly if the metric, its filters and synonyms like "West" are already defined. The semantic model is the **knowledge** that grounds the answer. That's why the JD mentions "semantic models, knowledge assets".

    ## Common problems

    - **Metrics defined inside individual reports** instead of the shared model.
    - **Confusing relationships** (many-to-many, filters going both ways) that produce wrong totals.
    - **Refresh times that don't match** when the underlying gold table is updated.
    - **Security defined in the model** but bypassed by users who query the tables directly.

    ## Interview answers

    - **"What is a semantic layer and why use one?"** "It defines business metrics and relationships once, so every report and tool calculates them the same way. That makes self-service consistent and trustworthy."
    - **"How does a semantic model help GenAI?"** "AI assistants need precise metric definitions, relationships and synonyms to answer business questions correctly. The semantic model provides that context."
  `),

  aiready: C(`
    > **In one line:** an **AI-ready dataset** is prepared so that machine learning and GenAI can use it **correctly and safely**. For ML that means clean, well-documented data with history, and **no "future" information leaking into training**. For GenAI it means documents split into chunks, labelled, permission-aware and kept up to date.

    ## For machine learning (tables of data)

    - **The right grain and a clear label:** for example, one row per engine per day, with the label "failed within the next 30 days", and a documented definition of what counts as a "failure".
    - **Point-in-time correctness (no leakage):** each training row may only use data that was available **at that moment**.
      - *Why?* If a feature accidentally includes information from the future (like a status updated after the failure), the model looks great in testing and fails in real use. This is called **data leakage**.
    - **Enough history** to capture patterns and seasons.
    - **The same feature logic in training and in live use,** for example through a feature store.
    - **Quality:** missing values handled and documented, consistent units.
    - **Representative data:** know that failures are rare (class imbalance), and check results per segment, not just overall.
    - **Versioned:** you can recreate the exact training data later (for example with Delta time travel).

    ## For GenAI and RAG (documents)

    **RAG (retrieval-augmented generation)** means an AI assistant first searches your documents for relevant pieces, then answers using them. For that, the documents need to be:
    - **cleanly extracted** from PDFs, manuals and service reports, with duplicates removed;
    - **split into chunks** of sensible size at sensible boundaries (by section or heading);
    - **labelled with metadata:** document type, engine model, date, source, and who's allowed to see it;
    - **turned into embeddings** (number vectors that capture meaning) and **refreshed** when documents change;
    - **permission-aware:** users must never retrieve text from documents they're not allowed to read;
    - **scrubbed of personal data,** with export-controlled content restricted;
    - **evaluated** with a set of test questions and expected answers.

    ## Good metadata is now an AI input

    Table and column descriptions, metric definitions and relationships are what make "ask your data" tools (like Databricks Genie or Copilot) give correct answers. Documentation is no longer just for humans.

    ## Interview answers

    - **"What makes data AI-ready?"** "For ML: correct grain and labels, point-in-time correct features with no leakage, history, consistent training and serving logic, and versioning. For GenAI: clean, chunked, labelled documents with permission-aware retrieval, refreshed as documents change."
    - **"What is data leakage?"** "When training data includes information that wouldn't be available at prediction time, so the model looks better in testing than it really is."
  `),

  pii: C(`
    > **In one line:** **personal data** (PII: personally identifiable information), such as customer names, phone numbers, dealer contacts, technician IDs, or vehicle numbers linked to owners, must be **identified, kept to a minimum, protected** (masking, tokens, encryption, access rules) and **deletable** on request. India's **DPDP Act 2023** and the EU's **GDPR** make this a legal requirement.

    ## Step 1: find and minimise it

    - **Tag personal data columns** as data arrives (Unity Catalog tags, Purview classifications).
    - **Don't collect what you don't need.** The cheapest protection is not having the column at all.
    - **Keep personal data in as few tables as possible** (for example one customer table), and use keys to refer to it everywhere else.

    ## Step 2: protect it

    | Technique | What it does | Can it be reversed? | Use |
    |---|---|---|---|
    | **Access control** | Only certain groups can read the table or rows | — | Always, as a baseline |
    | **Dynamic masking** | Shows XXXX-1234 unless the user is authorised; the stored data is unchanged | — | Analysts see only what they need |
    | **Static masking** | Replaces real values in copies | No | Test and development data |
    | **Tokenisation** | Replaces the value with a token; a secure vault can map it back | Yes, for authorised systems | Joining across systems without exposing values |
    | **Hashing with a secret key** | A fixed, scrambled stand-in | No | Analytics without real identities |
    | **Encryption** | Data unreadable without the key | With the key | Everywhere, at rest and in transit |

    **Interview trap:** a plain SHA-256 hash of a phone number is **not** anonymous. There are only about 10 billion possible phone numbers, so an attacker can hash them all and match them. Use a secret key with the hash, and remember that **pseudonymised data is still personal data** under the law.

    ## Step 3: be able to delete it ("right to erasure")

    In a lakehouse this needs care, because Delta keeps old versions of tables for time travel:
    1. **Find every place** the person's data lives (using lineage and tags).
    2. **DELETE** their rows in each table.
    3. **Run VACUUM** to remove the old files that still contain their data. Until then, it can still be read via time travel.
    4. **Handle the other copies:** extracts, ML training sets, Kafka topics and backups.
    5. **Log** that the request was completed.

    **A strong extra pattern, crypto-shredding:** encrypt each person's data with their own key. Deleting the key makes every copy unreadable, including backups and old versions.

    **When rules conflict** (claims must be kept 10 years for legal reasons, but a customer asks to be erased), legal policy decides, for example: keep the claim facts and erase the personal identifiers.

    ## Interview answers

    - **"A customer asks to be deleted, and your Delta tables keep 30 days of history. What do you do?"** "Find all their data through lineage and tags, delete it in each table, run VACUUM so old versions are physically removed, handle extracts, ML sets and backups, and log the completion."
    - **"Is a SHA-256 hash of a phone number anonymous?"** "No. Phone numbers can be brute-forced by hashing every possibility. It's pseudonymous at best, so it's still personal data."
    - **"How do analysts work with personal data safely?"** "Column masks so they only see masked values unless approved, pseudonymised keys for joins, aggregated data where possible, and access only through groups."
  `),

  mesh: C(`
    > **In one line:** **data mesh** is a way of organising data work in a large company: **each business domain owns its data as products**, a **self-serve platform** makes building them easy, and **shared rules are enforced automatically**. It solves the bottleneck of one central data team serving the whole company. It's an organisational approach, not a technology, and it isn't right for every company.

    ## The four principles

    1. **Domain ownership:** the warranty team owns warranty data products; manufacturing owns production data. The people who understand the data are responsible for it.
    2. **Data as a product:** every important dataset has an owner, users, documentation, guarantees, versioning and support (this JD's "Data-as-a-Product").
    3. **Self-serve platform:** a central platform team provides storage, compute, the catalog, pipeline templates and monitoring, so each domain doesn't rebuild them.
    4. **Federated governance enforced automatically:** shared standards (naming, personal data rules, common keys like engine serial number, quality measures) are agreed together and **enforced by the platform**, not by review meetings.

    ## Central team vs data mesh

    | | One central data team | Data mesh |
    |---|---|---|
    | Speed with many departments | Bottleneck: long backlog | Domains work in parallel |
    | Consistency | High | Needs strong shared standards |
    | Skills needed | Concentrated in one team | Every domain needs data skills |
    | Main risk | Slow, loses business context | Duplication and inconsistent definitions |

    Most large companies end up in between: a central platform team, data product teams aligned to domains, and a central governance function, often on one lakehouse (for example one Unity Catalog with a catalog per domain).

    ## What a DE 1 does in this world

    You'd build and maintain data products for one domain: well-modelled, documented, tested tables with contracts and SLAs, published in the catalog, using the platform's templates. Understanding who uses them (analysts, ML, GenAI) is part of the job.

    ## Interview answers

    - **"What is data mesh?"** "An organisational approach where business domains own their data as products, a central platform makes that self-service, and shared governance rules are enforced automatically."
    - **"How do you stop ten departments defining 'active engine' ten different ways?"** "A shared semantic layer or metric definitions, agreed governance standards, and certified data products everyone reuses."
  `),
};
