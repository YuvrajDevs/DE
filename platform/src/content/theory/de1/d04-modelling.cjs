const { T } = require('../_t.cjs');
const C = md => ({ ...T(md), level: 'core' });

module.exports = {
  whatmodel: C(`
    > **In one line:** data modelling means deciding **what things exist** (dealers, engines, claims), **what we record about them**, **how they connect**, and **how that becomes tables**. A good model makes data correct, easy to query, and able to handle change.

    ## Why it matters

    Without a model, every pipeline invents its own tables, like claims_final or claims_v2_clean, each with a slightly different meaning. Joins multiply rows, totals disagree between reports, and nobody knows which table to trust. A data model is the shared design, like an architect's drawing for a building.

    ## What a model describes

    - **Entities:** the things the business cares about, such as Dealer, Engine, Claim and Part.
    - **Attributes:** what we record about each, such as a dealer's name and region.
    - **Relationships:** how they connect, for example "a dealer submits many claims" (one-to-many) and "a claim can involve many parts, and a part appears in many claims" (many-to-many).
    - **Keys:** how each record is identified.
    - **Rules:** for example "amount can't be negative" and "every claim must have a dealer".
    - **Grain:** what exactly **one row** of each table represents. This is the most important decision (see the Grain topic).
    - **History:** which changes must be remembered, for example a dealer moving region (see Slowly changing dimensions).

    ## The main modelling styles

    | Style | Shape | Best for |
    |---|---|---|
    | **Normalised (3NF)** | Many narrow tables, each fact stored once | App databases (see Normalisation) |
    | **Dimensional (star schema)** | Fact tables of events plus dimension tables of descriptions | Reporting and analytics; this is the main one for a data engineer |
    | Data Vault | Hubs (business keys), links (relationships) and satellites (changing details) | Large enterprises integrating many changing sources with full audit history |
    | One big table | Everything pre-joined into one wide table | A single dashboard or an ML dataset |

    **Two classic schools (good to name in interviews):**
    - **Inmon:** build one central, normalised enterprise warehouse first, then derive reporting marts from it. Consistent, but slow to deliver.
    - **Kimball:** build dimensional marts (star schemas) per business process, connected by shared dimensions. Fast to deliver.

    Modern lakehouses combine them: a **silver** layer of cleaned, integrated tables, and a **gold** layer of star schemas for reporting.

    ## How a data engineer approaches modelling

    1. Start from the **business process and the questions** people need answered.
    2. Turn events (a claim was submitted) into **facts**, and things (dealer, engine) into **dimensions**.
    3. **Declare the grain** before choosing columns.
    4. Decide the keys.
    5. Decide which history to keep.
    6. Decide the physical design (types, partitioning, file format).
    7. Document it and add tests.

    **Model for the questions, not for the source.** Copying source tables as-is (for example one table per Salesforce object) pushes the joins into every report. Modelling for the questions puts the joins in one tested place.

    ## Common mistakes

    - **Copying a 300-column source table straight into the reporting layer.**
    - **Not declaring the grain**, the number one cause of double-counting.
    - **One table per report**, so the same metric is calculated differently in each.
    - **Overwriting history** that the business later needs.
    - **Over-engineering**, for example a full Data Vault for 3 sources and 2 dashboards.

    ## Interview answers

    - **"How would you model warranty claims?"** "Start with the process (claims), declare the grain (one row per claim), make a claims fact with measures like amount, and dimensions for dealer, engine, date and status, using surrogate keys and history on attributes like dealer region. Then add tests for uniqueness and relationships."
    - **"Storage is cheap. Why model at all?"** "For correctness and consistency: one agreed definition of each metric, no double-counting, history where needed, and tables that are easy and fast to query."
    - **"Inmon vs Kimball?"** "Inmon builds a normalised enterprise warehouse first; Kimball builds dimensional marts per process with shared dimensions. Lakehouses use both ideas: integrated silver, dimensional gold."
  `),

  cll: C(`
    > **In one line:** a data model is designed at three levels. **Conceptual:** what the business cares about, in business words. **Logical:** the exact data, keys and relationships, without choosing a technology. **Physical:** how it's actually built on a platform, with tables, types and storage choices. The job description asks you to build physical models and contribute to all three.

    ## The three levels

    **Conceptual model: "what matters?"**
    - **Audience:** business people and product owners.
    - **Contains:** the main entities and how they relate, in plain business language. No columns or technology.
    - **Example:** "A Dealer submits a Claim for an Engine. A Claim covers Parts. A Supplier supplies Parts. A Claim may produce a Credit Note."
    - **Why it matters:** it gets everyone to agree on scope and meaning cheaply. For example: "is a claim per engine, or per repair visit?"

    **Logical model: "exactly what data?"**
    - **Audience:** engineers, architects and analysts.
    - **Contains:** every attribute, the primary and foreign keys, cardinality (one-to-many and so on), which fields are optional, and business rules. Still no specific technology.
    - **Example:** Claim(claim_id PK, dealer_id FK, engine_id FK, submitted_at, claim_amount, status). The many-to-many between claims and parts is resolved with ClaimPart(claim_id, part_id, qty).

    **Physical model: "how is it built?"**
    - **Audience:** engineers and the platform team.
    - **Contains:** real table and column names, exact data types, NOT NULL rules, partitioning, clustering, file format, storage location, retention and access rules.
    - **Example:** a Delta table silver.claims on Azure storage, with claim_amount DECIMAL(12,2) NOT NULL, partitioned by submitted month, clustered by dealer_id, kept for 7 years, with personal data masked.

    | | Conceptual | Logical | Physical |
    |---|---|---|---|
    | For | Business | Engineers, analysts | Engineers, platform team |
    | Has columns? | No | Yes, all of them | Yes, with exact types |
    | Technology-specific? | No | No | Yes |
    | Main purpose | Agree on meaning | Be precise | Performance, cost, operations |

    ## Physical design choices in a lakehouse

    When you build the physical model on Databricks, you decide:
    - the **table format** (Delta);
    - **partitioning** (usually by date, rarely anything else);
    - **clustering** on the columns people filter and join on;
    - **types:** DECIMAL for money, and timestamps with a clear time zone;
    - **constraints:** NOT NULL and CHECK rules;
    - **retention:** how long data and old versions are kept.

    **Logical doesn't always equal physical.** For example, a many-to-many relationship might become a separate bridge table, or, if the list is small and always read with its parent, a list column inside the parent table.

    ## Traceability

    Every physical column should trace back to a logical attribute and a business requirement, for example through column descriptions in the catalog. *Why?* When a requirement changes, you can find every table and column affected. The job description calls this **traceability**.

    ## Common mistakes

    - **Skipping the conceptual model,** so the wrong grain is built (the team built "per claim", but the business meant "per repair visit").
    - **Skipping the logical model,** so important decisions are made by accident and are painful to change later.
    - **Diagrams drifting** away from the real tables. Generate documentation from code or the catalog.
    - **Making a NOT NULL column nullable "so the load passes",** which hides a data problem.

    ## Interview answers

    - **"Explain conceptual, logical and physical models."** "Conceptual is the business view: entities and relationships, no columns. Logical adds every attribute, key and cardinality, independent of technology. Physical is the actual implementation: table names, types, partitioning, clustering, file format and security on a specific platform."
    - **"What decisions belong only to the physical model?"** "Data types, partitioning, clustering or indexes, file and table format, denormalisation, retention and access control."
  `),

  erd: C(`
    > **In one line:** an **ERD** (entity relationship diagram) draws entities as boxes and relationships as lines. The symbols at the ends of each line show **how many** (one or many) and **whether it's required** (must or may). It lets a team see and agree on a model at a glance.

    ## Reading crow's foot notation

    The most common ERD style is "crow's foot":
    - A single line **|** means **one**.
    - A three-pronged fork (the crow's foot) means **many**.
    - A circle **o** means **zero, or optional**.
    - Two lines **||** mean **exactly one, mandatory**.

    You read each end from the other entity's point of view: "a Dealer submits **zero or many** Claims" and "a Claim belongs to **exactly one** Dealer".

    ## The relationship types and how they become tables

    | Relationship | Example | How it's built |
    |---|---|---|
    | One-to-one | Engine ↔ warranty certificate | A foreign key with a unique rule, or the same table |
    | **One-to-many** | Dealer → Claims | A foreign key on the "many" side (dealer_id on the claim) |
    | **Many-to-many** | Claims ↔ Parts | A **bridge table**: claim_parts(claim_id, part_id, qty) |
    | Recursive | Employee → their manager | A foreign key pointing to the same table |
    | Optional | A claim *may* have a credit note | A nullable foreign key, or a separate child table |

    **Why does many-to-many need a bridge table?** A claim can have several parts and a part appears in many claims. You can't store "several parts" in one column (that breaks first normal form), so a separate table stores one row per (claim, part) pair.

    ## Why a data engineer reads ERDs

    - **Join paths:** the diagram shows how to get from one table to another.
    - **Grain:** a table's primary key tells you what one row is.
    - **Fan-out warning:** joining along a one-to-many line multiplies rows. If you then sum a value from the "one" side, it's double-counted.
    - **Choosing the join type:** if the diagram says a claim **may** have a credit note, use a LEFT JOIN, or claims without credit notes disappear.
    - **Tests:** every foreign key line becomes a test that "every claim's dealer_id exists in dealers".

    ## Don't trust the diagram blindly

    - A relationship drawn as one-to-many might really be many-to-many in the data. For example, an engine sold to a second customer now has two owners. That silently causes fan-out. **Check the real data**: count how many matches each key actually has.
    - Source systems like ERPs and CRMs often **don't enforce foreign keys**, so orphan records exist. Count them.
    - Hand-drawn diagrams go out of date. Prefer diagrams generated from the catalog or dbt.

    ## Interview answers

    - **"Draw an ERD for claims, dealers, engines and parts."** "Dealer one-to-many Claims, Engine one-to-many Claims, and Claims many-to-many Parts through a claim_parts bridge table with a quantity. Primary keys on each table, and foreign keys on claims and on the bridge."
    - **"How do you verify a relationship really is one-to-many?"** "Group by the foreign key and check whether any key on the 'one' side appears more than once, and count orphan rows."
  `),

  facts: C(`
    > **In one line:** a **fact table** records **business events or measurements**, such as claims submitted, sensor readings or invoice lines. Each row holds **numbers you can add up** plus **keys pointing to dimension tables**. Fact tables are long and narrow, and they hold most of a warehouse's rows.

    ## What's in a fact table

    | Column type | Example | Purpose |
    |---|---|---|
    | Keys to dimensions | dealer_key, engine_key, date_key | Link to the descriptive tables |
    | **Measures** | claim_amount, quantity, days_to_decision | The numbers you sum and average |
    | IDs with no details | claim_id, invoice_number | Identify the event (called a "degenerate dimension") |
    | Audit columns | load_time, source_system | Track where the row came from |

    Descriptive text, like dealer names, goes in the **dimension** tables, not in the fact.

    ## The three types of fact table

    **1. Transaction fact: one row per event.**
    - Example: one row per claim, or per sensor reading.
    - Rows are only added, never changed.
    - Answers: totals and trends ("claims per month").

    **2. Periodic snapshot: one row per thing per time period.**
    - Example: stock level of each part in each warehouse at the end of each day.
    - A new set of rows is added every period, even if nothing changed.
    - Answers: levels and balances over time.

    **3. Accumulating snapshot: one row per process, updated as it moves forward.**
    - Example: one row per warranty claim, with a date column for each stage: request received, inspected, claimed, credit note issued.
    - The row is **updated** as each stage happens.
    - Answers: "how long does each stage take?" and "where do claims get stuck?"

    There's also the **factless fact**, which records that something happened with no number attached (an engine was inspected, a dealer attended training). You count its rows.

    ## Which measures can be added up

    - **Additive:** sum in every direction (claim_amount, quantity).
    - **Semi-additive:** sum across things but **not across time**. Stock on Monday plus stock on Tuesday is meaningless, so use the end-of-period value or an average.
    - **Non-additive:** ratios and percentages. **Store the parts** (number approved, number of claims) and calculate the ratio when reporting. *Why?* Averaging daily approval rates gives the wrong answer when days have different volumes.

    ## How to design one

    1. Pick the business process (warranty claims).
    2. **Declare the grain** (one row per claim) and the type (transaction).
    3. Add keys to dimensions that make sense at that grain (dealer, engine, date).
    4. Add measures that are true at that grain (claim amount).
    5. Decide how to handle late and corrected data.
    6. Physical design: partition by date and cluster by the main filter column.

    ## Common problems

    - **Late facts:** a March claim arrives in June. Put it in its correct date partition, re-run the affected periods, and link it to the dealer's details **as they were in March**.
    - **Corrections:** either update the row (simple, but you lose what was reported before), or add an **adjustment row** with a negative amount. Finance teams prefer adjustment rows because they keep an audit trail.
    - **Duplicates** from re-sent data: deduplicate on the business key.
    - **Unknown dealer:** link the row to an "Unknown" dimension row instead of dropping it.
    - **Mixing grains** in one table (daily rows plus monthly totals) breaks every sum.

    ## Interview answers

    - **"What are the types of fact tables?"** "Transaction facts, one row per event; periodic snapshots, one row per entity per period, like daily stock; and accumulating snapshots, one row per process updated at each milestone, like a claim moving through stages."
    - **"How would you store claim approval rate?"** "Store the counts, approved and total, as additive measures, and compute the rate at report time."
    - **"How do you handle corrections?"** "Either update in place or, for auditability, add adjustment rows that reverse and correct the original amount."
  `),

  dims: C(`
    > **In one line:** a **dimension table** describes the **who, what, where and when** of the facts, such as dealers, engines, parts, dates and statuses. Dimensions are short, wide and descriptive, and you use them to **filter, group and label** your numbers.

    ## What's in a dimension table

    Example: dim_dealer

    | dealer_key | dealer_code | name | city | region | country | valid_from | valid_to | is_current |
    |---|---|---|---|---|---|---|---|---|
    | 1 | D-014 | Apex Motors | Pune | West | India | 2024-01-01 | 9999-12-31 | true |

    - **Surrogate key** (dealer_key): the table's own ID, used by fact tables.
    - **Natural key** (dealer_code): the business's ID.
    - **Descriptive attributes:** name, city, region.
    - **Hierarchies flattened into one row:** city → region → country, all on the same row, so you can group at any level without extra joins.
    - **History columns:** valid_from, valid_to and is_current (see Slowly changing dimensions).
    - **Special rows**, such as key -1 = "Unknown", so facts with a missing dealer still appear in reports, labelled "Unknown", instead of disappearing.

    ## Kinds of dimensions worth knowing

    - **Conformed dimension:** one dimension shared by several fact tables, with the same meaning everywhere. For example, one dim_dealer used by claims, sales and service.
      - *Why it matters:* if the claims team and the sales team each build their own dealer table with different region rules, you can't compare "claims per sale by region".
    - **Date dimension:** a pre-built calendar table with one row per day, holding fiscal year, quarter, holiday flags and weekday names.
      - *Why have one when databases have date functions?* Because fiscal calendars, working days and holidays are business rules, and a shared table keeps labels like "FY26 Q3" consistent everywhere. It's tiny: 20 years is about 7,300 rows.
    - **Role-playing dimension:** one dimension used in several roles. dim_date might serve as "submitted date", "approved date" and "paid date" on the same claim.
    - **Junk dimension:** a small table combining several yes/no flags (is_goodwill, is_recall), so the fact table doesn't need many separate flag columns.
    - **Bridge table:** connects a fact to many dimension rows, for example a claim with several failure codes.

    ## Common problems

    - **Two "current" rows for the same dealer.** Every join to the dimension then doubles the facts. Add a test: exactly one current row per natural key.
    - **Values that change all the time** (like an engine's running hours) aren't really attributes. Store them as facts or snapshots instead.
    - **A blank group in reports** because of NULL attributes. Fill them with an explicit "Unknown".
    - **A fact arrives for a dealer that isn't loaded yet** (a late-arriving dimension). Insert a placeholder dealer row with just the code (called an **inferred member**), and fill in its details when the real data arrives. Never drop the fact.

    ## Interview answers

    - **"What is a conformed dimension and why does it matter?"** "A dimension shared across several fact tables with the same keys and meaning, like one dealer dimension for claims and sales. It lets you compare and combine metrics across business areas consistently."
    - **"What's a role-playing dimension?"** "One dimension used in several roles, like a date dimension used as order date, ship date and delivery date."
    - **"A fact references a dealer you don't have yet. What do you do?"** "Insert an inferred member with the dealer code and placeholder attributes, link the fact to it, and update it when the dealer data arrives."
  `),

  star: C(`
    > **In one line:** a **star schema** puts one fact table in the middle, joined directly to **flat** dimension tables around it, like the points of a star. A **snowflake schema** splits each dimension into further sub-tables (dealer → city → region → country). Star is the standard for analytics, because it needs fewer joins.

    ## Star schema

    «««text
                dim_date
                    |
    dim_dealer — fact_claim — dim_engine
                    |
                dim_status
    »»»
    Each dimension is **one flat table**. dim_dealer holds city, region and country on the same row, so reaching any of them is one join.

    ## Snowflake schema

    The dealer dimension is split up: dim_dealer → dim_city → dim_region → dim_country. Getting a dealer's country now takes 3 joins.

    ## Star vs snowflake

    | | Star | Snowflake |
    |---|---|---|
    | Dimensions | Flat, with some repeated values | Split into sub-tables, nothing repeated |
    | Joins | One per dimension | Several per dimension |
    | Queries | Simple; BI tools handle them well | More complex |
    | Speed | Usually faster | Usually slower |

    **Why not snowflake to save space?** The repeated values in a flat dimension ("West" on many dealer rows) take almost no space in columnar storage, because they compress very well. So snowflaking saves little and costs extra joins. Use it only when a sub-dimension is large and shared, or a tool requires it.

    ## A typical star query

    «««sql
    SELECT d.region, dt.fiscal_month, SUM(f.claim_amount) AS total
    FROM fact_claim f
    JOIN dim_dealer d ON d.dealer_key = f.dealer_key
    JOIN dim_date  dt ON dt.date_key  = f.submitted_date_key
    WHERE dt.fiscal_year = 2026
    GROUP BY d.region, dt.fiscal_month;
    »»»

    ## Why star schemas are fast (one level deeper)

    Dimensions are small, so engines like Spark **broadcast** them: they copy the small table to every machine instead of moving the big fact table around. The engine can also use the dimension filter (fiscal_year = 2026) to **skip parts of the fact table** that can't match. This is called dynamic partition pruning.

    ## Related shapes

    - **Galaxy (fact constellation):** several fact tables (claims, sales) sharing the same conformed dimensions.
      - **Important rule:** never join two fact tables row to row, which multiplies rows. Aggregate each fact to the same level first (say, per dealer per month), then combine.
    - **One big table:** everything pre-joined into a single wide table. Great for one dashboard or an ML dataset, but harder to maintain when dimensions change.

    ## Common mistakes

    - **A dimension with duplicate keys** multiplies fact rows when joined. Test that keys are unique.
    - **Joining a history (SCD2) dimension on the natural key** returns several versions per fact. Join on the surrogate key, or on the natural key plus a date range.

    ## Interview answers

    - **"Star vs snowflake?"** "A star has flat dimensions joined directly to the fact, one join each. A snowflake normalises dimensions into sub-tables. Star is simpler and usually faster, and the extra storage is small in columnar formats, so it's the default."
    - **"Why is a star schema fast?"** "Few joins, small dimensions that can be broadcast, and dimension filters that let the engine skip parts of the fact table."
    - **"How do you combine two fact tables?"** "Aggregate each to a common grain, like dealer per month, using the shared dimensions, then join the aggregates. Never join the facts row to row."
  `),

  scd: C(`
    > **In one line:** **slowly changing dimensions (SCD)** are rules for what to do when a description changes, for example a dealer moving from the West region to North. **Type 1** overwrites the old value. **Type 2** keeps the old value and adds a new dated version, so history is preserved. **Type 3** keeps a "previous value" column. The choice affects every historical report.

    ## The problem

    Dealer 14 was in the **West** region until 30 June 2026 and in the **North** from 1 July. A report on January claims by region asks: should dealer 14's January claims count under **West** (where it was then) or **North** (where it is now)? Both questions are valid, but without a rule, the answer depends on when the pipeline happened to run.

    ## The main types

    **Type 1: overwrite.**
    - The region is simply updated to North. No history is kept.
    - All past claims now show North.
    - **Use for:** corrections such as typos, or phone numbers, where history doesn't matter.

    **Type 2: add a new version (the important one).**
    - The old row is closed with an end date, and a new row is added for the new value.

    | dealer_key | dealer_code | region | valid_from | valid_to | is_current |
    |---|---|---|---|---|---|
    | 1 | D-014 | West | 2024-01-01 | 2026-07-01 | false |
    | 2 | D-014 | North | 2026-07-01 | 9999-12-31 | true |

    - January claims point to **dealer_key 1**, so they stay under West. New claims point to **dealer_key 2**, under North. History is preserved.
    - **Use for:** anything reports need "as it was at the time", such as region, segment or category.
    - *Why surrogate keys are needed:* D-014 now appears on two rows, so each version needs its own unique key.

    **Type 3: add a "previous" column.**
    - Columns current_region = North and previous_region = West. Only one step of history is kept.
    - **Use for:** short periods like a re-organisation, when people want to compare old and new.

    You can also mention **Type 0** (never change, e.g. original registration date) and **Type 6** (a mix of 1, 2 and 3 that makes both "as it was" and "as it is now" easy).

    ## How a Type 2 load works

    1. Get the latest data from the source.
    2. Compare each dealer's tracked columns with its **current** row. A common trick is to compare a **hash** (a fingerprint) of those columns, so a change in any of them is detected in one comparison.
    3. **New dealer:** insert a new current row.
    4. **Changed dealer:** close the current row (set valid_to and is_current = false) and insert a new current row.
    5. **Unchanged:** do nothing.
    6. **Deleted at the source:** close the row or mark it deleted. Never delete history.

    In Delta Lake this is usually done with one MERGE statement.

    ## How facts find the right version

    When a claim is loaded, look up the dealer version that was valid **on the claim date**:
    «««sql
    claim_date >= valid_from AND claim_date < valid_to
    »»»
    Store that version's surrogate key on the claim. Then:
    - **"As it was" reports** join on the surrogate key.
    - **"As it is now" reports** join to the current row via the natural key.

    ## Things that go wrong

    - **Overlapping or gappy date ranges** make facts match two versions, or none. Use "from inclusive, to exclusive" consistently, and test: one current row per dealer, no overlaps, no gaps.
    - **Several changes in one batch** must be applied in order, or the MERGE fails with duplicate matches.
    - **A change arrives late** (a March change after a June change): simply "closing the current row" corrupts history. Rebuild that dealer's version chain from all its changes.
    - **Fake changes** from extra spaces or different capitalisation create junk versions. Clean the values before comparing.
    - **ML training data** must use the version valid at the time, or the model learns from future information.

    ## Interview answers

    - **"Explain SCD types 1, 2 and 3."** "Type 1 overwrites, so there's no history. Type 2 closes the old row and inserts a new version with valid-from and valid-to dates, keeping full history. Type 3 keeps the current value and one previous value in separate columns."
    - **"How do facts link to the right version?"** "At load time, look up the version whose date range contains the event date, and store its surrogate key on the fact."
    - **"What tests would you put on an SCD2 dimension?"** "Exactly one current row per natural key, no overlapping or missing date ranges, and valid_from before valid_to."
  `),

  oltpmodel: C(`
    > **In one line:** **OLTP models** (for apps) are normalised, so that many small updates stay consistent. **Analytical models** are dimensional (star schemas), so that big read queries are fast and simple. Turning the first into the second is core data engineering work.

    ## OLTP vs analytical models

    | | OLTP (app database) | Analytical (warehouse / gold layer) |
    |---|---|---|
    | Shape | Many normalised tables | Star: facts + dimensions |
    | Repeated data | Avoided | Accepted in dimensions |
    | History | Usually only the current state | Kept (snapshots, SCD Type 2) |
    | Keys | The app's own IDs | Surrogate keys in dimensions |
    | Joins per question | Many | Few |
    | Written by | The app, one row at a time | Pipelines, in batches |
    | Names and codes | Cryptic (SRV_REQ_STAT_CD = 'A') | Readable (service_request_status = 'Approved') |

    OLTP stands for **online transaction processing**: many small, fast changes, like saving a claim. The analytical side is sometimes called **OLAP** (online analytical processing): big reads over many rows.

    ## Converting an app model into a star (claims example)

    The app database has tables: claim, claim_line, dealer, dealer_address, region, engine, engine_model, status_code.

    1. **Choose the process and grain:** one row per claim.
    2. **Flatten the dimensions:** dim_dealer combines dealer, address and region into one wide row, with a surrogate key and Type 2 history on region. dim_engine combines engine, model and plant.
    3. **Decode codes into labels:** 'A' becomes 'Approved'.
    4. **Build the fact:** one row per claim, with keys to date, dealer, engine and status, and measures like claim_amount, approved_amount and days_to_decision.
    5. **Look up dimension keys as of the claim date.**
    6. **Use an "Unknown" row** for missing references.
    7. **Add audit columns** (load time, source).

    **Why not let analysts query the app database directly?**
    - Every question needs 6 to 10 joins, and each analyst writes them slightly differently.
    - There's no history: the app overwrites old values.
    - Codes are unreadable.
    - Heavy queries slow down the live app.

    ## Things to watch for

    - **Status history:** the app usually stores only the **current** status. To analyse how long claims spend in each status, you need the history, from CDC, audit tables, or comparing daily snapshots. If you don't capture it, it's lost forever.
    - **Deletes:** if the app physically deletes rows, an incremental load never sees the deletion. Decide whether deleted records disappear, get flagged, or are kept for audit.
    - **The same thing in two systems:** a dealer exists in both the CRM and the ERP under different IDs. You need a **mapping table** (crosswalk) to match them.
    - **Salesforce specifics** (relevant to your work): pull incrementally using the SystemModstamp field, use queryAll to also get deleted records, and expect picklist values to change over time.

    ## Interview answers

    - **"How do you turn a normalised app schema into a star schema?"** "Pick the process and grain, flatten related tables into wide dimensions with surrogate keys and history where needed, decode codes into labels, build a fact with keys and measures at that grain, look up dimension versions as of the event date, and handle unknown references."
    - **"Why keep history the source doesn't keep?"** "For as-it-was reporting, audits, trend analysis and ML training data. The app only knows the present."
  `),

  grain: C(`
    > **In one line:** **grain** answers "what does **one row** of this table represent?", for example one claim, one claim line, or one engine per minute. Declare it first and never mix grains in one table. That alone prevents most analytics mistakes.

    ## Why grain is the most important decision

    Every number in a report is a sum, count or average over rows. If you misunderstand what a row is, every number is wrong, **and nothing raises an error**. That's why Kimball's design steps put "declare the grain" second, right after choosing the business process.

    ## Examples

    | Table | Grain (one row = …) |
    |---|---|
    | fact_claim | one claim |
    | fact_claim_line | one part on one claim |
    | fact_sensor_minute | one engine for one minute |
    | fact_inventory_snapshot | one part in one warehouse on one day |
    | fact_claim_status_change | one status change of a claim |
    | dim_dealer (with history) | one version of one dealer |

    ## Detailed vs summarised grain

    - **Detailed (atomic) grain**, like each claim line or each sensor reading, keeps every option open: you can always add up to a coarser level, but you can never split a summary back into its details.
    - **Summarised grain**, like claims per dealer per day, is smaller and faster but can't answer detailed questions.

    **Common practice:** store the detailed grain in silver and core gold, and build summary tables on top for heavy dashboards.

    **Telemetry example:** raw readings (billions per day) for investigations, per-engine-per-minute for dashboards, and per-engine-per-cycle for degradation models. Each has its own users and retention.

    ## How grain mistakes happen

    1. **Mixed grains in one table.** Claim headers and claim lines in the same table, or daily rows plus monthly adjustment rows. Sums double-count. **Fix:** separate tables.
    2. **Joining across grains.** Joining claims to claim lines and then summing claim_amount counts each claim once per line.
    3. **The grain changes silently upstream.** The source starts sending one row per claim **version** instead of per claim. Treat a grain change as a **breaking change**: version the table.
    4. **A measure that isn't true at the grain.** Putting the claim total on every line row means summing lines multiplies it. Keep it on the claim, or split (allocate) it across lines.
    5. **Summing snapshots over time.** 30 days of daily stock rows summed gives 30 times the stock. Use the last value or an average instead.

    ## Protecting the grain

    - **Write it down** in the table description: "one row per claim per snapshot date".
    - **Test it as uniqueness:** a test that claim_id is unique (or claim_id plus snapshot_date) fails the build if the grain breaks.
    - **Name tables by grain:** fact_claim_line, not claims_data.
    - **Before every join, ask:** "does the other table have at most one row per row of mine?" If not, aggregate it first.

    ## Interview answers

    - **"What is grain?"** "What one row of a table represents. For example, fact_claim has one row per claim. If you join it to claim lines and sum the claim amount, you double-count, because you've changed the grain."
    - **"A dashboard total doubled after a change. What do you check?"** "Whether a join to a finer-grained table fanned out the rows, or whether the source grain changed. I'd compare row counts and check key uniqueness."
    - **"Why not average daily approval rates to get a monthly rate?"** "Rates aren't additive. Days with few claims would count as much as busy days. Divide the total approved by the total claims instead."
  `),

  surrogate: C(`
    > **In one line:** a **natural key** comes from the business or the source system (a dealer code, an engine serial number). A **surrogate key** is a meaningless ID created by the warehouse. Dimensions use surrogate keys as their primary key, so that history, multiple sources and changes in source IDs don't break the fact tables.

    ## Why surrogate keys are needed

    1. **History (SCD Type 2).** Dealer D-014 may have three versions over the years, each needing its own unique key.
    2. **Several source systems.** The CRM calls a dealer "D-014" and the ERP calls the same dealer "14". One surrogate key represents that dealer.
    3. **Source IDs are unreliable.** IDs get re-coded, reused, or reformatted (for example claim numbers restarting each year).
    4. **Special rows** like "-1 = Unknown" have no natural key.
    5. **Joins on small numbers are faster** than joins on long text.

    ## Ways to generate them

    | Method | Good | Bad |
    |---|---|---|
    | **Auto-increment / identity** (1, 2, 3 …) | Small, simple numbers | Different every time you rebuild the table or move between environments; needs coordination when many processes write at once |
    | **Hash key** (a fingerprint of the source system + natural key) | **Always the same** for the same input, in every environment and rebuild; no lookup needed | Longer values; inputs must be cleaned consistently |
    | Random UUID | No coordination needed | Large, random, compresses poorly |
    | ROW_NUMBER() at load time | Simple | **Changes when the data is reloaded**, breaking every fact that points to it |

    **Lakehouses often prefer hash keys.** *Why?* Pipelines are rebuilt and backfilled often, and a hash of the same input always gives the same key, so facts never point to the wrong row. For example:
    «««sql
    sha2(concat_ws('|', source_system, dealer_code), 256)
    »»»
    The alternative is to keep a **key-mapping table** (natural key → surrogate key), look up existing keys first, and only generate keys for new dealers.

    ## Natural keys still matter

    Keep the natural key as a normal column. Users recognise "D-014", fact loads use it to look up the surrogate, and reconciliation with the source uses it. Also **include the source system**, because the same number in two different ERPs might be two different customers.

    ## How a fact gets its surrogate key

    When loading a claim: find the dealer row whose natural key matches **and** whose valid date range contains the claim date, then take that row's surrogate key. If none is found, use a placeholder (inferred member) or -1 Unknown, and alert.

    ## Common mistakes

    - **Rebuilding a dimension with auto-increment keys.** The keys change, and every fact now points to the wrong dealer. Never regenerate keys that facts reference, or use hash keys.
    - **Inconsistent hash inputs:** "D-014" and "d-014 " give different hashes. Clean values first (trim, consistent case, fixed column order, a fixed replacement for NULL).
    - **Joining values without a separator:** "1" + "23" and "12" + "3" both give "123". Always put a separator between values ("1|23").

    ## Interview answers

    - **"Why use surrogate keys?"** "They stay stable when source IDs change, let one entity come from several systems, support history with one key per version, allow special Unknown rows, and make joins fast."
    - **"Identity column or hash key?"** "Identity gives small numbers but changes on rebuild. A hash of the natural key is deterministic across rebuilds and environments, which is safer in a lakehouse, at the cost of a longer key."
    - **"How does a fact get the right surrogate key?"** "By looking up the dimension row with the same natural key whose valid date range contains the event date."
  `),
};
