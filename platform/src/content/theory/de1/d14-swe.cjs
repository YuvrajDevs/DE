const { T } = require('../_t.cjs');
const C = md => ({ ...T(md), level: 'core' });

module.exports = {
  sdlc: C(`
    > **In one line:** the **SDLC (software development life cycle)** is the sequence every piece of software goes through: **plan and gather requirements → design → build → test → deploy → operate and maintain**. Data pipelines follow the same cycle, and the JD asks you to apply it to data work.

    ## Each stage, for a data pipeline

    1. **Requirements:** what does the business need? For example: "Quality engineers need daily failure rates by engine model by 7 a.m." Write down the grain, the definitions, the freshness target and who'll use it.
    2. **Design:** sources, the data model (facts and dimensions), the layers (bronze, silver, gold), the tools, how it's loaded (full or incremental), quality checks and security.
    3. **Build:** write the pipeline code in Git branches, following team standards.
    4. **Test:** unit tests for transformation logic, data quality checks, and comparing results with the source (reconciliation).
    5. **Deploy:** move it through **dev → test → prod** with a CI/CD pipeline, not by copying notebooks by hand.
    6. **Operate and maintain:** monitor runs, handle failures, fix bugs, and improve performance and cost.

    ## Models of working

    - **Waterfall:** each stage is finished completely before the next starts. Predictable, but slow to react to change. *Problem for data work:* requirements often only become clear once users see real data.
    - **Agile:** work in short cycles, delivering a small working piece each time and adjusting based on feedback. Most data teams work this way.

    ## Why it matters for data engineers

    The JD says "applies SDLC to data solutions". Pipelines are software: they need version control, reviews, testing, environments and monitoring just like an application. Untested pipelines that someone edits directly in prod are the source of most data incidents.

    ## Interview answers

    - **"Walk me through the SDLC for a data pipeline."** "Gather requirements (grain, definitions, freshness), design the model and the flow, build it in Git, test the logic and data quality, deploy through dev, test and prod with CI/CD, then monitor and maintain it."
    - **"Why do environments (dev, test, prod) matter?"** "So changes are developed and tested on safe copies before they can affect the data the business relies on."
  `),

  agile: C(`
    > **In one line:** **Agile** is a way of working in short cycles (usually **2-week sprints**), delivering small working pieces, getting feedback and adjusting. **Scrum** is the most common Agile method, with fixed roles, meetings and a **backlog** of prioritised work. **Kanban** is a lighter version based on a board and limits on work in progress.

    ## Scrum in plain words

    - **Product backlog:** the prioritised to-do list of everything the team might build, written as **user stories**.
    - **User story:** a small piece of value from a user's point of view: "As a quality engineer, I want daily failure rates by engine model, so I can spot problems early." It comes with **acceptance criteria**, the conditions that prove it's done.
    - **Sprint:** a fixed period (usually two weeks) in which the team commits to finishing a set of stories.
    - **Story points:** a relative estimate of effort or complexity (1, 2, 3, 5, 8...), not hours.

    ## The meetings (ceremonies)

    | Meeting | Purpose |
    |---|---|
    | **Sprint planning** | Choose which stories to do this sprint and break them into tasks |
    | **Daily stand-up** (15 minutes) | What I did yesterday, what I'll do today, what's blocking me |
    | **Sprint review / demo** | Show finished work to stakeholders and get feedback |
    | **Retrospective** | What went well, what didn't, what we'll change |
    | **Backlog refinement** | Clarify and estimate upcoming stories |

    ## The roles

    - **Product owner:** decides priorities and what "done" means for users.
    - **Scrum master:** helps the team follow the process and removes blockers.
    - **Development team:** engineers (including data engineers) who build the work.

    ## Definition of done for a data story

    The code is reviewed and merged, tests and quality checks pass, it's deployed to prod through CI/CD, the table is documented in the catalog with an owner, monitoring and alerts are set, and the user has accepted it.

    ## Kanban

    Work items move across a board (To do → In progress → Review → Done) with a **limit on how many can be in progress** at once. It suits teams with lots of unplanned work, like support and operations.

    ## Interview answers

    - **"How have you worked in Agile?"** Describe sprints, stand-ups and how you broke a project into stories. Your own project counts: "I planned it as a backlog of small features and delivered them one at a time."
    - **"Write a user story for a data request."** "As a warranty analyst, I want claims by dealer refreshed daily, so I can track approval rates. Acceptance: matches CRM totals, refreshed by 7 a.m., documented in the catalog."
  `),

  devops: C(`
    > **In one line:** **DevOps** means the people who build software also own deploying and running it, using automation. **CI/CD** is its core practice: **Continuous Integration** automatically tests every code change, and **Continuous Delivery/Deployment** automatically releases tested changes to environments. Applying this to data work is often called **DataOps**.

    ## CI: continuous integration

    Every time someone opens a pull request, an automated pipeline:
    - checks the code style (linting, e.g. with ruff or flake8);
    - runs **unit tests** of transformation logic (pytest);
    - validates configuration and SQL;
    - sometimes runs the pipeline on a small sample dataset.

    If any step fails, the change can't be merged. *Why?* Bugs are caught minutes after they're written, before they reach shared data.

    ## CD: continuous delivery / deployment

    After merging, the pipeline **deploys automatically** to the test environment, runs integration tests, then deploys to prod (automatically, or after an approval click).
    - **Tools:** Azure DevOps Pipelines or GitHub Actions run the steps; **Databricks Asset Bundles** or Terraform describe what to deploy.
    - **What gets deployed:** notebooks and Python code, job definitions, table schema changes, permissions.

    ## Why manual deployment is risky

    Copying notebooks into prod by hand means:
    - nobody knows exactly what's running;
    - steps get forgotten;
    - you can't easily roll back;
    - and test and prod slowly drift apart.

    ## DataOps extras

    - **Data quality tests** run in the pipeline, not just code tests.
    - **Schema changes** are deployed as versioned migrations.
    - **Monitoring and alerting** on data freshness and quality, not just job failure.
    - **Rollback** using Delta time travel, or redeploying the previous version.

    ## Interview answers

    - **"What is CI/CD and how would you apply it to Databricks?"** "CI runs linting and unit tests on every pull request. CD deploys merged code with Asset Bundles through Azure DevOps or GitHub Actions to dev, then test, then prod with an approval, so prod only ever runs reviewed, tested code."
    - **"What is DevOps?"** "A culture and set of practices where the team that builds software also deploys and runs it, relying on automation, CI/CD and monitoring to release often and safely."
  `),

  git: C(`
    > **In one line:** **Git** is a version control system: it records every change to code, lets many people work in parallel on **branches**, and merges their work through **pull requests** that are reviewed before going into the main code.

    ## The everyday commands

    | Command | What it does |
    |---|---|
    | git clone url | Copy a repository to your machine |
    | git checkout -b feature/claims-dedup | Create a new branch and switch to it |
    | git status | See what has changed |
    | git add file | Stage changes for the next commit |
    | git commit -m "Deduplicate claims by claim_id" | Save a snapshot with a message |
    | git pull | Get the latest changes from the remote |
    | git push | Send your commits to the remote |
    | git merge main | Bring changes from main into your branch |
    | git log | See the history |

    ## The normal workflow (feature branch flow)

    1. Pull the latest **main**.
    2. Create a branch for your task.
    3. Make small commits with clear messages.
    4. Push the branch and open a **pull request (PR)**.
    5. CI runs tests; a teammate **reviews** the code and comments.
    6. Fix comments, then **merge** into main; CD deploys it.

    ## Words to know

    - **Merge conflict:** two people changed the same lines. Git can't decide which to keep, so you edit the file to combine them, then commit.
    - **Merge vs rebase:**
      - *merge* joins two branches with a merge commit, keeping history exactly as it happened;
      - *rebase* replays your commits on top of the latest main, giving a straight line of history.
      - Never rebase a branch others are already using.
    - **Revert:** creates a new commit that undoes an earlier one. This is the safe way to undo something already shared.
    - **.gitignore:** files Git should never track, like secrets, data files and local settings.

    ## Data engineering habits

    - Never commit passwords or keys; use Key Vault.
    - Don't commit data files; commit code and configuration.
    - In Databricks, connect notebooks to Git with **Git folders (Repos)**, so notebooks are reviewed like any other code.

    ## Interview answers

    - **"How do you resolve a merge conflict?"** "Pull the latest main into my branch, open the conflicting files, decide how to combine both changes, test, then commit the resolution."
    - **"Merge vs rebase?"** "Merge keeps the full history with a merge commit; rebase rewrites my commits on top of main for a cleaner line. I rebase only my own unshared branches."
  `),

  testing: C(`
    > **In one line:** testing data pipelines means checking both the **code** (does the transformation logic do what it should?) and the **data** (is what came out complete, valid and consistent?). The main kinds are **unit tests, integration tests, data quality tests, reconciliation and regression tests**.

    ## The kinds of tests

    | Test | What it checks | Example |
    |---|---|---|
    | **Unit test** | One function, with small, made-up input | Does clean_phone("+91 98765-43210") return "9876543210"? |
    | **Integration test** | Several parts working together | Bronze to silver run on a sample file produces the expected table |
    | **Data quality test** | Rules about the real data | claim_id is unique and not null; amount ≥ 0; every dealer_id exists in dim_dealer |
    | **Reconciliation** | Output matches the source | Count and total claim amount in silver equal those in the CRM for the same day |
    | **Regression test** | A change didn't break earlier results | Compare the new version's output to the old one on the same input |
    | **Performance test** | It runs fast enough at real volume | The job finishes in under 30 minutes on a full day of data |

    ## A unit test example (pytest with plain Python)

    «««python
    def approval_rate(approved, submitted):
        if submitted == 0:
            return 0.0
        return round(approved / submitted, 3)

    def test_approval_rate_normal():
        assert approval_rate(45, 60) == 0.75

    def test_approval_rate_no_claims():
        assert approval_rate(0, 0) == 0.0
    »»»
    The second test covers an **edge case**: dividing by zero would otherwise crash.

    ## Edge cases to always think about

    - empty input;
    - null values;
    - duplicates;
    - late or out-of-order records;
    - a value of zero;
    - very large numbers;
    - new categories that weren't in the data before;
    - time zones and date boundaries.

    ## Interview answers

    - **"How do you test a data pipeline?"** "Unit tests on transformation functions with small fixed inputs, integration tests on a sample, data quality checks on keys, nulls, ranges and references, reconciliation against the source, and comparing outputs before and after a change."
    - **"What is reconciliation?"** "Comparing counts and totals between the source and the target to prove no data was lost or duplicated."
  `),

  rca: C(`
    > **In one line:** **root cause analysis (RCA)** means finding the **real underlying reason** a problem happened, not just the visible symptom, then fixing it so it doesn't happen again. Common methods are the **5 Whys** and the **fishbone diagram**. The JD mentions problem solving and RCA directly.

    ## The steps

    1. **Describe the problem precisely:** what is wrong, since when, and who is affected. "The claims dashboard shows 30% fewer claims for 28 November."
    2. **Contain it:** limit the damage first. Warn users, pause the downstream refresh, or roll back the table with time travel.
    3. **Gather evidence:** job logs, row counts at each layer, recent code changes, source system changes.
    4. **Find the root cause**, using the 5 Whys (below).
    5. **Fix the root cause** and backfill the affected data.
    6. **Prevent it happening again:** add a test, a check or an alert.
    7. **Write it up** in a short blameless postmortem: what happened, the impact, the cause, the fix, and the follow-up actions.

    ## The 5 Whys, worked example

    1. *Why were claims missing?* The silver table had fewer rows for 28 November.
    2. *Why?* The bronze-to-silver job filtered out 30% of the rows as invalid.
    3. *Why were they invalid?* Their dealer_id didn't match any dealer in dim_dealer.
    4. *Why not?* 40 new dealers were added in the CRM, but the dealer dimension loads weekly.
    5. *Why weekly?* It was set up years ago, when dealers rarely changed.

    **Root cause:** the dealer dimension refresh was too infrequent for current business. **Fix:** load dealers daily before claims, and let unknown dealers go to an "unknown member" row instead of dropping the claims. **Prevention:** add an alert when the share of rows rejected for unknown dealers jumps above normal.

    ## Fishbone (Ishikawa) diagram

    A way to brainstorm possible causes by category: **people, process, technology, data, environment**. It's useful when the cause isn't obvious and several teams are involved.

    ## Interview answers

    - **"Tell me about a time you found the root cause of a problem."** Use the STAR format (situation, task, action, result) and your own project if you don't have job experience: what broke, how you investigated, what the real cause was, what you changed to stop it repeating.
    - **"A dashboard number looks wrong. What do you do?"** "Confirm and scope the problem, trace it back layer by layer (gold, silver, bronze, source) comparing counts, check recent code and source changes, fix the cause, backfill, add a check so it's caught automatically next time, and tell users."
  `),

  monitoring: C(`
    > **In one line:** **monitoring** watches pipelines and data so problems are found **before users find them**. It covers job health (did it run, did it fail, how long did it take), **data health** (freshness, volume, quality) and cost, with **alerts** sent to the right owner. **Observability** means having enough logs, metrics and lineage to understand *why* something broke.

    ## What to monitor

    | Area | Examples |
    |---|---|
    | **Job health** | Success or failure, duration, retries, queue time |
    | **Freshness** | When was the table last updated? Is it later than its SLA? |
    | **Volume** | Rows loaded today compared with a normal day (a sudden drop or jump is suspicious) |
    | **Quality** | Results of checks: nulls, duplicates, invalid values, broken references |
    | **Schema** | New, removed or retyped columns at the source |
    | **Resources and cost** | Cluster usage, memory errors, spend per job |

    ## Logs, metrics and alerts

    - **Logs:** what happened, step by step, written by the code. Log the start and end of each step, row counts, the run ID and errors with enough context. Never log secrets or personal data.
    - **Metrics:** numbers over time (duration, rows, failure count), shown on dashboards.
    - **Alerts:** a message (email, Teams, PagerDuty) when a metric crosses a threshold. Every alert needs an **owner** and should be **actionable**. An alert nobody can act on just trains people to ignore alerts.

    ## SLA, SLO, SLI (plain words)

    - **SLI (indicator):** what you measure, e.g. "time the gold table finished loading".
    - **SLO (objective):** your target, e.g. "ready by 7:00 a.m. on 99% of days".
    - **SLA (agreement):** the promise made to users, often with consequences if missed.

    ## Tools

    Databricks job alerts and run history, Lakehouse Monitoring, Azure Monitor and Log Analytics, Data Factory monitoring, and quality-check results tables shown in a dashboard.

    ## Interview answers

    - **"How would you monitor a daily pipeline?"** "Alerts on job failure and on duration far above normal; freshness checks against the SLA; row counts compared with history; quality check results stored and alerted by severity; and a dashboard showing all of it, with a named owner for each alert."
    - **"Monitoring vs observability?"** "Monitoring tells you something is wrong. Observability (logs, metrics, lineage) lets you understand why."
  `),

  requirements: C(`
    > **In one line:** **requirements gathering** means finding out exactly **what the business needs and why** before building: the question they want answered, the definitions, the level of detail, how fresh it must be, who uses it and how. The JD stresses working with stakeholders, and most failed data projects fail here, not in the code.

    ## Questions to ask a stakeholder

    - **Purpose:** what decision will this help you make?
    - **Metrics and definitions:** what exactly counts as a "failure" or an "approved claim"? Which date: the failure date or the claim date?
    - **Grain:** do you need one row per claim, per day, or per month?
    - **Dimensions:** how will you slice it? By engine model, plant, dealer, region?
    - **Freshness:** daily by 7 a.m.? Hourly? Is real time actually needed?
    - **History:** how far back? Do you need to see how things looked in the past (slowly changing dimensions)?
    - **Users and access:** who'll use it, and is any of the data sensitive?
    - **Delivery:** a Power BI dashboard, a table for analysts, a file for a partner, an API?
    - **Success:** how will we know it's correct? Which existing report should it match?

    ## Functional vs non-functional requirements

    - **Functional:** what it does, e.g. "show the monthly failure rate by engine model and plant".
    - **Non-functional:** how well it does it: freshness, performance, availability, security, retention, cost.

    ## Good habits

    - **Write it down** and get the stakeholder to confirm it, as a short spec or as user stories with acceptance criteria.
    - **Show something early:** a sample table or a quick prototype often reveals misunderstandings that a meeting wouldn't.
    - **Agree definitions with the data owner,** then record them in the catalog or the semantic model.
    - **Ask "why" when asked for real time:** often daily data is enough and costs far less.

    ## Interview answers

    - **"A manager asks for 'a warranty dashboard'. What do you do?"** "Ask what decisions it supports, which metrics and exact definitions, the grain and slicing, how fresh it must be, who uses it and how we'll verify it. Then write it up, agree it, and show an early prototype."
    - **"Functional vs non-functional requirements?"** "Functional is what the system does. Non-functional is how well: speed, freshness, reliability, security, cost."
  `),

  docs: C(`
    > **In one line:** documentation explains **what a dataset or pipeline is, how it works and how to use or fix it**, so others (and future you) don't have to guess. For data, the key pieces are **catalog descriptions, data dictionaries, pipeline READMEs, runbooks** and **architecture diagrams**, and the best documentation lives **next to the code** so it stays current.

    ## What to document

    | Document | Contents |
    |---|---|
    | **Table and column descriptions** (catalog, dbt YAML) | What one row means (grain), what each column means, units, owner |
    | **Data dictionary** | All fields in a dataset, with types, allowed values and examples |
    | **Pipeline README** | What the pipeline does, sources and outputs, schedule, how to run and test it locally |
    | **Runbook** | What to do when it fails: common errors and fixes, how to rerun or backfill, who to contact |
    | **Architecture diagram** | How the systems and layers connect |
    | **Decision records** | Why an important design choice was made (e.g. why we chose incremental MERGE over full reload) |

    ## Good habits

    - **Keep it short and current.** A one-page runbook that's correct beats a 40-page document that's out of date.
    - **Write for the reader:** analysts need meaning and examples; on-call engineers need step-by-step fixes.
    - **Make documentation part of "done"** for every story.
    - **Store it with the code** (README files, YAML descriptions, table comments), so it's reviewed and versioned along with changes.

    ## Interview answer

    - **"How do you document a pipeline?"** "Catalog descriptions with grain and owner for each table, column descriptions in code, a README for how it works and how to run it, a runbook for failures and backfills, and a simple architecture diagram."
  `),

  qametrics: C(`
    > **In one line:** **quality and delivery metrics (KPIs)** are numbers that show whether the data platform is **reliable, correct and improving**: on-time delivery, data quality pass rates, incident counts, time to detect and fix, test coverage and cost. The JD mentions "quality assurance metrics and KPIs".

    ## Useful metrics, grouped

    **Reliability**
    - **SLA met %:** share of days each key table was ready on time.
    - **Pipeline success rate:** successful runs divided by all runs.
    - **Incidents per month,** split by severity.

    **Data quality**
    - **Quality check pass rate.**
    - **Share of critical datasets that have quality checks.**
    - **Rows quarantined or rejected,** as a trend over time.

    **Speed of response**
    - **MTTD (mean time to detect):** how long until we notice a problem.
    - **MTTR (mean time to resolve / recover):** how long until it's fixed.

    **Engineering health**
    - **Test coverage** of transformation code.
    - **Failed deployment rate.**
    - **How often we deploy.**

    **Usage and value**
    - Active users of each data product, and how many dashboards use it.

    **Cost**
    - Spend per pipeline or per data product, and its trend.

    ## Using KPIs well

    - **Pick a few that matter** to users: on-time delivery and correctness usually come first.
    - **Show trends,** not just one number, and review them regularly (for example in monthly reviews or retrospectives).
    - **Act on them:** a falling SLA % should lead to fixing the slowest or most fragile pipelines.

    ## Interview answer

    - **"How would you measure the quality of a data platform?"** "SLA met %, pipeline success rate, quality check pass rate and coverage of critical datasets, incident counts with time to detect and resolve, plus usage and cost per data product, reviewed as trends."
  `),
};
