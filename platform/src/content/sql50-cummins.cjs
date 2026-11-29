// Cummins DE 1 interview patterns for "SQL in 50": each concept teaches the pattern, then a warm-up, then the
// exact question type asked. Tables: engine_shipments, service_logs, warranty_claims, raw_telemetry,
// part_failures, cycle_readings, stg_sales, dim_sales.
const { sql, learn } = require('./_h.cjs');
const c = (id, title, md, questions) => ({ id, title, md: learn(title, md).md, questions });

module.exports = [
  c('cu-antijoin', 'Cummins 1: LEFT JOIN anti-join, and ON vs WHERE', `
    **The pattern:** "find things that have **no** matching row in another table", e.g. engines that were never serviced, dealers with no claims. It's called an **anti-join**.

    ## How it works, step by step

    1. Start from the table whose rows you want to keep (**engine_shipments**).
    2. «LEFT JOIN» the other table (**service_logs**). LEFT JOIN keeps **every** engine. If an engine has no service log, the service_logs columns come back as **NULL** for that row.
    3. Keep only those rows: «WHERE s.log_id IS NULL». Check a column that can never be NULL in a real match, such as the primary key.

    «««sql
    SELECT e.engine_id
    FROM engine_shipments e
    LEFT JOIN service_logs s ON s.engine_id = e.engine_id
    WHERE s.log_id IS NULL;          -- no matching log at all
    »»»

    ## The famous trap: a condition in ON vs in WHERE

    - **A condition in ON** is used **while matching**. It decides which right-side rows count as a match. Left rows are **never removed**; they just get NULLs if nothing matches.
    - **A condition in WHERE** runs **after** the join and **removes rows** from the result.

    **Example:** you want every 2026 engine with its 2026 service logs, keeping engines that have none.
    - «LEFT JOIN service_logs s ON s.engine_id = e.engine_id AND s.service_date >= '2026-01-01'»: all engines stay. Logs from 2025 simply don't match.
    - «... ON s.engine_id = e.engine_id WHERE s.service_date >= '2026-01-01'»: engines with no 2026 log have NULL service_date. NULL >= '2026-01-01' is not true, so **those engines disappear**. Your LEFT JOIN has quietly become an INNER JOIN.

    **And IS NULL:** «WHERE s.log_id IS NULL» is the anti-join (it keeps engines with no match). Putting «s.log_id IS NULL» inside ON instead means "match only log rows whose ID is NULL". No such rows exist, so **every** engine is kept, each with NULLs. The query no longer finds the unserviced engines.

    **Interview sentence:** "Filters on the right table go in ON if I want to keep all left rows; in WHERE they remove the unmatched rows, which turns the LEFT JOIN into an INNER JOIN. Except IS NULL, which belongs in WHERE for an anti-join."

    **Other ways to write an anti-join:** «WHERE NOT EXISTS (SELECT 1 FROM service_logs s WHERE s.engine_id = e.engine_id)». Avoid NOT IN when the inner column can contain NULL: a single NULL makes NOT IN return nothing.
  `, [
    sql({ q: 'Warm-up: list **every** engine with its service dates, keeping engines that have no service (they show NULL). Return «engine_id, service_date», ordered by «engine_id», then «service_date».', tables: ['engine_shipments', 'service_logs'], solution: 'SELECT e.engine_id, s.service_date FROM engine_shipments e LEFT JOIN service_logs s ON s.engine_id = e.engine_id ORDER BY e.engine_id, s.service_date;', ordered: true, hint: 'LEFT JOIN from engine_shipments; unmatched engines get NULL service_date.' }),
    sql({ q: '**Interview question:** find all engines **shipped in 2026** that have **never** had a service log. Return «engine_id, model», ordered by «engine_id».', tables: ['engine_shipments', 'service_logs'], solution: "SELECT e.engine_id, e.model FROM engine_shipments e LEFT JOIN service_logs s ON s.engine_id = e.engine_id WHERE e.ship_date >= '2026-01-01' AND e.ship_date < '2027-01-01' AND s.log_id IS NULL ORDER BY e.engine_id;", ordered: true, hint: 'LEFT JOIN service_logs, then in WHERE: shipped in 2026 AND s.log_id IS NULL.' }),
    sql({ q: '**The ON vs WHERE twist:** return every engine shipped in 2026 with the **number of service logs it had in 2026** (0 if none). Return «engine_id, logs_2026», ordered by «engine_id». (Put the 2026 date filter for logs in the right place, or the zero-log engines will vanish.)', tables: ['engine_shipments', 'service_logs'], solution: "SELECT e.engine_id, COUNT(s.log_id) AS logs_2026 FROM engine_shipments e LEFT JOIN service_logs s ON s.engine_id = e.engine_id AND s.service_date >= '2026-01-01' WHERE e.ship_date >= '2026-01-01' AND e.ship_date < '2027-01-01' GROUP BY e.engine_id ORDER BY e.engine_id;", ordered: true, hint: "The log date filter goes in ON. COUNT(s.log_id) counts only real matches, so unmatched engines get 0." }),
  ]),

  c('cu-condagg', 'Cummins 2: conditional aggregation with HAVING', `
    **The pattern:** one row per group with **several different counts or sums side by side**, e.g. per plant: total claims, approved claims, approved cost, rejected claims.

    ## How it works

    Put a **CASE inside the aggregate**. The CASE decides, row by row, whether that row should count.
    «««sql
    SELECT plant_code,
           COUNT(*)                                              AS total_claims,
           SUM(CASE WHEN status = 'APPROVED' THEN 1 ELSE 0 END)  AS approved_claims,
           SUM(CASE WHEN status = 'APPROVED' THEN claim_cost ELSE 0 END) AS approved_cost
    FROM warranty_claims
    GROUP BY plant_code;
    »»»
    - «SUM(CASE WHEN ... THEN 1 ELSE 0 END)» **counts** the rows that meet a condition.
    - «SUM(CASE WHEN ... THEN claim_cost ELSE 0 END)» **sums** a value only for those rows.
    - «COUNT(CASE WHEN ... THEN 1 END)» also works: with no ELSE, the CASE gives NULL, and COUNT ignores NULLs.

    ## WHERE vs HAVING (the order matters)

    - **WHERE** filters **rows before** grouping. You can't use SUM or COUNT in WHERE.
    - **HAVING** filters **groups after** grouping, using aggregates: «HAVING SUM(CASE WHEN status = 'REJECTED' THEN 1 ELSE 0 END) > 10».
    - **Why not** «WHERE status = 'REJECTED'»? That would throw away the approved rows before grouping, so total and approved counts would be wrong.

    **Interview sentence:** "Conditional aggregation puts a CASE inside SUM or COUNT so I can compute several filtered metrics in one pass, and HAVING filters on aggregates after grouping."
  `, [
    sql({ q: 'Warm-up: per «plant_code», count **rejected** claims. Return «plant_code, rejected_claims», ordered by «plant_code».', tables: ['warranty_claims'], solution: "SELECT plant_code, SUM(CASE WHEN status = 'REJECTED' THEN 1 ELSE 0 END) AS rejected_claims FROM warranty_claims GROUP BY plant_code ORDER BY plant_code;", ordered: true }),
    sql({ q: "**Interview question:** one row per «plant_code» with **total claims**, **approved claim count** (status = 'APPROVED') and **total approved cost**, only for plants with **more than 10 rejected claims**. Return «plant_code, total_claims, approved_claims, approved_cost», ordered by «plant_code».", tables: ['warranty_claims'], solution: "SELECT plant_code, COUNT(*) AS total_claims, SUM(CASE WHEN status = 'APPROVED' THEN 1 ELSE 0 END) AS approved_claims, SUM(CASE WHEN status = 'APPROVED' THEN claim_cost ELSE 0 END) AS approved_cost FROM warranty_claims GROUP BY plant_code HAVING SUM(CASE WHEN status = 'REJECTED' THEN 1 ELSE 0 END) > 10 ORDER BY plant_code;", ordered: true, hint: 'CASE inside SUM for each metric; the "more than 10 rejected" filter goes in HAVING.' }),
  ]),

  c('cu-dedupe', 'Cummins 3: deduplicate with ROW_NUMBER (keep the latest)', `
    **The pattern:** raw data often has **duplicate rows** (network retries resend the same event). You must keep **exactly one row per key**, usually the latest.

    ## How ROW_NUMBER solves it

    «ROW_NUMBER() OVER (PARTITION BY key ORDER BY time DESC)» numbers the rows **inside each key**, starting at 1, in the order you choose:
    - **PARTITION BY event_id:** restart the numbering for each event_id (like GROUP BY, but rows are kept).
    - **ORDER BY event_ts DESC:** the newest row gets number 1.
    - Then keep only «rn = 1».

    «««sql
    WITH ranked AS (
      SELECT *,
             ROW_NUMBER() OVER (PARTITION BY event_id ORDER BY event_ts DESC) AS rn
      FROM raw_telemetry
    )
    SELECT event_id, engine_id, rpm, coolant_temp, event_ts
    FROM ranked
    WHERE rn = 1;
    »»»
    **Why a CTE?** You can't use a window function in WHERE directly, because WHERE runs before window functions. So you compute rn first, then filter in an outer query.

    ## Details interviewers poke at

    - **Exact duplicates** (same event_ts): ROW_NUMBER still picks just one. Add a tie-breaker (e.g. «ORDER BY event_ts DESC, row_id DESC») so the result is repeatable.
    - **Why not DISTINCT?** DISTINCT removes only rows that are identical in **every** column. Retries often differ slightly (a later timestamp, a re-read sensor value), so DISTINCT keeps both.
    - **Why not GROUP BY event_id with MAX(event_ts)?** That gives the latest time, but not the other columns from that same row.
    - **ROW_NUMBER vs RANK here:** RANK gives tied rows the same number, so two rows could both be 1. ROW_NUMBER always gives exactly one 1.
  `, [
    sql({ q: 'Warm-up: find the «event_id»s that appear **more than once**, with how many copies. Return «event_id, copies», ordered by «event_id».', tables: ['raw_telemetry'], solution: 'SELECT event_id, COUNT(*) AS copies FROM raw_telemetry GROUP BY event_id HAVING COUNT(*) > 1 ORDER BY event_id;', ordered: true }),
    sql({ q: '**Interview question:** use a CTE with «ROW_NUMBER()» to keep only the **latest record per «event_id»** (latest «event_ts»; if two copies have the same time, keep the higher «row_id»). Return «event_id, engine_id, rpm, coolant_temp, event_ts», ordered by «event_id».', tables: ['raw_telemetry'], solution: 'WITH ranked AS (SELECT event_id, engine_id, rpm, coolant_temp, event_ts, ROW_NUMBER() OVER (PARTITION BY event_id ORDER BY event_ts DESC, row_id DESC) AS rn FROM raw_telemetry) SELECT event_id, engine_id, rpm, coolant_temp, event_ts FROM ranked WHERE rn = 1 ORDER BY event_id;', ordered: true, hint: 'PARTITION BY event_id ORDER BY event_ts DESC, row_id DESC, then WHERE rn = 1 in the outer query.' }),
  ]),

  c('cu-topn', 'Cummins 4: top N per group with DENSE_RANK (ties included)', `
    **The pattern:** "top 2 per region", "highest 3 per plant", **including ties**.

    ## The three ranking functions, on the same data

    North region failure counts: P-10 = 40, P-11 = 40, P-12 = 25, P-13 = 10.

    | part | count | ROW_NUMBER | RANK | DENSE_RANK |
    |---|---|---|---|---|
    | P-10 | 40 | 1 | 1 | 1 |
    | P-11 | 40 | 2 | 1 | 1 |
    | P-12 | 25 | 3 | **3** | **2** |
    | P-13 | 10 | 4 | 4 | 3 |

    - **ROW_NUMBER:** always unique; ties broken arbitrarily. One of the tied parts would be cut off.
    - **RANK:** ties share a number, then it **skips** (1, 1, 3).
    - **DENSE_RANK:** ties share a number and it **doesn't skip** (1, 1, 2).

    "Top 2 including ties without skipping ranks" means **DENSE_RANK <= 2**: in North that's P-10, P-11 (both rank 1) and P-12 (rank 2).

    «««sql
    WITH ranked AS (
      SELECT region, part_code, failure_count,
             DENSE_RANK() OVER (PARTITION BY region ORDER BY failure_count DESC) AS rnk
      FROM part_failures
    )
    SELECT region, part_code, failure_count
    FROM ranked
    WHERE rnk <= 2;
    »»»
    **How to choose in an interview:** exactly N rows → ROW_NUMBER; ties share a place, gaps OK → RANK; "top N distinct values", no gaps → DENSE_RANK. Say which one and why.
  `, [
    sql({ q: 'Warm-up: show every row of «part_failures» with its **RANK** and **DENSE_RANK** within its region (highest «failure_count» first). Return «region, part_code, failure_count, rnk, dense_rnk», ordered by «region», then «failure_count» descending, then «part_code».', tables: ['part_failures'], solution: 'SELECT region, part_code, failure_count, RANK() OVER (PARTITION BY region ORDER BY failure_count DESC) AS rnk, DENSE_RANK() OVER (PARTITION BY region ORDER BY failure_count DESC) AS dense_rnk FROM part_failures ORDER BY region, failure_count DESC, part_code;', ordered: true }),
    sql({ q: '**Interview question:** find the **top 2 failing part codes per region**, including ties, without skipping ranks. Return «region, part_code, failure_count», ordered by «region», then «failure_count» descending, then «part_code».', tables: ['part_failures'], solution: 'WITH ranked AS (SELECT region, part_code, failure_count, DENSE_RANK() OVER (PARTITION BY region ORDER BY failure_count DESC) AS rnk FROM part_failures) SELECT region, part_code, failure_count FROM ranked WHERE rnk <= 2 ORDER BY region, failure_count DESC, part_code;', ordered: true, hint: 'DENSE_RANK per region by failure_count DESC, keep rnk <= 2.' }),
  ]),

  c('cu-lag', 'Cummins 5: row-to-row changes with LAG and LEAD', `
    **The pattern:** compare each row with the **previous** (or next) row of the same thing: temperature jump since the last cycle, days between services, change in price.

    ## How LAG works

    «LAG(column) OVER (PARTITION BY engine_id ORDER BY cycle_num)» returns the value of «column» from the **previous row of the same engine**, in cycle order.
    - **PARTITION BY engine_id:** don't compare engine 2's first cycle with engine 1's last cycle.
    - **ORDER BY cycle_num:** defines what "previous" means.
    - **The first row** of each engine has no previous row, so LAG gives **NULL**, and the difference is NULL too.
    - **LEAD** is the same but looks at the **next** row.

    «««sql
    SELECT engine_id, cycle_num, exhaust_temp,
           exhaust_temp - LAG(exhaust_temp) OVER (PARTITION BY engine_id ORDER BY cycle_num) AS temp_jump
    FROM cycle_readings;
    »»»

    ## Filtering on the result

    As with ROW_NUMBER, you can't filter on a window function in WHERE of the same query. Wrap it in a **CTE** and filter outside: «WHERE temp_jump > 20». Rows where temp_jump is NULL (first cycles) drop out automatically, because NULL > 20 isn't true.

    **Interview sentence:** "LAG with PARTITION BY the entity and ORDER BY time gives the previous value; I compute the difference in a CTE and filter it in the outer query."
  `, [
    sql({ q: 'Warm-up: for every reading, show the **previous cycle\'s** exhaust temperature for the same engine. Return «engine_id, cycle_num, exhaust_temp, prev_temp», ordered by «engine_id», «cycle_num».', tables: ['cycle_readings'], solution: 'SELECT engine_id, cycle_num, exhaust_temp, LAG(exhaust_temp) OVER (PARTITION BY engine_id ORDER BY cycle_num) AS prev_temp FROM cycle_readings ORDER BY engine_id, cycle_num;', ordered: true }),
    sql({ q: '**Interview question:** calculate the temperature difference from the previous cycle for each engine, and return only the cycles where the jump **exceeded 20°C**. Return «engine_id, cycle_num, exhaust_temp, temp_jump», ordered by «engine_id», «cycle_num».', tables: ['cycle_readings'], solution: 'WITH d AS (SELECT engine_id, cycle_num, exhaust_temp, exhaust_temp - LAG(exhaust_temp) OVER (PARTITION BY engine_id ORDER BY cycle_num) AS temp_jump FROM cycle_readings) SELECT engine_id, cycle_num, exhaust_temp, temp_jump FROM d WHERE temp_jump > 20 ORDER BY engine_id, cycle_num;', ordered: true, hint: 'Compute exhaust_temp - LAG(exhaust_temp) in a CTE, then WHERE temp_jump > 20 outside.' }),
  ]),

  c('cu-recon', 'Cummins 6: reconcile staging against the target', `
    **The pattern:** after loading data, prove it arrived correctly **before** anyone reports on it. Compare the **staging** table (what you just loaded) with the **target** table and list the problems.

    ## The checks, from simple to precise

    1. **Row counts:** «SELECT COUNT(*) FROM stg_sales» vs the same on the target. Quick, but equal counts can still hide wrong rows.
    2. **Totals:** compare «SUM(amount)» in both. This catches changed values but not which row.
    3. **Row by row (what interviewers want):** LEFT JOIN staging to the target on the key and classify every row.

    «««sql
    SELECT s.sale_id,
           CASE WHEN d.sale_id IS NULL THEN 'MISSING_IN_TARGET'
                ELSE 'AMOUNT_MISMATCH' END AS issue
    FROM stg_sales s
    LEFT JOIN dim_sales d ON d.sale_id = s.sale_id
    WHERE d.sale_id IS NULL            -- not in target at all
       OR d.amount <> s.amount;        -- present, but different
    »»»
    - **Missing:** the LEFT JOIN gives NULL target columns (the anti-join from Cummins 1).
    - **Mismatch:** both exist, but the amounts differ.
    - **NULL care:** «d.amount <> s.amount» is not true when one side is NULL. If amounts can be NULL, also check «(d.amount IS NULL) <> (s.amount IS NULL)», or compare with the null-safe «NOT (d.amount <=> s.amount)» in MySQL.
    - **The other direction:** rows in the target but **not** in staging (extra rows) need the reverse LEFT JOIN. Mention it in interviews.
    - **Alternative:** «SELECT sale_id, amount FROM stg_sales EXCEPT SELECT sale_id, amount FROM dim_sales» lists rows that are missing or different, but doesn't say which.

    **Interview sentence:** "I reconcile with counts and totals for a quick check, then a LEFT JOIN on the key to list rows missing in the target or with mismatched values, and I fail the load or alert if any are found."
  `, [
    sql({ q: 'Warm-up: compare **row counts and total amount** of «stg_sales» and «dim_sales» in one result. Return «source, row_count, total_amount» with one row per table (source = «stg» or «target»), ordered by «source».', tables: ['stg_sales', 'dim_sales'], solution: "SELECT 'stg' AS source, COUNT(*) AS row_count, SUM(amount) AS total_amount FROM stg_sales UNION ALL SELECT 'target', COUNT(*), SUM(amount) FROM dim_sales ORDER BY source;", ordered: true, hint: 'Two aggregate queries stacked with UNION ALL.' }),
    sql({ q: "**Interview question:** find «sale_id»s present in staging that are either **missing in the target** or have a **mismatched amount**. Return «sale_id, issue» where issue is «'MISSING_IN_TARGET'» or «'AMOUNT_MISMATCH'», ordered by «sale_id».", tables: ['stg_sales', 'dim_sales'], solution: "SELECT s.sale_id, CASE WHEN d.sale_id IS NULL THEN 'MISSING_IN_TARGET' ELSE 'AMOUNT_MISMATCH' END AS issue FROM stg_sales s LEFT JOIN dim_sales d ON d.sale_id = s.sale_id WHERE d.sale_id IS NULL OR d.amount <> s.amount ORDER BY s.sale_id;", ordered: true, hint: 'LEFT JOIN dim_sales on sale_id; WHERE target key IS NULL OR amounts differ; CASE to label.' }),
  ]),
];
