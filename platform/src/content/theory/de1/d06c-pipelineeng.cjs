const { T } = require('../_t.cjs');
const C = md => ({ ...T(md), level: 'core' });

module.exports = {
  backfill: C(`
    > **In one line:** a **backfill** runs a pipeline for **past** dates: to load history for a new table, fix data after a bug, apply new logic to old data, or fill a gap after an outage. Backfills expose pipelines that aren't idempotent or date-aware, so a pipeline is only production-ready if it can be backfilled safely.

    ## When you backfill

    - **New pipeline:** load 3 years of history.
    - **Bug fix:** a calculation was wrong for 6 weeks, so recompute those weeks.
    - **New column or logic:** apply it to past data.
    - **Outage:** the pipeline was down for 3 days, so process the missed days.
    - **The source corrected its data:** re-load the corrected month.

    ## What makes a backfill safe

    1. **The pipeline takes the date as a parameter** (the logical date), never "now". *Why?* Then running it for 2026-03-15 processes exactly that day.
    2. **Writes are idempotent:** overwrite the partition or MERGE, so re-processing a day replaces it instead of duplicating it.
    3. **Inputs can be reproduced:** read from the stored raw (bronze) data, not "whatever the source has now". The source may no longer even have old data. *That's one big reason to keep bronze.*
    4. **Downstream is handled:** backfilling silver means the gold tables for those dates must be rebuilt too. **Lineage** tells you which ones.
    5. **It's throttled:** limit how many runs go at once, to protect the source and the cluster.

    ## Strategies

    | Strategy | How | Good | Bad |
    |---|---|---|---|
    | **Run each day** | The orchestrator runs the normal daily job for each past day | Same code as production; easy to resume | Slow for years of data |
    | One job for a range | One job processes a whole month | Efficient | A separate code path to maintain |
    | **Rebuild and swap** | Build a complete new version of the table on the side, check it, then switch to it | Users never see half-backfilled data | Needs double storage temporarily |
    | Replay from the log | Re-read Kafka or bronze with the new code | Same streaming code | Only works within Kafka's retention |

    ## A safe backfill, step by step

    1. **Define the scope:** which tables, which dates, and why. Use lineage to find everything downstream.
    2. **Tell the users** that numbers for those dates will change.
    3. **Test one day first** in a non-production environment, compare old and new output, and explain every difference.
    4. **Run it throttled,** oldest to newest, watching cost and source load.
    5. **Prefer rebuild-and-swap for big changes,** so users never see a mix of old and new.
    6. **Reconcile afterwards:** counts and totals per day.
    7. **Rebuild downstream tables** for the same dates.
    8. **Record it:** what, why, when and who, plus which code version produced each partition.

    ## Common mistakes

    - **Mixed logic:** half the table calculated the old way and half the new way while the backfill runs.
    - **History tables (SCD2):** re-processing old facts must use the dimension version valid at that time, not today's.
    - **Clashing with daily runs** writing to the same table. Pause the daily runs or coordinate.
    - **Cost surprises** from processing years at once. Estimate first.
    - **Running totals and "first seen" flags** must be backfilled in date order.

    ## Interview answers

    - **"A bug corrupted 2 months of a table. How do you fix it?"** "Fix the code, test it on one day and compare outputs, then backfill those 2 months from bronze with idempotent writes (or rebuild and swap), rebuild the downstream tables, reconcile, and tell the users."
    - **"What makes a pipeline backfillable?"** "It takes the date as a parameter instead of using now, writes idempotently, reads from reproducible stored inputs, and its downstream dependencies are known."
  `),

  late: C(`
    > **In one line:** **late-arriving data** shows up after the period it belongs to has already been processed. **Out-of-order data** arrives in a different order from when it happened. Both are normal in real systems, so every pipeline must decide **how long to wait, where late records go, and how results get corrected**.

    ## Why data arrives late

    - Engines in remote areas lose signal and **buffer readings for hours or days**.
    - Mobile apps queue events until they're back online.
    - Partners send their files the next day.
    - Network retries and delays.
    - **Corrections:** a claim amount fixed a week later.
    - **Time zones:** "yesterday" in one zone is "today" in UTC.

    ## Two kinds of late data

    - **Late facts:** an event belongs to a past period. Monday's reading arrives on Thursday.
    - **Late dimensions:** a fact refers to something not loaded yet, for example a claim from a newly onboarded dealer whose details arrive later.

    ## Strategies for late facts

    | Strategy | How | Use when |
    |---|---|---|
    | **Lookback window** | Every run re-processes the last N days (safely overwriting or merging) | Batch jobs where most late data arrives within N days |
    | Store by event date, update old partitions | Late records go into their correct (old) partition, which is recomputed | Lakehouse tables |
    | **Watermarks** (streaming) | Wait up to X minutes for late events, then finalise the result | Streaming aggregations |
    | Late-data side table | Records later than the watermark go to a side table for a batch correction | When you need both fast and accurate numbers |
    | Provisional then final | Publish early numbers, then final numbers after a close period | Finance and regulated reporting |
    | Count when received | Count a record in the period it **arrived** | When "when we learned it" is what the business wants |

    ## How long to wait? Measure it

    Track **arrival time minus event time** for each source. If 99.9% of records arrive within 2 days, a 3-day lookback catches almost everything. Keep monitoring what still falls outside.

    Also decide a **restatement window**, for example: the last 7 days can still change; older periods are closed. Show users which periods are still provisional.

    ## Late dimensions

    - **Inferred member:** insert a placeholder row for the dealer with just its code, link the fact to it, and fill in the details when they arrive. The fact is never dropped.
    - Or link the fact to an **"Unknown" row (-1)** and fix it later.
    - Or **hold facts** in a waiting table until the dimension arrives (this adds delay and needs a timeout).

    ## Picking up late records correctly (one level deeper)

    Incremental loads must use **arrival (ingestion) time to find new records**, and **event time to put them in the right place**. *Why?* A late reading has an old event time. If you look for "event time after my last run", you'll never see it, even though it just arrived.

    Many lakehouses store **bronze by ingestion date** (cheap to write) and **silver and gold by event date** (correct for reporting).

    ## Common mistakes

    - **Downstream not re-run:** silver gets the late record, but last week's gold monthly table doesn't.
    - **A watermark that's too short** silently drops real data. Monitor how many late records are dropped.
    - **A lookback without idempotent writes** creates duplicates.
    - **Published month-end snapshots change** when late corrections arrive.

    ## Interview answers

    - **"How do you handle late-arriving data in a daily batch?"** "A lookback window that re-processes the last few days with idempotent partition overwrites, with downstream tables recomputed too. I size the window from measured lateness."
    - **"In streaming?"** "Event-time windows with a watermark sized from measured lateness, a side output for very late events, and a batch correction."
    - **"A fact arrives before its dimension. What do you do?"** "Create an inferred member, a placeholder dimension row, and fill it in when the real data arrives."
  `),

  observ: C(`
    > **In one line:** **data observability** means being able to tell, at any moment, whether your data and pipelines are healthy: **is the data fresh, complete, valid and unchanged in shape, and where did it come from?** Monitoring tells you *that* something broke; observability helps you understand *why*, and *what else is affected*.

    ## The five pillars of data observability

    | Pillar | Question | Signal |
    |---|---|---|
    | **Freshness** | Is the data up to date? | Time since the last successful update; how old the newest record is |
    | **Volume** | Is the right amount there? | Row counts compared with history |
    | **Distribution** | Do the values look normal? | NULL rates, ranges, averages, category counts |
    | **Schema** | Did the structure change? | Columns added, removed or changed type |
    | **Lineage** | What depends on what? | Upstream sources and downstream users of each table |

    Plus **pipeline** signals: success or failure, duration, retries, resource use, cost, and for streaming, consumer lag.

    **Important:** "the job succeeded" only tells you about the **pipeline**. It says nothing about whether the **data** is right. Monitor both.

    ## What every pipeline run should record

    - Run ID, the date it processed, start and end time, status.
    - **Rows read, written and rejected at each step.**
    - Duration of each step, retries, code version.
    - Freshness: the newest event time that was loaded.
    - Quality check results.

    Store these in a **metrics table**, which then feeds dashboards and alerts.

    **For streaming,** also track: input rate vs processing rate, batch duration, consumer lag, watermark position and dropped late records.

    **Logs:** write them as structured JSON with the run ID, so all the logs from one run can be found together.

    ## Alerts people trust

    - **Alert on symptoms users would feel:** freshness deadline missed, volume anomaly, failed quality gate. Don't alert on every small warning.
    - **Route every alert to an owner,** with context: which table, which run, the impact, what changed, and a runbook link.
    - **Use severity levels:** page someone only for urgent, SLA-breaking problems; create a ticket for degradations; leave trends on a dashboard.
    - **Avoid alert fatigue:** group duplicate alerts, tune thresholds, and use seasonal baselines. *Why?* Every noisy alert teaches people to ignore alerts.
    - **Test your alerts.** An alert that can never fire is worse than none, because it gives false confidence.

    ## Tools

    - **Pipelines and infrastructure:** the Airflow UI, the Spark UI, Azure Monitor and Log Analytics, Prometheus and Grafana, Datadog.
    - **Data:** dbt tests, Great Expectations, Soda, Monte Carlo, **Databricks system tables and Lakehouse Monitoring**, Unity Catalog lineage, OpenLineage.

    ## Common mistakes

    - **Green pipelines, wrong data,** because only job status is monitored.
    - **Freshness measured by load time instead of data time.** The job ran on time but loaded yesterday's file again.
    - **Freshness across all sources combined:** one source stopped, but the others make the table look fresh. Check each source separately.
    - **Numbers without baselines:** "12,000 rows" means nothing without "usually 50,000 on Tuesdays".
    - **Logs without run IDs** can't be connected together.

    ## Interview answers

    - **"How do you monitor a pipeline?"** "Run metrics (status, duration, rows in, out and rejected per step), data checks for freshness, volume, distribution and schema, lineage for impact, and alerts routed to owners with context."
    - **"How would you detect that a source silently stopped sending data?"** "Per-source freshness checks and volume anomaly checks against the usual pattern for that weekday."
  `),

  lineage: C(`
    > **In one line:** **data lineage** records **where data comes from and where it goes**: which sources, jobs and transformations produced a table or column, and which tables, dashboards and models use it. It answers "what breaks if I change this?" and "why is this number wrong?"

    ## Why it matters

    - **Impact analysis:** before changing or deleting a column, see every report and model that uses it.
    - **Root cause analysis:** a dashboard number is wrong, so trace it upstream to the job or source that changed.
    - **Compliance and privacy:** where does personal data flow? Which copies must be deleted when a customer asks?
    - **Trust:** users can see where a certified table comes from and how it's checked.
    - **Clean-up and cost:** find tables nobody has read in 90 days and retire them.
    - **Blast radius:** when a source fails a quality check, lineage shows which downstream products to mark as affected.

    ## Levels of lineage

    | Level | Example |
    |---|---|
    | **Table** | gold.claims_by_region is built from silver.claims and dim_dealer, which come from bronze.crm_claims |
    | **Column** | gold.approval_rate is calculated from silver.claims.status and claim_id |
    | **Run** | Which run of which job, with which code version, wrote version 412 of a table |
    | **Business** | The KPI "approval rate" is defined from these certified tables |

    **Why column-level lineage matters:** table-level lineage tells you a table is used, but not which columns. To answer "which reports break if I change this column?" or "where does this personal-data field go?", you need column level.

    ## How lineage is captured

    - **Read from code:** dbt builds lineage from its ref() calls, and SQL parsers can read queries.
    - **Captured while running:** engines report what they read and wrote. **Unity Catalog** captures table and column lineage automatically for queries on its tables. **OpenLineage** connects Airflow, Spark and dbt. **Microsoft Purview** scans Azure sources.
    - **Written by hand:** documentation for things outside these tools, like Excel extracts or external feeds. It's fragile and goes out of date.

    Runtime capture is the most complete record of what actually happened.

    ## Where lineage breaks

    Lineage stops at things tools can't see: Python code reading files by path, API extracts, exports to Excel, BI tools without a connector. Register those manually, or emit lineage events with OpenLineage.

    ## Interview answers

    - **"What is lineage and why would you need it?"** "A record of where data comes from and where it goes. I'd use it for impact analysis before a change, tracing the cause of a wrong number, privacy compliance, and building trust."
    - **"How would you find everything affected by changing a source column?"** "Column-level lineage, for example from Unity Catalog, plus query history to catch anything lineage missed."
  `),

  sla: C(`
    > **In one line:** a **data SLA** is a promise to the people who use the data, usually about **freshness** ("updated by 06:00 IST"), plus **completeness, quality and availability**. It's measured by **SLIs** against **SLO** targets, with an agreed response when it's missed.

    ## The vocabulary

    | Term | Meaning | Example |
    |---|---|---|
    | **SLI** (service level indicator) | What you measure | The time gold.claims finished updating each day |
    | **SLO** (service level objective) | Your internal target for that measurement | Updated by 06:00 IST on 99% of days |
    | **SLA** (service level agreement) | The promise to users, often with consequences or escalation | The business is told, and an incident process starts if it's missed |
    | **Error budget** | How much failure the target allows | 1% of days, about 1 late day per quarter |

    **Set the SLO (internal target) tighter than the SLA (promise),** so you get warning before you break the promise.

    ## Typical data SLOs

    - **Freshness:** data no older than X, or ready by time T.
    - **Completeness:** at least 99.9% of source records loaded (checked by reconciliation).
    - **Quality:** blocker checks pass, and error-level issues stay under a threshold.
    - **Availability:** the table can be queried during business hours.
    - **Streaming latency:** 95% of events visible within 60 seconds.

    ## Setting an SLA well

    1. **Start from the user's need:** when do they look at the data, what decision does it support, and what does a delay cost?
    2. **Work backwards through dependencies.** If gold must be ready at 06:00, the source file lands at 02:00, and processing takes 2 hours, you have 2 hours of buffer for retries and incidents. **You can't promise better than your upstream:** if the source sometimes lands at 05:50, you can't promise 06:00.
    3. **Measure before promising,** using the **95th percentile** of past run times, not the average. *Why?* An average finish of 05:00 can hide 10% of days finishing at 07:30.
    4. **Make it visible:** show "data as of 05:41" on dashboards.
    5. **Alert before the breach:** warn when a run is late enough to put the SLA at risk, not after it's missed.
    6. **Agree what happens on a breach:** who's notified, how fast, and the fallback (for example, show the last good data with a banner).

    **Different users need different things.** Finance month-end close needs correctness and completeness more than speed; a fleet alert stream needs low latency. One pipeline can serve both only if each SLO is written down.

    ## Common mistakes

    - **Promising an SLA that depends on a partner file** without an SLA from the partner.
    - **Using averages,** which hide bad days.
    - **"SLA met, data wrong":** freshness without quality checks.
    - **Too many SLAs:** if everything is critical, nothing is.

    ## Interview answers

    - **"How would you define an SLA for a daily dashboard?"** "Start from when users need it, set an SLI like table completion time and an SLO like 'by 06:00 on 99% of days', check the buffer against upstream arrival times and past run durations, show freshness on the dashboard, alert before a breach, and agree the escalation."
    - **"SLI vs SLO vs SLA?"** "The SLI is the measurement, the SLO is the internal target, and the SLA is the promise to users with consequences."
  `),

  reliab: C(`
    > **In one line:** a reliable data platform **keeps producing correct data even when things fail**: machines die, networks blip, sources send bad data, code has bugs, and people make mistakes. **Fault tolerance** means surviving component failures. **Reliability engineering** means designing, measuring and practising so failures are rare, small, spotted quickly and recovered safely.

    ## Failure is normal

    At scale, something is always failing: a Spark worker is lost, a cloud machine is reclaimed, an API returns errors, a Kafka server restarts, a file arrives malformed, a bad deployment goes out. Reliable systems **expect** this and are designed to absorb it.

    ## The building blocks (each has its own topic)

    | Building block | Protects against |
    |---|---|
    | **Idempotent steps** | Duplicates from retries and re-runs |
    | **Retries with backoff and jitter** | Temporary failures |
    | **Checkpoints** (stream positions, job progress) | Losing progress in a crash |
    | **Replication** (storage, Kafka, databases) | Hardware failure |
    | **All-or-nothing commits; write-audit-publish** | Partial or bad results reaching users |
    | **Quarantine / dead-letter queues** | One bad record stopping everything, or vanishing |
    | **Schema checks and data contracts** | Upstream changes |
    | **Data quality gates** | Wrong data being published |
    | **Keeping raw (bronze) data** | Unrecoverable bugs, because you can replay |
    | **Backups and time travel** | Accidental deletes and corrupted data |
    | **Monitoring and alerting** | Slow detection |
    | **Runbooks and on-call** | Slow, inconsistent response |
    | **CI/CD with tests** | Bad deployments |
    | **Spare capacity and autoscaling** | Load spikes |
    | **Isolation** (separate clusters for separate workloads) | One workload starving another |

    ## Design for recovery, not just prevention

    You can't prevent every failure, so make recovery easy: keep raw bronze data you can replay, use time travel on curated tables, make jobs idempotent, write runbooks, and **test** your restores. **How fast you recover matters more than how rarely you fail.**

    **Change is the biggest risk.** Most incidents follow a deployment or an upstream change, so use CI tests, compare data outputs on pull requests, try changes on a subset first, and make rollback easy.

    ## Measuring reliability

    - **MTTD (mean time to detect):** how quickly you notice problems.
    - **MTTR (mean time to recover):** how quickly you fix them.
    - **Number of incidents**, and how often SLOs are met.
    - **Data downtime:** how long data was missing, wrong or stale.

    After each incident, hold a **blameless post-mortem**: a timeline, the root cause, contributing factors, and action items with owners, including a test so it can't happen silently again. (This matches the job description's "root cause and prevent recurrence".)

    ## Disaster recovery

    - **RPO (recovery point objective):** how much data you can afford to lose, for example 15 minutes.
    - **RTO (recovery time objective):** how long until the service is back, for example 4 hours.
    - **Options:** backups in another region, copying storage across regions, rebuilding infrastructure from code, and **documented, tested** restore procedures.

    ## Chaos testing

    Deliberately kill jobs halfway, inject bad records, and send duplicate and delayed messages, then check that the results are still correct. The Turbofan project's demo does exactly this, which makes it a strong interview story.

    ## Common mistakes

    - **Untested recovery:** backups that can't actually be restored; out-of-date runbooks.
    - **Correlated failures:** all copies in one zone, or everything depending on one shared service.
    - **Reliability by heroics:** only one person knows how to fix things.
    - **Cascading failures:** one slow upstream causes retries everywhere, which causes overload, which causes more failures.

    ## Interview answers

    - **"How do you make a pipeline fault tolerant?"** "Idempotent steps so re-runs are safe, retries with backoff for temporary errors, checkpoints, quarantine for bad records, quality gates before publishing, raw bronze data for replay, and monitoring with alerts. Then test it by breaking things on purpose."
    - **"Tell me about an incident you handled."** Use STAR: how it was detected, how you contained it, the root cause, the fix, and how you prevented it happening again.
    - **"RPO vs RTO?"** "RPO is how much data you can afford to lose; RTO is how long you can afford to be down."
  `),
};
