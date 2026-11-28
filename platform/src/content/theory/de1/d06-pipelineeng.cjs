const { T } = require('../_t.cjs');
const C = md => ({ ...T(md), level: 'core' });

module.exports = {
  fullincr: C(`
    > **In one line:** a **full load** reads and replaces **all** the data every run. An **incremental load** processes **only what is new or changed** since the last run. Full loads are simple and fix themselves; incremental loads are faster and cheaper on big tables, but you must track carefully what has changed.

    ## Full load

    - **How:** read the whole source table and replace the target (empty and reload it, or write a new copy and swap it in).
    - **Good:**
      - very simple;
      - it automatically picks up updates **and deletions**;
      - it **fixes itself**, because yesterday's bug disappears on the next run;
      - there's nothing to remember between runs.
    - **Bad:** time and cost grow with the **total** size of the table, it puts heavy load on the source, and it doesn't keep history unless you save snapshots.
    - **Use for:** small tables (dealer lists, reference data, a few million rows), sources with no way to tell what changed, and periodic "check everything" runs.

    ## Incremental load

    - **How:** remember a **position** from the last run (the latest updated_at timestamp, the highest ID, a CDC log position, or a list of processed files). Read only what comes after it, then merge it into the target.
    - **Good:** cost matches the amount of **change**, not the table size; it can run often; it's light on the source.
    - **Bad:** more logic, a position to manage, a risk of missing records, and errors that build up unless you check periodically.
    - **Use for:** big or fast-growing tables, frequent refreshes, event data.

    ## Ways to know "what changed"

    | Method | How it tracks changes | Sees updates? | Sees deletes? |
    |---|---|---|---|
    | Highest ID | Rows with ID above the last max | No | No (only for append-only events) |
    | **updated_at watermark** | Rows changed since the last timestamp | Yes | **No** |
    | **CDC** (change data capture) | Reads the database's change log | Yes | **Yes** |
    | Compare snapshots | Diff today's full copy with yesterday's | Yes | Yes (but heavy) |
    | New files | A list of already-processed files | Depends | Depends |

    **Why can't a timestamp see deletes?** A deleted row is simply gone from the source, so there's no row left with a new updated_at to pick up. That's why CDC, soft-delete flags (an is_deleted column) or periodic key comparisons are needed.

    ## Applying the changes to the target

    - **Append:** only for events that never change, and with dedupe in case of re-runs.
    - **MERGE (upsert) by key:** update existing rows, insert new ones, optionally delete. This is the standard.
    - **Overwrite whole partitions:** recompute, say, the last 3 days completely and replace them. Simple, safe to re-run, and good for catching late data.

    ## The pattern good pipelines use

    1. **Incremental** load on every run, for speed.
    2. A **lookback window**: re-process the last few days, to catch late-arriving data.
    3. A periodic **full reconciliation**, for example weekly: compare counts and keys with the source, and fully reload if they've drifted.
    4. The ability to **backfill**: the same code can run for any past date range.

    ## Keeping incremental loads correct (one level deeper)

    - **Re-read a small overlap.** Read "updated_at > last_max minus 10 minutes", then remove duplicates. *Why?* A transaction that started before your last run but committed after it can carry an older timestamp and would otherwise be missed. Some code paths, such as bulk fixes by database admins, may not update updated_at at all, which is another reason for periodic reconciliation.
    - **Save the position only after the data is safely written.** If you save the new position first and the write then fails, the next run starts after data that was never loaded, and it's **lost forever**. If the data is written first and saving the position fails, the next run just re-reads some data, which is harmless if your load is safe to repeat.

    ## Common mistakes

    - **The first run:** with no saved position, an "incremental" query reads the whole table in one giant pull. Plan the first load separately, in chunks.
    - **Time zone mismatches** between the source and the pipeline cause missed or doubled windows.
    - **Deletes never reach the target.**
    - **The source restores an old backup,** so its data goes back in time and your position is now "in the future".

    ## Interview answers

    - **"Full vs incremental: when would you use each?"** "Full for small tables or sources without change tracking, because it's simple and catches deletes. Incremental for large or frequently refreshed tables, because cost follows the amount of change."
    - **"How do you handle deletes in incremental loads?"** "CDC, which captures deletes from the log; soft-delete flags in the source; or periodically comparing source and target keys."
    - **"How do you know your incremental pipeline isn't drifting?"** "Regular reconciliation of counts and keys against the source, with a full refresh if they differ."
  `),

  cdc: C(`
    > **In one line:** **change data capture (CDC)** streams **every insert, update and delete** from a source database as it happens, usually by reading the database's own **transaction log**. The target stays in sync with low delay and almost no extra load on the source.

    ## The problem it solves

    Timestamp-based incremental loads have gaps: they miss deletes, they miss rows whose updated_at didn't change, they can miss late-committing transactions, and they query the production database over and over. Full extracts are heavy. **CDC reads the log the database already writes** for its own crash recovery, which lists every committed change in order.

    **"Won't I have to read everything again?"** No. CDC takes **one full snapshot at the start**, then reads **only the log** from that point on.

    ## Kinds of CDC

    | Kind | How it works | Good | Bad |
    |---|---|---|---|
    | **Log-based** (Debezium, built-in database CDC) | Reads the transaction log | Complete (including deletes), in order, light on the source | Needs log access and setup |
    | Trigger-based | Database triggers copy each change to a side table | Works without log access | Slows every write; fragile |
    | Query-based | Repeatedly queries on updated_at | Simple | Misses deletes; not true CDC |
    | Snapshot comparison | Compares full copies | Works with anything | Heavy |

    Some platforms have CDC features built in: SQL Server Change Tracking, Snowflake Streams, and Delta Lake's Change Data Feed.

    ## What a CDC event looks like

    «««json
    {"op": "u",
     "source": {"lsn": 8812345, "table": "claims"},
     "before": {"claim_id": 9001, "status": "Submitted"},
     "after":  {"claim_id": 9001, "status": "Approved"}}
    »»»
    - **op** is the operation: c = create (insert), u = update, d = delete, r = row read during the initial snapshot.
    - **before** and **after** show the row before and after the change.
    - **lsn** is the change's position in the log. It's used to keep changes in the right order.

    ## The usual flow

    «««flow
    Database log -> Debezium (on Kafka Connect) -> Kafka topic per table -> Bronze table (every change kept) -> MERGE into silver (latest state)
    »»»
    1. **Initial snapshot:** read the current table once, then switch to the log at the exact point the snapshot was taken, so nothing is missed or doubled.
    2. **Streaming:** each change becomes an event, keyed by the row's primary key, so all changes for one row stay **in order**.
    3. **Bronze:** keep every change event. This is your audit trail, and you can rebuild silver from it.
    4. **Apply to silver:** for each key, take the latest change in the batch, then MERGE it: delete (or mark deleted) if op = d, otherwise update or insert.

    ## Rules for applying CDC correctly

    - **Order by log position, not by timestamp.** Timestamps can tie or arrive out of order.
    - **Keep only the last change per key in each batch.** If a row was inserted, updated twice and deleted within one batch, only the final state matters.
    - **Make it safe to re-run:** only apply a change if it's newer than what the target already holds.
    - **Decide how to handle deletes:** remove the row, or keep it with is_deleted = true.

    ## What goes wrong

    - **The connector is down longer than the database keeps its logs.** The position is lost, and you must take a new snapshot.
    - **PostgreSQL disk fills up.** Postgres keeps log files until the CDC connector has read them. If the connector stops for days, the logs pile up until the **production database's disk is full**. Monitor this lag.
    - **Applying changes out of order** can bring deleted rows back, or apply old values over new ones.
    - **A huge bulk update** (say, 10 million rows at once) creates a storm of 10 million events.
    - **Schema changes** in the source table change the event shape, and the pipeline must handle that.
    - **Tables without a primary key** can't be applied reliably by key.

    ## Interview answers

    - **"What is CDC and why prefer log-based?"** "CDC captures every insert, update and delete from a source. Log-based CDC reads the database's transaction log, so it's complete, including deletes, it keeps changes in order, it adds almost no load, and it has low delay."
    - **"How do you apply CDC events to a lakehouse table?"** "Land all events in bronze, keep the latest per key by log position, then MERGE into silver: delete on delete events, update or insert otherwise, and make it safe to replay."
    - **"What can go wrong with CDC?"** "Log retention running out, Postgres disk filling from an unread replication slot, ordering mistakes, source schema changes, and huge bulk-update storms."
  `),

  idempotency: C(`
    > **In one line:** an operation is **idempotent** if running it **once or several times gives the same result**. In data pipelines, it's what makes **retries, re-runs and backfills safe**. If you remember one principle from all of data engineering, make it this one.

    ## Why it matters so much

    Pipelines get re-run all the time:
    - the orchestrator retries a failed task;
    - someone on call re-runs a job after fixing something;
    - you backfill old dates;
    - Kafka sometimes delivers the same message twice;
    - a write succeeds, but the confirmation times out, so the job thinks it failed and tries again.

    If a step **appends** data, every re-run **adds the same data again**. Duplicates don't cause errors; they silently inflate revenue, claim counts and every total.

    ## Not idempotent vs idempotent

    | Not safe to re-run | Safe alternative |
    |---|---|
    | INSERT a day's data | Delete that day, then insert, in one transaction; or **overwrite that day's partition** |
    | Append Kafka events | MERGE on event_id, inserting only if new |
    | balance = balance + 100 | balance = 600 (set to a calculated value) |
    | Send an alert email every run | Record "sent" under a unique ID, and skip it if already sent |
    | Use WHERE date = today() | Use the **run date passed in by the orchestrator** |
    | Generate IDs with row_number() each run | Generate IDs from a hash of the business key |

    ## The standard idempotent write patterns

    1. **Partition overwrite:** each run fully replaces the partitions it's responsible for (for example, its own day). Running it twice replaces the same day with the same data.
    2. **MERGE by business key:** existing keys are updated, new keys inserted. Running it again changes nothing.
    3. **Insert if absent:** insert only rows whose unique event ID isn't already there.
    4. **Write then swap:** build the new version separately, then switch readers to it in one step.
    5. **Fixed inputs:** the same run date always reads the same slice of input data.

    ## The whole run must be idempotent, not just one step

    Every side effect counts: table writes, saved positions, moving files, sending messages and emails, calling APIs. **A common leak:** the data write is idempotent, but the "move processed file to archive" step fails halfway, so the re-run can't find the file. For emails and API calls, use an **idempotency key**: a unique ID per action that the receiver uses to ignore repeats.

    ## Idempotency and "exactly once"

    - Most systems deliver data **at least once**, meaning sometimes twice, because of retries.
    - **At-least-once delivery + idempotent processing = effectively exactly-once results.**
    - That's how Spark writing to Delta achieves exactly-once.
    - **Prove it, don't just claim it.** Send a known set of events with unique IDs, inject duplicates, crash the job at different points, then compare counts and distinct IDs. (In the Turbofan project: 54,787 events sent, 54,787 in silver, 0 duplicates, 0 missing.)

    ## Common mistakes

    - **Overwrite configured wrongly** wipes the whole table instead of just the run's partition. Know your engine's overwrite mode.
    - **MERGE with duplicate source keys** fails or picks one at random. Deduplicate the source first.
    - **Random or time-based values** (now(), rand()) change on every run, so the output changes.
    - **Reading a live source that changed since the last run** gives different data on a re-run. Read from a saved copy (the bronze layer).

    ## Interview answers

    - **"What is idempotency and how do you make a pipeline idempotent?"** "Running it once or many times gives the same result. I use partition overwrites or MERGE by key instead of appends, take the run date from the orchestrator instead of now(), and make side effects like alerts use unique keys."
    - **"Your job appended data and was retried. How do you fix it?"** "Remove the duplicates, then change the write to overwrite the partition or MERGE on the key, and add a uniqueness test."
    - **"How do you get exactly-once?"** "At-least-once delivery plus an idempotent or transactional sink, for example Spark checkpoints with Delta."
  `),

  dedupe: C(`
    > **In one line:** deduplication removes **extra copies of the same record**, so each real thing or event is counted **once**. The code is easy. The hard parts are deciding **what counts as "the same"** and **which copy to keep**.

    ## Where duplicates come from

    - Kafka producers retrying, or consumers re-reading after a crash (at-least-once delivery).
    - Re-runs of loads that aren't idempotent.
    - **Deliberately overlapping extract windows** (to avoid missing late rows).
    - A source sending the same file twice.
    - Two systems describing the same thing (a dealer in both the CRM and the ERP).
    - Users entering the same claim twice.

    ## Kinds of duplicates

    | Kind | Example | How to handle |
    |---|---|---|
    | Exact copies | Identical rows | DISTINCT / dropDuplicates() |
    | Same event twice | The same event_id delivered twice | Dedupe on event_id |
    | Several versions of one record | Order 1001: Created → Confirmed → Shipped | Keep the **latest** per key for the current state; keep all for history |
    | Same thing, different IDs | "Apex Motors Pvt Ltd" vs "APEX MOTORS PVT. LTD." | Matching rules (entity resolution) to create one "golden record" |
    | Business duplicates | A dealer submits the same claim twice with different claim numbers | Business rules (same engine + same failure + same day), with human review |

    ## The standard pattern: keep the latest row per key

    «««sql
    SELECT * FROM (
      SELECT *, ROW_NUMBER() OVER (
               PARTITION BY order_id
               ORDER BY updated_at DESC, ingested_at DESC, event_id DESC) AS rn
      FROM raw_orders_feed) t
    WHERE rn = 1;
    »»»
    - **Why several ORDER BY columns?** If two rows tie on updated_at, ROW_NUMBER picks one at random, and a re-run might pick the other. Extra columns (tie-breakers) make the winner always the same.
    - **Why ROW_NUMBER and not RANK?** RANK gives tied rows the same number, so "rn = 1" could return two rows.

    ## Choosing which copy wins

    Choose explicitly:
    - the latest by business timestamp or source sequence;
    - the most trusted source (for example, the ERP wins for finance fields);
    - the most complete record (fewest missing values).

    **Never "whichever came first in the file",** unless the order is guaranteed.

    ## Dedupe in streaming

    In Spark Structured Streaming, dropDuplicatesWithinWatermark(["event_id"]) remembers recent IDs only for a limited time (the **watermark** period). *Why limited?* Without a limit, the list of remembered IDs grows forever and the job runs out of memory. A duplicate that arrives **after** that period isn't caught, so add a safety net downstream: MERGE into the table, inserting only new event_ids.

    ## Where to dedupe

    - **Bronze keeps everything,** as evidence and so you can replay it.
    - **Silver removes duplicates.**
    - Never dedupe inside a BI tool.
    - **Track how many duplicates you remove each day.** A sudden jump means a producer or connector changed its behaviour.

    ## Common mistakes

    - **Deduping on too few columns** merges genuinely different events (two sensors reading at the same second).
    - **Deduping on too many columns** (including the load time) keeps duplicates that differ only in that column.
    - **NULL keys:** all NULLs land in one group, so only one survives and real records vanish. Handle NULL keys first.
    - **Case and spaces** stop exact matches: clean values first.

    ## Interview answers

    - **"Write SQL to keep the latest record per key."** "ROW_NUMBER partitioned by the key, ordered by updated time descending with a unique tie-breaker, and keep row number 1."
    - **"ROW_NUMBER vs RANK for dedupe?"** "ROW_NUMBER, because it always gives exactly one row number 1 even when rows tie."
    - **"How do you dedupe a stream?"** "Dedupe on event ID with state limited by a watermark, plus an insert-if-new MERGE at the sink as a safety net."
  `),

  recon: C(`
    > **In one line:** reconciliation **proves** that the data in the target matches the source, by automatically comparing **counts, totals, keys and fingerprints** after every load. It turns "I think it's right" into "here's the evidence".

    ## Why it's needed

    Pipelines fail silently. A filter drops rows, a join loses records with no match, an incremental window misses some, a type conversion turns values into NULL, a re-run doubles a day. **Tests on the target alone can't see records that never arrived.** Only comparing with the source can. Finance, audit and regulated teams require it.

    ## Levels of reconciliation, from cheap to thorough

    | Level | What you compare | What it catches |
    |---|---|---|
    | **Row counts** | Rows per day, source vs target | Missing or doubled loads |
    | **Control totals** | SUM of amounts per day | Changed values, partial loads, wrong signs |
    | **Key comparison** | Which IDs exist on each side | Exactly which records are missing or extra |
    | **Row fingerprints (hashes)** | A hash of the important columns per key | Values that changed silently on matching keys |
    | **Distribution checks** | Counts per status or region, NULL rates | Mapping mistakes |

    **Why go beyond counts?** If 100 rows are missing and 100 other rows are duplicated, **the counts still match but the data is wrong.** Key-level comparison catches it.

    ## Doing it right

    1. **Compare at the same point in time.** Compare with the source as it was when you extracted it, not as it is now, or you'll chase "differences" that are just new data. Reconcile closed periods, like yesterday.
    2. **Apply the same filters on both sides,** or reconcile at each layer separately.
    3. **Account for every row:** source rows = loaded + rejected (quarantined) + deliberately filtered. Every row must land in exactly one of those buckets.
    4. **Set tolerances:** exact for counts and money; a tiny tolerance for floating-point numbers.
    5. **Automate it and keep the results** in a table (date, check, source value, target value, difference, status) that feeds alerts and a dashboard.
    6. **Drill down:** when totals differ, compare by day, then by key, to find the exact records.

    ## Reconcile at every boundary

    - Source → bronze: "did we receive everything?"
    - Bronze → silver: "rows in = rows out + rejected + duplicates removed".
    - Silver → gold: "do the amounts by day and dealer still add up?"
    - Gold → BI: "does the dashboard total equal the table total?"

    ## Control files

    Many enterprise file feeds include a **trailer or manifest**, such as "1,203 rows, total 4,512,330.25". Check the file against it **before** loading. If it doesn't match, reject the whole file, because it was probably cut off or corrupted in transfer.

    ## Common mistakes

    - Comparing at different times.
    - **Time zones:** the source counts by local day, the target by UTC day.
    - Deleted rows counted on one side but not the other.
    - Float sums differing in the tenth decimal place (round them, or use DECIMAL).
    - **Reconciliation proves the two sides agree, not that the source is right.**

    ## Interview answers

    - **"How do you know your load is complete?"** "Compare row counts, amount totals and key sets per partition against the source at the same cut-off, accounting for rejected and filtered rows."
    - **"Counts match but the business says the numbers are wrong. How?"** "Duplicates can cancel out missing rows, or values may have changed. I'd compare at key level and with row hashes to find the exact records."
  `),

  schemaval: C(`
    > **In one line:** schema validation checks, **as data enters**, that it has the expected **columns, types, required values and formats**, before it flows further. Bad structure then fails fast and loudly instead of spreading silently into reports.

    ## What to check

    | Check | Example |
    |---|---|
    | Required columns are present | claim_id, dealer_id and claim_amount exist |
    | Unexpected new columns | A new warranty_type column appears: capture it and notify |
    | Types parse correctly | claim_amount is a valid decimal; submitted_at is a valid timestamp |
    | Required values are filled | claim_id is never NULL |
    | Formats | dealer_code looks like D-123; dates are ISO format |
    | Allowed values | status is one of Submitted, Approved, Partially Approved, Rejected |
    | Ranges | claim_amount ≥ 0; temperature between −50 and 200 °C |
    | File-level | The header matches; the row count matches the trailer; the encoding is UTF-8 |

    Strictly speaking, the first few are **schema** checks and the rest are **data quality** checks, but in practice they run together when data arrives.

    ## Where and how

    - **Use an explicit schema** when reading data. **Never let Spark guess the types in production.** *Why?* When JSON is read with guessing, Spark looks at a sample. A field that is a number in the sample but text later on becomes NULL or fails.
    - **Databricks Auto Loader** can apply schema hints, and puts unexpected values into a _rescued_data column instead of losing them.
    - **Delta Lake** rejects writes with the wrong columns or types, and supports rules such as CHECK (claim_amount >= 0) and NOT NULL.
    - **Tools:** Great Expectations, Soda, dbt tests, pandera, JSON Schema.

    ## Three ways to handle failures

    | Policy | What happens | Use when |
    |---|---|---|
    | **Fail fast** | Stop the load | The structure is broken: a required column is missing, or it's the wrong file |
    | **Quarantine** | Load the good rows, put bad rows (with the reason) in a quarantine table, and alert | A few rows have bad values |
    | Replace with NULL | Bad values become NULL and the load continues | **Almost never** for important fields, because it hides problems |

    **Spark read modes map to these:**
    - **FAILFAST** stops on the first bad record.
    - **DROPMALFORMED** silently drops bad rows. *Dangerous:* counts no longer reconcile.
    - **PERMISSIVE** sets bad values to NULL and keeps the original text in a _corrupt_record column.

    In production, use **PERMISSIVE plus routing _corrupt_record rows to quarantine, plus an alert on the rejection rate.**

    ## Rejection-rate threshold

    One bad row in a million: quarantine it and carry on. 30% bad: that's probably not bad data, it's a **structural change in the source**, so fail the run and alert. Set a threshold.

    ## Schema changes as policy

    - New optional columns: accept them and evolve the table.
    - Type changes, dropped columns or renames: block them and alert.

    ## Interview answers

    - **"How do you handle bad records?"** "Read with an explicit schema, send bad rows to a quarantine table with a reason, alert when the rejection rate passes a threshold, and fail fast on structural problems like a missing required column."
    - **"Spark read modes?"** "FAILFAST stops on the first bad record, DROPMALFORMED silently drops bad rows, which is risky, and PERMISSIVE keeps rows with NULLs and a _corrupt_record column, which I route to quarantine."
  `),

  contracts: C(`
    > **In one line:** a **data contract** is a written, versioned agreement between the team that **produces** a dataset and the teams that **use** it. It covers the schema, what each field means, quality rules, freshness, ownership and how changes are made, and it's **tested automatically**. It moves data quality to where the data is created.

    ## The problem it solves

    Application teams change their systems without knowing a data pipeline depends on them. A renamed column, a changed type or a new status code breaks reports, and it's discovered days later by an angry stakeholder. A contract makes the dependency **explicit**, and checks it **before the producer's change goes live**.

    ## What a contract contains

    «««yaml
    dataset: crm.claims_events
    version: 2.1.0
    owner: crm-platform-team (producer); data-eng-claims (consumer contact)
    description: One event per claim status change.
    schema:
      event_id:     {type: string, required: true, unique: true}
      claim_id:     {type: string, required: true}
      status:       {type: string, allowed: [Submitted, Approved, Partially Approved, Rejected]}
      claim_amount: {type: decimal(12,2), required: true, min: 0, unit: INR, excludes_tax: true}
      submitted_at: {type: timestamp, timezone: UTC}
    quality: [less than 0.1% of dealer_id missing]
    freshness: available within 5 minutes of the change
    change_policy: adding fields is fine; breaking changes need a new version and 30 days of overlap
    »»»
    Note the **meaning** fields (unit: INR, excludes_tax). *Why include them?* A change in meaning, such as amounts now excluding tax, passes every schema check, yet it silently changes every number. Contracts must record meaning, not just types.

    ## How contracts are enforced

    - **In the producer's CI pipeline:** compatibility checks (for example a Kafka schema registry) fail the producer's build if a change breaks the contract.
    - **When data arrives:** consumers validate data against the contract, quarantine violations, and alert the **producer's** team too.
    - **When publishing:** dbt model contracts enforce column types and constraints.
    - **Breaking changes:** publish a new major version (a new topic or table), run both side by side, let consumers move over, then retire the old one. It works like API versioning.

    ## Schema vs contract vs SLA

    - A **schema** is just the structure.
    - A **contract** adds meaning, quality rules, freshness, ownership and a change process.
    - An **SLA** (service level agreement) is the promise part of a contract, such as "data available by 6 a.m.".

    ## Trade-offs

    - **Benefits:** fewer surprise breakages, clear ownership, faster debugging, and the foundation for data products.
    - **Costs:** organisational effort, since producers must accept obligations. Start with the most critical datasets.
    - **Contracts only work if producers accept them.** A data engineer helps by making violations visible (counts of quarantined rows per producer) and easy to fix.

    ## Common mistakes

    - **A contract that exists only on paper,** never tested, so it drifts from reality.
    - **Changes in meaning** that pass every schema check.
    - **A contract written by consumers** that the producer never agreed to.
    - **Allowed-value lists so strict** that a legitimate new status breaks everything. Define how new values get added.

    ## Interview answers

    - **"What is a data contract?"** "A versioned, tested agreement between a data producer and its consumers covering schema, meaning, quality, freshness, ownership and how changes are made."
    - **"How would you stop upstream changes breaking your pipelines?"** "Data contracts checked in the producer's CI, a schema registry with compatibility rules, validation and quarantine on arrival, and lineage to know who's affected."
  `),

  dqdims: C(`
    > **In one line:** data quality is measured along several **dimensions**: completeness, validity, accuracy, consistency, uniqueness, timeliness and integrity. Each needs different checks. "Good quality" means "good enough for how it's used", so the thresholds come from the people using the data.

    ## The dimensions, with a check for each

    | Dimension | Question | Example check (claims) |
    |---|---|---|
    | **Completeness** | Is everything there? | No missing dealer_id; today's row count is within 20% of the usual for this weekday |
    | **Validity** | Does it follow the rules? | status is an allowed value; amount ≥ 0; dates parse |
    | **Accuracy** | Does it match reality? | A sample matches the source documents; amounts agree with ERP credit notes |
    | **Consistency** | Does it agree with itself and other systems? | approved_amount ≤ claim_amount; a dealer's region is the same in the CRM and the warehouse |
    | **Uniqueness** | Is each thing recorded once? | One row per claim_id |
    | **Timeliness** | Is it fresh enough? | The latest updated_at is within 2 hours; the load finished by 6 a.m. |
    | **Integrity** | Do the links hold? | Every claim's dealer exists in dim_dealer |

    ## Types of checks

    - **Rule checks:** not null, unique, allowed values, ranges, patterns, valid references, cross-column rules.
    - **Statistical (anomaly) checks:** compare today with history, such as row volume against the same weekday over the last 4 weeks, a sudden rise in missing values, a shift in the average amount, or a brand-new category value appearing. *Why?* They catch problems you didn't think to write a rule for.
    - **Reconciliation:** source vs target counts and totals.

    ## Severity: does a failed check stop the pipeline?

    | Severity | Example | Action |
    |---|---|---|
    | **Blocker** | Duplicate keys in a gold fact table; 0 rows loaded | Fail the pipeline and don't publish |
    | **Error** | 2% of claims have an unknown dealer | Quarantine those rows, publish the rest, alert the owner |
    | **Warning** | Volume 25% below normal on a holiday | Notify and continue |

    **Rule of thumb:** block when the failure makes the output **wrong**; warn when it only makes it **less complete**. Ask: "what decision breaks if this is wrong?"

    ## Where checks run

    - **On arrival:** schema and validity, with bad rows quarantined.
    - **After transformation:** uniqueness, references, consistency, reconciliation.
    - **Before publishing (a gate):** blockers must pass. This pattern is called **write-audit-publish**: write to a staging area, check it, then publish it.
    - **Continuously:** freshness and volume monitors on important tables.

    ## Measuring quality over time

    Store every check result in a table (dataset, check, pass/fail, number of failing rows, time). Publish **quality scores** per dataset next to the certified tables in the catalog. This is what the job description means by **"quality assurance metrics and KPIs"**.

    ## Common mistakes

    - **Thresholds so loose that tests never fail,** giving false confidence.
    - **Alert fatigue:** hundreds of warnings nobody reads. Have fewer checks, each with an owner.
    - **Holidays and seasons** trigger volume alerts. Compare with the same weekday or season.
    - **Checking only today's batch** misses slow drift over weeks.
    - **Accuracy is hard to automate.** Sample checks against source documents still matter.

    ## Interview answers

    - **"What data quality dimensions do you know? Give a check for each."** Use the table above.
    - **"How do you decide whether a failed check should stop the pipeline?"** "By impact on consumers: block when the output would be wrong, like duplicate keys; quarantine and alert for partial problems; warn for unusual but plausible values. And use write-audit-publish so bad data is never published."
  `),
};
