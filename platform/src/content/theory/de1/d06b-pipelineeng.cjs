const { T } = require('../_t.cjs');
const C = md => ({ ...T(md), level: 'core' });

module.exports = {
  errors: C(`
    > **In one line:** good error handling decides, for every kind of failure, whether to **retry, set the bad data aside and continue, or stop**. It also makes sure every failure is **visible, explained and recoverable**, without corrupting data.

    ## Sort errors first

    | Kind | Examples | Right response |
    |---|---|---|
    | **Temporary** | Network timeout, HTTP 429 or 503, a lock timeout, a cloud machine taken away | Retry, waiting longer each time, a limited number of times |
    | **Bad row** | One unparseable value, one record missing a field | Quarantine that row with the reason, continue, alert if many |
    | **Broken structure** | A required column missing, the wrong file, 0 rows | Stop, don't publish, alert the owner |
    | **Config or code bug** | Wrong password, wrong path, a bug, permission denied | Stop. Retrying won't help |
    | **Out of resources** | Out of memory, disk full | Stop, alert, fix the sizing |
    | **Input not ready** | The file hasn't arrived; the upstream job is late | Wait (with a time limit), then alert |

    **Retrying a permanent error** only delays the alert and wastes money.

    ## Principles

    1. **Fail loudly, never silently.** Catching an error and ignoring it (except: pass) is one of the worst bugs in data engineering, because data disappears without anyone knowing.
    2. **Fail before publishing.** Half-finished results must never reach users.
    3. **Make recovery a simple re-run.** If every step is idempotent, the fix is "correct the cause, re-run".
    4. **Keep the evidence:** the raw input, the failing rows, the error message, the run ID and the code version. That's enough to investigate and replay.
    5. **Give alerts context:** what failed, which step, which run and date, a short error summary, a link to the logs and the runbook, and the owner. "Job failed" is not a useful alert.
    6. **Put limits on everything:** timeouts on calls and waits, maximum retries, a maximum rejection rate.
    7. **Clean up** temporary files, locks and half-written staging tables.

    ## Useful patterns

    - **Catch specific errors** around external calls, and re-raise anything unexpected.
    - **Quarantine or dead-letter tables** for bad records (with the reason, the raw data and the run ID).
    - **Circuit breaker:** after repeated failures, stop calling a broken service for a while instead of hammering it.
    - **Checkpoints:** long jobs save progress so they can resume.

    ## Decisions to make deliberately (one level deeper)

    - **Partial failure:** if 3 of 50 files fail, do you publish the other 47? For finance data, usually **all or nothing**. For telemetry, **publish with a note that it's incomplete, and backfill later**. Make the choice explicit and visible to users.
    - **Poison records:** a record that crashes the code every single time (for example a strange value inside a function) can block a streaming job forever. Validate before risky code, catch errors per record, and quarantine.
    - **Error budget:** decide a tolerated reject rate, say under 0.1%. Going over it fails the run, because a sudden 30% reject rate means the source changed, not that 30% of records are bad.

    ## Common mistakes

    - **An error inside the error handler** (for example writing to quarantine fails) hides the original error. Log first.
    - **Turning failures into empty results:** an API client returns an empty list on error, and the pipeline "successfully" loads zero rows.
    - **Retrying something that isn't safe to repeat,** creating duplicates.
    - **A timeout during a commit:** you don't know if it succeeded, so check before retrying.

    ## Interview answers

    - **"Your pipeline calls a flaky API. How do you handle errors?"** "Retry temporary errors with exponential backoff and jitter, fail fast on authentication errors, quarantine malformed records, alert with context, and keep writes idempotent so retries are safe."
    - **"What should never happen in error handling?"** "Silently swallowing errors, and publishing partial results."
  `),

  retries: C(`
    > **In one line:** a retry automatically repeats an operation that failed for a **temporary** reason. Done right (with a limit, **increasing waits with some randomness**, and only for operations that are **safe to repeat**), retries absorb most everyday failures. Done wrong, they create duplicates, hide real errors and overload systems that are already struggling.

    ## Why retries exist

    In cloud systems, temporary failures are normal: a machine restarts, the network blips, an API says "too many requests", a lock times out. Most succeed on a second try a few seconds later. Without retries, every blip would wake someone up at 3 a.m.

    ## A good retry policy

    - **Retry only temporary errors:** timeouts, connection resets, HTTP 429, 500, 502, 503 and 504, deadlocks, throttling.
    - **Don't retry permanent errors:** 400 (bad request), 401/403 (not allowed), 404 (not found), validation errors, bugs.
    - **Limit the attempts:** for example 3 to 5, or a total time budget.
    - **Exponential backoff:** wait 1 s, then 2 s, 4 s, 8 s and so on, up to a cap (say 60 s). *Why?* It gives the failing system time to recover.
    - **Jitter (randomness):** wait a random amount up to the backoff time. *Why?* If 500 clients fail together and all retry after exactly 2 seconds, they all hit the system together again. This is called the **thundering herd problem**. Randomness spreads them out.
    - **Honour Retry-After:** if the API tells you how long to wait, wait that long.
    - **Only retry operations that are safe to repeat.** Retrying "create order" could create two orders. Make the step idempotent first, or pass an idempotency key.
    - **Always set timeouts.** A call that hangs forever never fails, so it never gets retried.
    - **Log every retry,** and alert when retry rates climb, because that's an early sign a dependency is struggling.

    ## Retries happen at several levels

    | Level | Example |
    |---|---|
    | The individual call | The HTTP client retries a 503 |
    | The task | Airflow: retries=3, retry_delay=5 minutes, with exponential backoff |
    | The job | Spark retries a failed task up to 4 times |
    | The pipeline | Re-running from the failed step after a fix |
    | Streaming | Restarting from the last checkpoint |

    **Watch out for retries multiplying:** 3 client retries × 3 task retries × 4 Spark attempts = up to **36 attempts** against a source that's already struggling. Decide which level owns the retries.

    ## Common mistakes

    - **Retrying writes that aren't safe to repeat,** which creates duplicates.
    - **Retry storms:** everyone retries at once and the dependency never recovers. Use backoff, jitter and concurrency limits.
    - **Retries hiding failures:** a task quietly retries for 6 hours before anyone notices. Cap the total time, and alert on the first retry for critical jobs.
    - **Retrying a whole task after a failure at 95%** repeats the first 95%. Make long tasks resumable with checkpoints.
    - **Retrying a timeout whose operation actually succeeded.**

    ## Interview answers

    - **"How would you configure retries for a flaky API?"** "Retry only temporary errors, with exponential backoff, jitter and a cap, honour Retry-After, limit the number of attempts, make sure the request is idempotent, and monitor the retry rate."
    - **"What is the thundering herd problem?"** "When many clients fail at the same moment and retry at the same moment, overwhelming the service again. Random jitter in the wait spreads the retries out."
  `),

  dlq: C(`
    > **In one line:** a **dead-letter queue (DLQ)**, or quarantine table, is where records that **can't be processed** are sent, together with the reason. They don't **crash the pipeline** and they aren't **silently dropped**. Good records keep flowing; bad ones are kept, visible, and can be replayed after a fix.

    ## The problem it solves

    One malformed event among a million shouldn't stop the whole stream. A **"poison pill"** is a record that crashes the consumer every time it restarts, blocking everything. But the bad record shouldn't just vanish either, because that's data loss nobody sees. A DLQ isolates it.

    ## How it works

    «««flow
    Incoming records -> Validate and process -> OK? -> Target table
    »»»
    If processing fails, the record goes to the DLQ instead, with:
    - the **original raw record**, unchanged, so it can be replayed;
    - the **error**, as a reason code (MALFORMED_JSON, MISSING_FIELD, OUT_OF_RANGE, UNKNOWN_DEALER) plus the message. *Why codes?* Free-text messages can't be counted and grouped on a dashboard;
    - **where it came from:** source, Kafka topic, partition and offset (or file name and line), pipeline version, run ID, time, number of attempts.

    ## Where DLQs live

    - **Kafka:** a separate topic, such as claims.events.dlq. Kafka Connect has a built-in dead-letter option.
    - **Lakehouse batch jobs:** a quarantine Delta table per dataset, such as silver.claims_quarantine.
    - **Cloud queues** (SQS, Azure Service Bus) move a message to a built-in DLQ after a set number of failed deliveries.

    ## A DLQ is useless if nobody looks at it

    A DLQ without an owner is just a hidden data leak. You need:
    1. **Monitoring:** DLQ size and inflow rate, with alerts. A sudden spike means an upstream change, or a bug you just deployed.
    2. **Triage:** group records by reason code on a dashboard.
    3. **Fixing:** correct the code or mapping, or get the source fixed.
    4. **Replaying:** send the DLQ records back through the fixed pipeline, safely (so nothing lands twice), and mark them resolved.
    5. **Protection:** DLQs contain raw data, sometimes personal data, so they need the same access rules and retention as the main data.

    ## Retry topics vs the DLQ (one level deeper)

    **Temporary failures** (for example a lookup service being down) shouldn't go to the DLQ. Retry them in place, or send them to delayed **retry topics** (retry in 1 minute, then 10 minutes). Only **permanently bad** records go to the DLQ. *Why separate them?* Otherwise a 10-minute outage floods the DLQ with perfectly good records.

    **Ordering caution:** for CDC data, if one change for a key goes to the DLQ while later changes for the same key are applied, changes end up out of order. For ordered data, either hold back that whole key until the bad record is fixed, or make the apply step check versions.

    ## Common mistakes

    - **A DLQ as a black hole:** thousands of records and no alerts, discovered at year-end close.
    - **Replaying without idempotency,** which duplicates records.
    - **Storing only the parsed version** instead of the original raw payload.
    - **Systemic failures:** if every record fails because of a schema change, the DLQ floods. Fail the run when the rejection rate passes a threshold.

    ## Interview answers

    - **"How do you handle poison messages in Kafka?"** "Catch the error, send the original message to a DLQ topic with the reason and its topic, partition and offset, commit the offset so the stream continues, monitor and alert on the DLQ, then fix and replay."
    - **"Why not just drop bad records?"** "That's silent data loss: totals become wrong, you can't audit it, and you can't fix what you can't see."
  `),

  deps: C(`
    > **In one line:** pipeline dependencies define **what must finish, or be true, before something else may start**: the order of tasks inside a pipeline, pipelines waiting for other pipelines, and jobs waiting for data to arrive. Making them explicit stops jobs from running on incomplete inputs.

    ## Kinds of dependencies

    | Kind | Example | How it's expressed |
    |---|---|---|
    | Task after task | clean_claims runs after load_bronze | Edges in the DAG: load_bronze >> clean_claims |
    | Pipeline after pipeline | The gold claims job waits for the dealers job | Data-aware triggers (Airflow Assets, Databricks table-update triggers), or sensors |
    | Data must arrive | Wait for the ERP's daily file | A file sensor, a file-arrival trigger, a _SUCCESS marker |
    | Time | Not before 01:00 | The schedule |
    | Resource limit | At most 5 tasks calling the CRM API at once | Pools and concurrency limits |

    (A **DAG** is a directed acyclic graph: tasks connected by arrows, with no loops.)

    ## Time-based vs data-based scheduling

    - **Time-based** ("run at 02:00") is simple, but it guesses when the data will be ready. If the upstream job is late, your job processes **incomplete data and still reports success**.
    - **Data-based** ("run when the upstream table has been updated for this date") runs exactly when the input is ready, with no guessing.

    **Prefer data-based triggers** for internal dependencies, and **sensors with time limits** for external ones like partner files.

    ## Designing dependencies well

    - **Make hidden dependencies explicit.** If job B reads table A, B must depend on A finishing **for the same date**, not on "A usually finishes by 3 a.m.".
    - **Depend on data being ready, not just on the job succeeding.** A job that "succeeded" with 0 rows isn't ready. Publish a "ready" signal only after the quality checks pass.
    - **Never read a half-written table.** Delta's all-or-nothing commits help, and so does a "published" marker.
    - **Inputs from many sources:** a daily job needing files from 30 plants must know which ones are missing, and decide whether to wait, publish partially (with a note) or fail.

    ## Common mistakes

    - **A sensor with no time limit** waits forever and holds a worker slot. If every slot is a waiting sensor, nothing else can run. Use timeouts and "reschedule" or deferrable mode, which frees the slot while waiting.
    - **A hidden dependency through a shared table:** a report reads a table while it's being rewritten.
    - **Backfills and daily runs mixing:** backfilling table A for 30 days while job B's daily runs read half-backfilled data.
    - **Optional inputs:** decide whether B runs if one of five sources is missing (Airflow "trigger rules" control this).

    ## Interview answers

    - **"How do you make sure a job doesn't run before its input is ready?"** "Data-aware triggers or sensors with timeouts, a readiness signal published only after quality checks pass, and matching run dates between the jobs."
    - **"What happens with a time-based schedule if upstream is late?"** "The job runs on incomplete data and reports success, so wrong numbers reach users without any error."
  `),

  orch: C(`
    > **In one line:** an **orchestrator** (Airflow, Azure Data Factory, Databricks Workflows, Dagster, Prefect) **schedules and coordinates** pipeline steps. It runs them in the right order, on a schedule or when data arrives, with retries, parameters, history, alerts and backfills. It decides **when and in what order**; the heavy work runs elsewhere.

    ## Why not just use cron?

    Cron (the classic Unix scheduler) only runs commands at set times. It doesn't know about dependencies, doesn't retry intelligently, has no run history or UI, can't backfill, doesn't pass a run date to the job, has no alerting or concurrency limits, and fails silently. Orchestrators add all of that.

    ## What an orchestrator gives you

    - **DAGs:** tasks connected by dependencies.
    - **Scheduling:** time-based, interval-based, or triggered by events and data.
    - **A run date** passed to every task, which makes runs reproducible and backfills possible.
    - **Retries, timeouts and alerts.**
    - **Concurrency control:** pools, and a maximum number of runs at once.
    - **Observability:** run history, task logs, durations.
    - **Ready-made connectors** for databases, Spark, cloud services and dbt.

    ## Orchestrate, don't execute

    The orchestrator should **trigger** heavy work in the right engine (a Spark cluster, a warehouse, dbt, a Databricks job) and wait for it. It shouldn't process big data itself. **Running a 20 GB pandas transformation inside an Airflow worker** overloads the worker, and ties your compute to your scheduler.

    ## The main tools

    | Tool | Style | Notes |
    |---|---|---|
    | **Apache Airflow** | Pipelines written as Python DAGs | The most widely used; huge set of connectors; managed versions on every cloud |
    | **Azure Data Factory** | Low-code pipelines | Many connectors; common in Azure companies like Cummins |
    | **Databricks Workflows** (Lakeflow Jobs) | Jobs of tasks on Databricks | Simple and native when everything runs on Databricks; can re-run only the failed tasks |
    | Dagster | Built around data assets (tables) | Strong lineage and testing |
    | Prefect | Dynamic Python flows | Developer-friendly |
    | dbt | **Not an orchestrator** | It builds SQL models in order within one run, and is triggered by an orchestrator |

    ## What makes orchestration production-grade

    - **Idempotent tasks** that use the run date (not "now").
    - **Retries with backoff**, timeouts and alerts.
    - **Backfill support.**
    - **Pools** to protect sources from too many parallel requests.
    - **Secrets** stored in a secret manager.
    - **CI tests** that check every DAG loads and has no loops.

    **Event-driven or scheduled?** Schedules are simple and predictable; events (a file arrived, a table was updated) cut delay and avoid wasted runs. Many platforms use both: event-triggered runs, plus a scheduled safety run.

    ## Common mistakes

    - **Heavy processing inside the orchestrator's workers.**
    - **Slow code at the top level of DAG files** (for example database calls), which runs every time the scheduler reads the file and slows down every DAG.
    - **Using now() instead of the run date,** so re-runs aren't reproducible.
    - **Surprise catch-up runs:** deploying a DAG with a start date a year ago, with catch-up on, launches 365 runs at once.
    - **One giant DAG for everything,** where any failure blocks everything. Split by domain.

    ## Interview answers

    - **"Why use an orchestrator instead of cron?"** "Dependencies, retries, run history, backfills, run dates, alerting and concurrency control. Cron just runs commands at set times and fails silently."
    - **"What should run inside Airflow workers?"** "Only light coordination. Heavy data processing should be triggered in Spark, Databricks, dbt or the warehouse."
  `),

  airflow: C(`
    > **In one line:** Apache Airflow defines pipelines as **Python DAGs** of **tasks**. It schedules a **DAG run** for each **data interval** (for example each day) and runs the tasks through a scheduler and workers, with retries, backfills and a web UI. The concept people most often get wrong is the **logical date**.

    ## The parts of Airflow

    | Part | Job |
    |---|---|
    | DAG files | Python files defining the pipelines; the scheduler reads them continuously |
    | Scheduler | Creates DAG runs when they're due and queues tasks whose dependencies are met |
    | Executor | Decides where tasks run: locally, on a pool of Celery workers, or one Kubernetes pod per task |
    | Workers | Actually run the tasks |
    | Metadata database | Stores the state of every run and task, plus connections and variables |
    | Web server / API | The UI: view runs and logs, trigger, clear, backfill |
    | Triggerer | Runs "deferrable" waits without occupying a worker |

    ## Core concepts

    - **DAG:** has an ID, a schedule, a start_date, a catchup setting, and default arguments (retries, retry delay, owner, alerts).
    - **Operator → task → task instance:** an **operator** is a template (BashOperator, PythonOperator, DatabricksRunNowOperator); a **task** is an operator placed in a DAG; a **task instance** is one execution of that task for one run.
    - **TaskFlow API:** write tasks as Python functions with the @task decorator.
    - **XCom:** passes **small** messages between tasks, such as a file path, an ID or a row count. **Not for data.** Pass a reference to where the data is, not the DataFrame.
    - **Sensors:** wait for something (a file, a partition, another task). Use reschedule mode or deferrable sensors, so the wait doesn't hold a worker slot for hours, and always set a timeout.
    - **Trigger rules:** decide when a task runs based on its upstream tasks. The default is all_success; others include all_done (useful for cleanup) and one_failed.
    - **Pools:** cap how many tasks use a shared resource at once (for example, 4 slots for the CRM API).
    - **Connections and variables:** credentials and settings, ideally stored in a secret manager.
    - **Assets** (called datasets before Airflow 3): a DAG can run when another DAG updates a dataset it depends on.

    ## The logical date (the most misunderstood part)

    A daily DAG run with logical date **2026-11-26** covers the data from **2026-11-26 00:00 to 2026-11-27 00:00**, and it **runs after that day ends**, shortly after midnight on the 27th. *Why?* You can only process a day once it's complete.

    - In queries, use the templates {{ data_interval_start }} or {{ ds }}, **never datetime.now()**. *Why?* A re-run or backfill of the 26th then processes exactly the 26th, every time.
    - **catchup=True** with an old start_date schedules every missed day.
    - **Backfill:** airflow dags backfill -s 2026-10-01 -e 2026-10-31 my_dag runs the past days, which is only safe if tasks are idempotent.
    - **Clear:** re-runs selected tasks, and the tasks after them, for a given run.

    ## Best practices

    1. Idempotent tasks keyed on the data interval.
    2. Tasks that **trigger** external compute; workers stay light.
    3. **No heavy code at the top level of DAG files.** *Why?* That code runs every time the scheduler reads the file, which happens every few seconds.
    4. Small, focused tasks, so you can re-run one piece.
    5. Sensors in reschedule or deferrable mode, with timeouts.
    6. Pools for shared resources; max_active_runs to limit parallel runs during backfills.
    7. Failure callbacks that send alerts with context.
    8. Secrets in a secret manager, not in code.
    9. A test in CI that every DAG loads without errors or loops.
    10. DAGs in Git, deployed through CI/CD.

    **Airflow 3** (released April 2025): DAG versioning, datasets renamed to **assets**, a new UI, and tasks no longer talk directly to the metadata database.

    ## Common mistakes

    - **start_date = datetime.now():** the scheduler never schedules any runs. Use a fixed date.
    - **Large XComs** bloat the metadata database.
    - **Time zones:** schedules are in UTC by default. "01:00 IST" needs a time-zone-aware start date.
    - **Clearing an upstream task** re-runs everything downstream of it for that run.

    ## Interview answers

    - **"Explain Airflow's architecture."** "The scheduler reads DAG files and queues tasks, the executor sends them to workers, the metadata database stores state, the web server provides the UI, and the triggerer handles deferrable waits."
    - **"A daily DAG with logical date the 26th runs when?"** "After the 26th's data interval ends, just after midnight on the 27th, and it processes the 26th."
    - **"How do you backfill safely?"** "Idempotent tasks keyed on the data interval, limited parallel runs with max_active_runs and pools, and catchup set deliberately."
    - **"What is XCom and what shouldn't you use it for?"** "Small messages between tasks, like paths or counts. Not for passing actual data."
  `),

  dbt: C(`
    > **In one line:** **dbt** (data build tool) lets you write transformations as **SQL SELECT statements in files** (called models). dbt works out the order to build them, creates them as tables or views **inside the warehouse or lakehouse**, and adds **tests, documentation and lineage**. It brings software engineering practice to the "T" in ELT.

    ## The problem it solves

    Before dbt, warehouse transformations were stored procedures and scheduled SQL scripts, edited directly in the database. There was no version control, no tests, no documentation, and nobody knew which script depended on which. dbt makes each transformation a versioned file with explicit references, so the whole layer becomes a codebase you can review and test.

    ## How it works

    - A **model** is a .sql file containing one SELECT, for example models/silver/claims.sql.
    - Models refer to each other with {{ ref('stg_claims') }} and to raw tables with {{ source('crm', 'claims') }}. From these references, **dbt builds the dependency graph** and runs models in the right order.
    - **Materialisations** decide what gets built:
      - **view:** no data stored; computed when queried.
      - **table:** rebuilt fully on every run.
      - **incremental:** only new or changed rows are processed and merged in.
      - **ephemeral:** pasted into other models as a CTE; nothing is built.
      - **snapshot:** keeps history of a source table (SCD Type 2).
    - **Tests** are declared in YAML: **unique, not_null, accepted_values and relationships** (foreign keys), plus custom SQL tests that return failing rows. Newer versions add **unit tests** (fixed inputs, expected outputs) and **model contracts** (enforced column types).
    - **dbt build** runs models and their tests in order, and **skips downstream models if a test fails**, so bad data isn't built upon.
    - **dbt docs generate** creates a documentation site with column descriptions and a lineage graph.
    - **Environments:** each developer works in their own schema; production uses its own; the code is the same.

    ## The standard layers

    | Layer | Purpose | Usually built as |
    |---|---|---|
    | **staging** (stg_) | One model per source table: rename, cast types, light cleaning | Views |
    | **intermediate** (int_) | Reusable joins and business logic | Views or tables |
    | **marts** (fct_, dim_) | Facts and dimensions for users | Tables or incremental |

    ## An incremental model

    «««sql
    {{ config(materialized='incremental', unique_key='claim_id', incremental_strategy='merge') }}

    SELECT * FROM {{ ref('stg_claims') }}
    {% if is_incremental() %}
      WHERE updated_at > (SELECT MAX(updated_at) FROM {{ this }}) - INTERVAL 1 DAY   -- 1-day lookback
    {% endif %}
    »»»
    The first run builds everything. Later runs MERGE only rows changed since the last run. **Why the 1-day lookback?** To catch rows that arrived late with older timestamps. If you change the logic, run with --full-refresh to rebuild.

    ## Slim CI

    dbt build --select state:modified+ builds and tests **only the models you changed, plus everything downstream of them**, reading unchanged models from production. *Why?* It makes CI checks on a pull request fast and cheap.

    ## Where dbt fits, and where it doesn't

    - **Good for:** SQL transformations in the warehouse or lakehouse, testing, documentation, lineage, and analytics engineers and data engineers working together.
    - **Not for:** ingestion (use connectors or Spark), heavy non-SQL processing, streaming, or orchestrating across systems. Airflow or Databricks Workflows usually run "dbt build" after ingestion.
    - **On Databricks:** dbt runs SQL on a SQL warehouse and merges into Delta tables.

    ## Common mistakes

    - **Incremental logic without a lookback** misses late rows.
    - **Changing the logic without a full refresh** leaves old rows calculated the old way.
    - **A unique_key that isn't really unique** makes the MERGE fail or duplicate.
    - **Testing only the final marts:** problems start in staging, so test early.
    - **Reading tables directly instead of using ref():** this breaks environments and lineage.

    ## Interview answers

    - **"What does dbt do?"** "It handles the T in ELT: SQL models in files, references between them that form a dependency graph, materialisations like table, view and incremental, plus tests, documentation and lineage."
    - **"How do incremental models work, and what can go wrong?"** "They process only new or changed rows using is_incremental and merge on a unique key. Risks: missing late rows without a lookback, a non-unique key, and logic changes needing a full refresh."
    - **"How do dbt and Airflow work together?"** "Airflow orchestrates: it runs ingestion first, then triggers dbt build to transform and test."
  `),
};
