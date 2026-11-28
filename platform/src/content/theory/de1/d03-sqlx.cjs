const { T } = require('../_t.cjs');
const C = md => ({ ...T(md), level: 'core' });

module.exports = {
  sqlorder: C(`
    > **In one line:** you write SQL starting with SELECT, but the database **processes it in a different order**, starting with FROM. Knowing that order explains most SQL errors, such as why you can't use an alias in WHERE or a COUNT in WHERE.

    ## The order SQL is processed in

    | Step | Clause | What happens |
    |---|---|---|
    | 1 | FROM and JOIN | Pick the tables and join them |
    | 2 | WHERE | Filter **individual rows** |
    | 3 | GROUP BY | Put rows into groups |
    | 4 | HAVING | Filter **groups** (can use COUNT, SUM, …) |
    | 5 | Window functions | Calculate values like ROW_NUMBER over the remaining rows |
    | 6 | SELECT | Choose the output columns and create aliases |
    | 7 | DISTINCT | Remove duplicate output rows |
    | 8 | ORDER BY | Sort the result |
    | 9 | LIMIT | Keep the first N rows |

    ## What this order explains

    - **Why WHERE COUNT(*) > 1 fails.** WHERE runs at step 2, but counting per group only happens at step 3. Use **HAVING** for conditions on aggregates.
    - **Why you can't use a SELECT alias in WHERE.** The alias is created at step 6, after WHERE has already run. You *can* use it in ORDER BY (step 8). Some databases are lenient about this, but don't rely on it.
    - **Why you can't filter on ROW_NUMBER() in WHERE.** Window functions run at step 5, after WHERE. Put the query in a subquery or CTE and filter outside it, or use **QUALIFY**, which Databricks, Snowflake and BigQuery support:
    «««sql
    SELECT * FROM claims
    QUALIFY ROW_NUMBER() OVER (PARTITION BY dealer_id ORDER BY amount DESC) = 1;
    »»»
    - **Why LIMIT without ORDER BY gives random results.** Without a sort, the database returns whichever rows it finds first, which can change from run to run.

    ## The most-tested trap: ON vs WHERE in a LEFT JOIN

    For an INNER JOIN, putting a condition in ON or in WHERE gives the same result. **For a LEFT JOIN it doesn't.**

    «««sql
    -- Keeps EVERY dealer; claims that aren't Approved just show as NULL
    SELECT d.dealer_id, c.claim_id
    FROM dealers d
    LEFT JOIN claims c ON c.dealer_id = d.dealer_id AND c.status = 'Approved';

    -- Dealers with no approved claims DISAPPEAR
    SELECT d.dealer_id, c.claim_id
    FROM dealers d
    LEFT JOIN claims c ON c.dealer_id = d.dealer_id
    WHERE c.status = 'Approved';
    »»»

    **Why the second one loses dealers:** the LEFT JOIN keeps dealers without claims and fills the claim columns with NULL. Then WHERE c.status = 'Approved' runs, and NULL isn't 'Approved', so those dealers are filtered out. The LEFT JOIN has effectively become an INNER JOIN.

    **Rule:** conditions on the optional (right-hand) table go in **ON**.

    ## Written order vs real execution

    The steps above define what the query **means**. The database's optimiser is free to run it differently, as long as the result is the same. For example, it filters early so it reads less data (**predicate pushdown**), and reads only the columns you use (**column pruning**). *That's why SELECT * is costly on wide tables: it stops the database from skipping columns.*

    ## Common mistakes

    - **UNION vs UNION ALL.** UNION removes duplicates, which takes extra work and can delete legitimate duplicate rows. UNION ALL just stacks the results. Use UNION ALL unless you really want duplicates removed.
    - **GROUP BY 1, 2** (grouping by column position) breaks if someone reorders the columns. Use column names in production code.
    - **ORDER BY inside a subquery** isn't guaranteed to survive. Only the final ORDER BY counts.

    ## Interview answers

    - **"What is the logical order of a SQL query?"** "FROM and JOIN, then WHERE, GROUP BY, HAVING, window functions, SELECT, DISTINCT, ORDER BY, LIMIT. That's why you can't use a SELECT alias or an aggregate in WHERE."
    - **"Why did my LEFT JOIN lose rows?"** "A WHERE condition on the right table removes the NULL rows the LEFT JOIN added, so it behaves like an INNER JOIN. Move the condition into ON."
    - **"WHERE vs HAVING?"** "WHERE filters rows before grouping. HAVING filters groups after aggregation, so it can use COUNT or SUM."
  `),

  nulls: C(`
    > **In one line:** NULL means **"unknown" or "missing"**, not zero and not empty text. Any comparison with NULL gives **unknown** instead of true or false, and filters only keep rows where the condition is **true**. That's how NULLs silently remove rows from filters and joins.

    ## Why NULL behaves strangely

    If a claim's status is NULL (unknown), is it equal to 'Approved'? We don't know. So SQL answers **UNKNOWN**. This is called **three-valued logic**: TRUE, FALSE and UNKNOWN.

    - NULL = NULL is **unknown**, not true. *Why?* Two unknown values might or might not be the same.
    - NULL <> 5 is also **unknown**.
    - That's why you must write **IS NULL** and **IS NOT NULL**, never = NULL.

    ## The WHERE trap

    **WHERE keeps only rows where the condition is TRUE.** UNKNOWN rows are dropped, just like FALSE rows.

    «««sql
    SELECT * FROM claims WHERE status <> 'Rejected';
    »»»
    You'd expect every claim that isn't rejected. But claims whose status is NULL (not yet decided) **disappear**, because NULL <> 'Rejected' is unknown, not true.

    **Fix:**
    «««sql
    WHERE status <> 'Rejected' OR status IS NULL
    -- or: WHERE COALESCE(status, 'Pending') <> 'Rejected'
    »»»

    ## The NOT IN trap (very common in interviews)

    «««sql
    SELECT * FROM dealers
    WHERE dealer_id NOT IN (SELECT dealer_id FROM blocked_dealers);
    »»»
    If blocked_dealers contains even **one NULL** dealer_id, this returns **zero rows**.

    **Why?** NOT IN (2, 3, NULL) means "x <> 2 AND x <> 3 AND x <> NULL". The last part is always unknown, so the whole condition is never true.

    **Fix:** use **NOT EXISTS**, which handles NULLs safely:
    «««sql
    SELECT * FROM dealers d
    WHERE NOT EXISTS (SELECT 1 FROM blocked_dealers b WHERE b.dealer_id = d.dealer_id);
    »»»

    ## NULLs in aggregates

    | Function | What it does with NULL |
    |---|---|
    | COUNT(*) | Counts every row, NULLs included |
    | COUNT(column) | Counts only non-NULL values |
    | SUM, AVG, MIN, MAX | Ignore NULLs |
    | SUM over no values | Returns **NULL**, not 0 |

    **Example:** five claims with approved_amount values 100, 200, NULL, NULL, 300.
    - COUNT(*) = 5, but COUNT(approved_amount) = 3.
    - AVG(approved_amount) = 600 / 3 = **200**. It averages only the decided claims.
    - If pending claims should count as 0, use AVG(COALESCE(approved_amount, 0)) = 600 / 5 = **120**.

    Which is right is a **business decision**. In an interview, say so.

    **Tip:** dashboards showing a blank total should use COALESCE(SUM(x), 0).

    ## NULLs in joins and grouping

    - **Joins never match NULL keys.** A claim with a NULL dealer_id disappears from an INNER JOIN. This is a common cause of "missing rows".
    - **GROUP BY and DISTINCT treat all NULLs as one group.** You get one "NULL" group in the result.
    - **Sorting:** some databases put NULLs first and others last. Use NULLS FIRST or NULLS LAST to be explicit.

    ## Useful functions

    - **COALESCE(a, b, c):** returns the first value that isn't NULL. Example: COALESCE(phone, 'unknown').
    - **NULLIF(a, b):** returns NULL if a equals b. Used to avoid dividing by zero: x / NULLIF(y, 0) gives NULL instead of an error.
    - **Arithmetic with NULL gives NULL:** 5 + NULL = NULL.

    ## Design advice

    - Write down what NULL means for each column: unknown, not applicable, or "hasn't happened yet".
    - **Don't use fake values** like -999 or 1900-01-01 instead of NULL. They look like real data, pass filters, and corrupt averages.

    ## Interview answers

    - **"Why does NOT IN return no rows?"** "If the subquery contains a NULL, every comparison with it is unknown, so no row qualifies. I use NOT EXISTS instead."
    - **"COUNT(*) vs COUNT(column)?"** "COUNT(*) counts all rows. COUNT(column) counts only rows where that column isn't NULL."
    - **"Why did my filter drop rows?"** "Comparisons with NULL are unknown, and WHERE only keeps true rows. I handle NULL explicitly with IS NULL or COALESCE."
  `),

  joinsdeep: C(`
    > **In one line:** a join combines rows from two tables that match a condition. The key thing to understand is that **a join can multiply rows**: if one row matches three rows on the other side, it appears three times. That's the most common cause of "my totals doubled".

    ## The join types

    | Join | Returns |
    |---|---|
    | INNER JOIN | Only rows that match on both sides |
    | LEFT JOIN | All rows from the left table; right-side columns are NULL where nothing matched |
    | RIGHT JOIN | The mirror of LEFT (usually rewritten as a LEFT JOIN) |
    | FULL OUTER JOIN | All rows from both sides, with NULLs where there's no match |
    | CROSS JOIN | Every row paired with every row (3 rows × 4 rows = 12 rows) |
    | Self join | A table joined to itself, e.g. employees to their managers |

    Two more you should know by name:
    - **Semi join** (EXISTS / IN): "dealers that **have** at least one claim". Each dealer appears **once**, however many claims it has.
    - **Anti join** (NOT EXISTS): "dealers that have **no** claims".

    ## Fan-out: why joins multiply rows

    Think about how many rows can match:
    - **Many-to-one** (each claim has one dealer): joining claims to dealers **keeps** the number of claim rows. This is the safe direction.
    - **One-to-many** (one order has many order lines): joining orders to lines **repeats each order** once per line.

    **Example of the bug:**
    - Order 1001 has a total of ₹1,000 and 5 order lines.
    - You join orders to order_lines and then SUM(order_total).
    - Order 1001 now appears 5 times, so it adds ₹5,000 instead of ₹1,000.

    This is called **fan-out**.

    **How to detect it:** compare the row count before and after the join. Check that the key you join on is unique on the other side (COUNT(*) = COUNT(DISTINCT key)).

    **How to fix it:** **aggregate the "many" side first**, down to one row per key, then join. Or use EXISTS if you only need to know whether a match exists.

    **Warning sign:** if someone added DISTINCT to "fix" a query, there's probably a fan-out underneath. COUNT(DISTINCT order_id) fixes the count, but not the sums.

    ## Quick question interviewers love

    *Table A has 4 rows and table B has 5 rows. How many rows does A INNER JOIN B return?*
    **Answer:** anything from **0** (nothing matches) to **20** (every row matches every row). It depends on how many matches each key has.

    ## How databases perform joins (one level deeper)

    - **Nested loop:** for each row on one side, look up matches on the other. Fast when one side is tiny or there's an index.
    - **Hash join:** build a lookup table (hash table) from the smaller table, then scan the bigger table and look up each row. Good for large, unsorted tables.
    - **Sort-merge join:** sort both tables by the key, then walk through them together. Good when both are very large.

    **In Spark, with data spread over many machines:**
    - **Broadcast join:** if one table is small (a dimension), Spark sends a copy of it to every machine, so the big table doesn't have to move. *This is the fastest option for big fact + small dimension.*
    - **Shuffle join:** if both are big, Spark moves both tables so matching keys end up on the same machine. This network transfer (a **shuffle**) is expensive.

    ## Common mistakes

    - **Different key types:** '00123' (text) vs 123 (number) may not match, or forces slow conversions.
    - **Spaces and capitals:** 'ABC ' doesn't equal 'abc'. Clean keys before joining.
    - **NULL keys never match,** so those rows vanish from inner joins.
    - **Joining to a history table** (one with several versions per key) without a date condition multiplies rows.

    ## Interview answers

    - **"My revenue doubled after a join. Why?"** "Fan-out: the other table had several rows per key, so each row repeated. I'd prove it by comparing counts before and after, then aggregate the other side to one row per key before joining."
    - **"Semi join vs inner join?"** "A semi join (EXISTS) returns each left row once if any match exists and only returns left columns. An inner join returns a row per match, which can duplicate."
    - **"How does Spark join a big table to a small one?"** "With a broadcast join: it copies the small table to every machine, so the big table doesn't need to be shuffled."
  `),

  aggdeep: C(`
    > **In one line:** aggregation (GROUP BY with SUM, COUNT, AVG) collapses many rows into one row per group. At DE 1 level you should be comfortable with GROUP BY rules, WHERE vs HAVING, computing several metrics in one query, and knowing which numbers can and can't be added up.

    ## GROUP BY rules

    - Every column in SELECT must be **either in the GROUP BY or inside an aggregate** like SUM or COUNT. *Why?* After grouping, each group is one row, so any other column would have many possible values.
    - **Group by the ID, not the name.** Two dealers might share a name, and grouping by name would merge them. Group by dealer_id (and dealer_name if you want to display it).
    - **WHERE filters rows before grouping; HAVING filters groups after.** Use WHERE whenever you can, because it reduces the work.

    ## Many metrics in one query (conditional aggregation)

    Instead of writing several queries, use CASE inside the aggregate:
    «««sql
    SELECT dealer_id,
           COUNT(*)                                              AS total_claims,
           SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END)  AS approved,
           SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END)  AS rejected,
           SUM(CASE WHEN status = 'Approved' THEN amount END)    AS approved_value
    FROM claims
    GROUP BY dealer_id;
    »»»
    **Why it's good:** the table is read only once, however many metrics you need. This is also how you **pivot** data (turn rows into columns) in plain SQL.

    *Small detail:* a CASE without ELSE returns NULL, and aggregates skip NULLs. That's why SUM(CASE WHEN … THEN amount END) only adds the matching rows.

    ## Subtotals and grand totals

    **ROLLUP** adds subtotal rows automatically:
    «««sql
    SELECT region, dealer_id, SUM(amount)
    FROM claims
    GROUP BY ROLLUP (region, dealer_id);
    »»»
    This returns totals per (region, dealer), per region, and one grand total, all in one query. The subtotal rows show NULL in the columns that were rolled up.

    ## Which numbers can you add up?

    This is a classic interview topic.

    | Type | Example | Can you sum it? |
    |---|---|---|
    | **Additive** | Revenue, quantity, claim amount | Yes, across everything |
    | **Semi-additive** | Stock level, account balance | Across products or places, **but not across time** (stock on Monday + stock on Tuesday isn't meaningful) |
    | **Non-additive** | Percentages, ratios, averages, distinct counts | **No**, recompute them from their parts |

    **"Average of averages" is wrong.** If dealer A has an approval rate of 50% on 2 claims and dealer B has 90% on 1,000 claims, the overall rate isn't 70%. Compute SUM(approved) / SUM(total) instead.

    **Distinct counts don't add up.** If 100 engines report on Monday and 100 on Tuesday, that doesn't mean 200 different engines reported that week; many are the same engines. Count distinct over the whole week instead.

    ## Exact vs approximate distinct counts (one level deeper)

    COUNT(DISTINCT engine_id) on billions of rows is slow, because all the values must be collected together. For dashboards, engines offer **approx_count_distinct**, which is about 1-2% off but much faster. Use exact counts for billing and finance, approximate for monitoring.

    ## Common mistakes

    - **Integer division.** In many databases SUM(approved) / COUNT(*) with whole numbers returns 0. Multiply by 1.0 first: 1.0 * SUM(approved) / COUNT(*).
    - **Missing groups.** If a dealer had no claims, they don't appear at all. To show zeros, start from the dealers table and LEFT JOIN the claims.
    - **A big NULL group** appears when grouping by a column with missing values. Label it "Unknown".

    ## Interview answers

    - **"Count approved, rejected and total claims per dealer in one query."** "GROUP BY dealer_id with SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END) for each status, plus COUNT(*)."
    - **"Why don't daily unique users add up to weekly unique users?"** "The same users appear on several days. Distinct counts aren't additive, so I compute them over the full period."
    - **"WHERE vs HAVING?"** "WHERE filters rows before grouping, HAVING filters groups after aggregating."
  `),

  windows: C(`
    > **In one line:** a window function calculates something **for each row using related rows**, without collapsing them into one row like GROUP BY does. It's how you do rankings, running totals, "previous value", and "keep the latest row per key".

    ## GROUP BY vs window function

    - **GROUP BY:** 10 claims for a dealer become **1 row** with the total.
    - **Window function:** all **10 rows stay**, and each row gets the dealer's total (or its rank, or a running total) added as a new column.

    ## How a window is defined

    «««sql
    SUM(amount) OVER (
      PARTITION BY dealer_id      -- which rows belong together (one window per dealer)
      ORDER BY submitted_at       -- the order inside each window
    )
    »»»
    - **PARTITION BY** splits rows into groups, like GROUP BY but without collapsing them.
    - **ORDER BY** sets the order inside each group. You need it for rankings, running totals and previous/next values.

    ## The main functions

    **Ranking: ROW_NUMBER, RANK, DENSE_RANK.** For scores 100, 90, 90, 80:

    | Score | ROW_NUMBER | RANK | DENSE_RANK |
    |---|---|---|---|
    | 100 | 1 | 1 | 1 |
    | 90 | 2 | 2 | 2 |
    | 90 | 3 | 2 | 2 |
    | 80 | 4 | **4** | **3** |

    - **ROW_NUMBER** always gives unique numbers, picking an arbitrary order for ties. Use it to **pick exactly one row**, for example removing duplicates.
    - **RANK** gives ties the same number and then **skips** (1, 2, 2, 4).
    - **DENSE_RANK** gives ties the same number **without skipping** (1, 2, 2, 3). Use it for "top 3 values, keeping ties".

    **Previous and next row: LAG and LEAD.**
    - LAG(amount) gives the previous row's amount; LEAD(amount) gives the next row's.
    - Uses: change since the last reading, time between events, spotting when a status changed.

    **Running totals and moving averages:**
    «««sql
    SUM(amount) OVER (PARTITION BY dealer_id ORDER BY submitted_at
                      ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)  -- running total
    AVG(temp)   OVER (PARTITION BY engine_id ORDER BY ts
                      ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)          -- this row + 6 before
    »»»
    The "ROWS BETWEEN …" part is called the **frame**: which rows count for the current row.

    **Group total on every row (percent of total):**
    «««sql
    amount / SUM(amount) OVER (PARTITION BY dealer_id) AS share_of_dealer
    »»»
    With no ORDER BY, the window is the whole partition.

    ## The most important pattern: keep the latest row per key

    «««sql
    SELECT * FROM (
      SELECT *, ROW_NUMBER() OVER (PARTITION BY order_id
                                   ORDER BY updated_at DESC, event_id DESC) AS rn
      FROM orders_raw) t
    WHERE rn = 1;
    »»»
    **Why the second column (event_id) in ORDER BY?** If two rows have the same updated_at, ROW_NUMBER picks one at random, and a re-run might pick a different one. A unique **tie-breaker** makes the result the same every time.

    ## Traps (one level deeper)

    - **Running totals with ties.** If you use ORDER BY without saying ROWS, the default frame treats rows with the **same** timestamp as one step, so they share the same running total. Write ROWS BETWEEN … explicitly.
    - **LAST_VALUE surprise.** LAST_VALUE(x) OVER (… ORDER BY t) returns the **current** row's value, because the default frame ends at the current row. Use FIRST_VALUE with ORDER BY … DESC instead.
    - **"Last 7 rows" isn't "last 7 days"** if some days are missing. Fill in missing days first, using a calendar table.
    - **No PARTITION BY on a huge table.** ROW_NUMBER() OVER (ORDER BY ts) on a billion rows forces everything onto **one machine** in Spark, which is very slow.

    ## Interview answers

    - **"ROW_NUMBER vs RANK vs DENSE_RANK?"** "ROW_NUMBER is always unique; RANK gives ties the same number and skips; DENSE_RANK gives ties the same number without skipping."
    - **"How do you keep the latest record per key?"** "ROW_NUMBER partitioned by the key, ordered by updated time descending with a unique tie-breaker, and keep row number 1."
    - **"Window function vs GROUP BY?"** "GROUP BY collapses rows into one per group. A window function keeps every row and adds a calculated value from the related rows."
  `),

  ctes: C(`
    > **In one line:** subqueries and CTEs let you build a query in steps. A **CTE** (common table expression, the WITH … AS part) gives each step a name, which makes long queries readable. A **recursive CTE** can walk through hierarchies like a manager chain or a parts list.

    ## Kinds of subqueries

    - **Scalar subquery:** returns one value. «(SELECT MAX(amount) FROM claims)»
    - **Derived table:** a subquery used as a table in FROM. «FROM (SELECT …) AS t»
    - **IN / EXISTS subquery:** checks whether matching rows exist. «WHERE dealer_id IN (SELECT …)»
    - **Correlated subquery:** refers to the outer query's row, so it logically runs once per outer row:
    «««sql
    SELECT * FROM claims c1
    WHERE amount > (SELECT AVG(amount) FROM claims c2 WHERE c2.dealer_id = c1.dealer_id);
    »»»
    This finds claims above their dealer's average. *One level deeper:* if the database can't rewrite it efficiently, it becomes very slow on big tables. A window function is usually clearer and faster:
    «««sql
    SELECT * FROM (
      SELECT *, AVG(amount) OVER (PARTITION BY dealer_id) AS dealer_avg FROM claims) t
    WHERE amount > dealer_avg;
    »»»

    ## CTEs: naming the steps

    «««sql
    WITH approved AS (
      SELECT * FROM claims WHERE status = 'Approved'
    ),
    per_dealer AS (
      SELECT dealer_id, SUM(amount) AS total FROM approved GROUP BY dealer_id
    )
    SELECT * FROM per_dealer WHERE total > 100000;
    »»»
    Each step has a name and reads like a recipe. This is exactly how **dbt** models are usually written.

    **Do CTEs make queries faster?** Usually **no**, they make them clearer. *One level deeper:* in Spark, Snowflake and BigQuery a CTE is simply pasted into the query wherever it's used, so a CTE used three times may be **computed three times**. If a step is expensive and reused, save it as a table (or cache it in Spark).

    ## Recursive CTEs: walking a hierarchy

    A recursive CTE has two parts: a **starting point** (the anchor), and a **step** that joins back to the CTE itself. It repeats until no new rows are found.

    «««sql
    WITH RECURSIVE chain AS (
      SELECT emp_id, name, manager_id, 0 AS level
      FROM employees WHERE manager_id IS NULL           -- start: the top boss
      UNION ALL
      SELECT e.emp_id, e.name, e.manager_id, c.level + 1
      FROM employees e JOIN chain c ON e.manager_id = c.emp_id   -- step: their reports
    )
    SELECT * FROM chain;
    »»»
    **Uses:** org charts, **bills of materials** (engine → assemblies → parts), dependency chains, generating a series of dates.

    **Danger: cycles.** If the data has a loop (A reports to B, and B reports to A), the query runs forever. Add a depth limit (WHERE level < 20) or track the path already visited.

    **In Spark:** recursive CTEs are supported only in recent versions (Spark 4.1). On older versions you loop in Python, repeating a join until no new rows appear.

    ## Which to use

    - Compare each row to a group value (like the dealer's average) → **window function**.
    - Check whether something exists → **EXISTS / NOT EXISTS**.
    - Long logic you want readable → **CTEs**.
    - Hierarchies or series → **recursive CTE**.

    ## Interview answers

    - **"Find claims above their dealer's average."** "Either a correlated subquery, or better, AVG(amount) OVER (PARTITION BY dealer_id) in a CTE and then filter, which is clearer and usually faster."
    - **"Does a CTE improve performance?"** "Usually not. It improves readability. Some engines recompute a CTE each time it's used, so I materialise expensive reused steps."
    - **"How would you get a full management chain?"** "A recursive CTE: start with the top manager, then repeatedly join employees to the previous level, with a depth limit in case of cycles."
  `),

  patterns: C(`
    > **In one line:** most SQL interview problems are one of a handful of patterns. If you recognise the pattern, you know the shape of the answer. Then think about the twists: ties, NULLs, missing days and late data.

    ## 1. Latest row per key (deduplication)

    «««sql
    SELECT * FROM (
      SELECT *, ROW_NUMBER() OVER (PARTITION BY order_id
                                   ORDER BY updated_at DESC, event_id DESC) AS rn
      FROM orders_raw) t
    WHERE rn = 1;
    »»»
    Always add a unique tie-breaker (event_id), so the same row wins every time.

    ## 2. Top N per group

    "Top 3 claims per dealer":
    - **DENSE_RANK() <= 3** if ties should all be included.
    - **ROW_NUMBER() <= 3** if you want exactly 3 rows.

    ## 3. Gaps and islands (consecutive runs)

    "For each engine, find streaks of consecutive running days."

    «««sql
    WITH r AS (
      SELECT engine_id, day,
             day - ROW_NUMBER() OVER (PARTITION BY engine_id ORDER BY day) AS grp
      FROM engine_daily_status WHERE is_running = 1)
    SELECT engine_id, MIN(day) AS streak_start, MAX(day) AS streak_end, COUNT(*) AS days
    FROM r GROUP BY engine_id, grp;
    »»»
    **Why it works:** within a streak, the date goes up by 1 each day and so does the row number, so "date minus row number" stays the same. A gap changes that difference, which starts a new group. (In real SQL you'd subtract the row number as a number of days, using your engine's date function.)

    ## 4. Sessions (group events with a time gap)

    "Start a new session when a user is inactive for more than 30 minutes":
    1. gap = ts − LAG(ts): the time since the previous event.
    2. new_session = 1 if the gap is NULL (first event) or more than 30 minutes, else 0.
    3. session_number = running SUM(new_session), ordered by time, per user.

    ## 5. Running totals, moving averages, year-over-year

    Use window functions with an explicit frame (see Window functions). **Twist:** "compare with 12 months ago" using LAG(x, 12) only works if **every month exists**. Fill missing months first with a calendar table.

    ## 6. Pivot (rows to columns)

    Use conditional aggregation: SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END) AS approved, one per column.

    ## 7. As-of join (the value at a point in time)

    "Which region was the dealer in **when the claim was made**?" With a history (SCD Type 2) table:
    «««sql
    JOIN dim_dealer d
      ON d.dealer_id = c.dealer_id
     AND c.claim_date >= d.valid_from
     AND c.claim_date <  d.valid_to
    »»»
    Note the **>= on the start and < on the end**, so a date on a boundary matches exactly one version. *Why this matters for ML:* training data must use values as they were at the time, or the model "sees the future" (called **leakage**).

    ## 8. Reconciliation (compare two tables)

    «««sql
    SELECT COALESCE(s.id, t.id) AS id,
           CASE WHEN t.id IS NULL THEN 'missing_in_target'
                WHEN s.id IS NULL THEN 'extra_in_target'
                WHEN s.amount <> t.amount THEN 'mismatch'
                ELSE 'match' END AS status
    FROM source s FULL OUTER JOIN target t ON s.id = t.id;
    »»»

    ## 9. Funnel

    "How many claims reached each stage?" Per claim, take the first time each stage happened (MIN(CASE WHEN stage = … THEN ts END)), then count how many claims have each stage filled in.

    ## 10. Median

    PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY x) in Postgres, or percentile_approx in Spark.

    ## How interviews twist these

    After you solve the basic version, expect follow-ups: "what if two rows tie?", "what if a day is missing?", "what if a record arrives late?", "what if the table is 5 TB?" Mention the tie-breaker, the calendar table, re-processing recent days, and partition filtering.
  `),

  plans: C(`
    > **In one line:** EXPLAIN shows **how** the database plans to run your query: which tables it scans, whether it uses an index, and how it joins. Reading it, and writing filters the database can use efficiently (called **sargable** filters), is how you fix slow queries instead of guessing.

    ## EXPLAIN vs EXPLAIN ANALYZE

    - **EXPLAIN** shows the plan the database **intends** to use, with **estimated** row counts.
    - **EXPLAIN ANALYZE** actually runs the query and shows the **real** row counts and times.

    **Key check:** if the estimated rows are wildly different from the actual rows (for example 100 estimated vs 10 million actual), the database's **statistics** (its summary of the data) are out of date. It then picks a bad plan. Running ANALYZE refreshes them.

    ## What to look for

    | You see | It means |
    |---|---|
    | A full scan of a big table, but the filter only needs a few rows | Missing index, or a filter the index can't use |
    | Estimated rows far from actual rows | Out-of-date statistics |
    | A nested loop over many rows with no index | Very slow: the query seems to hang |
    | A sort or hash "spilling to disk" | Not enough memory for that step |
    | **In Spark:** "Exchange" | A shuffle (data moving between machines) |
    | **In Spark:** "PartitionFilters" or "PushedFilters" empty when you expected a filter | Partition skipping isn't working |

    ## Sargable filters (the most useful idea here)

    **Sargable** means "the database can use an index, partition or min/max statistics for this filter". The rule: **keep the column bare on one side of the comparison.** Don't wrap it in a function.

    | Not sargable (slow) | Sargable rewrite (fast) |
    |---|---|
    | WHERE DATE(submitted_at) = '2026-11-01' | WHERE submitted_at >= '2026-11-01' AND submitted_at < '2026-11-02' |
    | WHERE YEAR(build_date) = 2025 | WHERE build_date >= '2025-01-01' AND build_date < '2026-01-01' |
    | WHERE amount * 1.18 > 1000 | WHERE amount > 1000 / 1.18 |
    | WHERE UPPER(code) = 'D-014' | Store codes already uppercase, then WHERE code = 'D-014' |
    | WHERE name LIKE '%pune' | Can't use an index (a search index is needed) |

    **Why?** An index (or partition) is organised by the column's actual values. Once you apply a function, the database would have to compute it for every row before comparing, so it has to scan everything.

    **Same in a lakehouse:** if a table is partitioned by event_date but you filter on to_date(event_ts), the partitions may not be skipped. Filter on event_date itself.

    ## A method for fixing a slow query

    1. Get the plan with actual numbers (EXPLAIN ANALYZE, or the SQL tab of the Spark UI).
    2. Find the step that takes the most time or handles the most rows.
    3. Ask:
       - Is it reading data it should skip?
       - Is a join multiplying rows?
       - Is something spilling to disk?
       - Is one task doing most of the work (skew)?
    4. Fix the cause: a sargable filter, fresh statistics, an index or clustering, pre-aggregating, or a broadcast join.
    5. Measure again, and keep the before/after numbers. They make a great interview story.

    ## Interview answers

    - **"A query filtering on DATE(created_at) is slow. Why?"** "Wrapping the column in a function stops the database using the index or partitions. I'd rewrite it as a range on created_at."
    - **"The plan estimated 100 rows but got 10 million. What's wrong?"** "The statistics are stale, so the optimiser chose a plan for a tiny result, for example a nested loop. I'd refresh statistics with ANALYZE."
    - **"How do you approach a slow query?"** "Look at the actual plan, find the most expensive step, check for unnecessary reads, exploding joins, spills or skew, fix the cause and measure again."
  `),

  isolation: C(`
    > **In one line:** when several transactions run at the same time, they can interfere with each other. **Isolation levels** control how much interference is allowed: stricter levels are safer but slower. A data engineer mostly needs this to understand why extracts can miss rows and why two jobs writing the same table can clash.

    ## The problems isolation prevents

    - **Dirty read:** you read someone's change before they commit it, and then they cancel it. You used data that never really existed.
    - **Non-repeatable read:** you read the same row twice and get different values, because someone committed a change in between.
    - **Phantom read:** you run the same query twice and new rows appear, because someone inserted them.
    - **Lost update:** two people both read a balance of 100, both add 50, and both save 150. One addition is lost; the balance should be 200.

    ## The isolation levels

    | Level | What it prevents | Notes |
    |---|---|---|
    | Read uncommitted | Almost nothing | Rarely used |
    | **Read committed** | Dirty reads | **The default in PostgreSQL, SQL Server and Oracle** |
    | Repeatable read | Also non-repeatable reads | MySQL's default |
    | Snapshot | Reads see one consistent picture | Postgres "repeatable read" works this way |
    | Serializable | Everything: results are as if transactions ran one at a time | Slowest; some transactions fail and must be retried |

    ## How databases do it (simply)

    - **Locks:** a transaction locks rows it's changing, and others wait.
    - **MVCC (multiple versions):** a change creates a new version of a row, while readers keep seeing the last committed version. Readers and writers don't wait for each other.
    - **Delta Lake** does the same at table level: every write creates a new table version, and readers keep reading the version they started with.

    ## Preventing lost updates

    - Do the change in **one statement**: UPDATE stock SET qty = qty - 5 WHERE part_id = 1 AND qty >= 5. The database handles it safely.
    - **Lock the row** while you work on it: SELECT … FOR UPDATE.
    - **Version check (optimistic):** UPDATE … WHERE version = 7. If someone else changed it first, zero rows are updated, and you retry. *Delta Lake uses this approach:* if two jobs commit at the same time and conflict, one fails and retries.

    ## Why a data engineer cares

    - **Incremental extracts can miss rows.** You extract "rows with updated_at after 10:00". A transaction that started at 09:59 but committed at 10:01 has an updated_at of 09:59, so the next extract (after 10:00) never sees it. **Fix:** re-read a small overlap window (say the last 10 minutes) and remove duplicates, or use CDC, which reads committed changes from the log.
    - **Two jobs writing the same Delta table** (for example a streaming job and a backfill) can fail with a "concurrent modification" error. **Fix:** make them write different partitions, or run them one after the other.
    - **Delete then insert as two separate steps** leaves the table briefly empty for readers. Do both in one transaction, or overwrite the partition in one step.

    ## Interview answers

    - **"What's the default isolation level and what can go wrong?"** "Usually read committed. It prevents dirty reads, but non-repeatable reads, phantoms and lost updates can still happen."
    - **"Two jobs update the same counter. How do you avoid losing updates?"** "Use one atomic UPDATE statement, a row lock, or a version check with retry."
    - **"How can an incremental extract miss rows?"** "Long transactions commit after the extract with an older timestamp. I use an overlap window with dedupe, or CDC."
  `),

  dml: C(`
    > **In one line:** **MERGE** (also called upsert) updates rows that already exist and inserts rows that don't, in one atomic step. It's how incremental loads, CDC changes and history tables are applied. It has a few strict rules that break pipelines when ignored.

    ## What MERGE does

    «««sql
    MERGE INTO silver.orders t
    USING staged_changes s
      ON t.order_id = s.order_id
    WHEN MATCHED AND s.op = 'D' THEN DELETE
    WHEN MATCHED AND s.updated_at > t.updated_at THEN UPDATE SET *
    WHEN NOT MATCHED AND s.op <> 'D' THEN INSERT *;
    »»»
    - **ON** says how to match a source row with a target row (usually the key).
    - **WHEN MATCHED:** the key exists, so update (or delete) it.
    - **WHEN NOT MATCHED:** the key is new, so insert it.
    - The clauses are checked **in order**, and the first one that applies wins.

    **Why s.updated_at > t.updated_at?** If the same change arrives twice, or an older change arrives after a newer one, this condition stops old data from overwriting newer data. Running the MERGE again then gives the same result, which makes it **safe to re-run (idempotent)**.

    ## The rules that break pipelines

    1. **Only one source row per key.** If the source has two rows for the same order_id, MERGE fails with "multiple source rows matched". **Fix:** before merging, deduplicate the source to the latest row per key (ROW_NUMBER = 1).
    2. **Match on a truly unique key.** Matching on something like a name could update many rows at once.
    3. **NULL keys never match.** A row with a NULL key is inserted as new on every run, creating duplicates. Filter out or quarantine NULL keys.
    4. **Deletes from CDC need care.** If you delete a row and an older update for it arrives later, it might be inserted again. Keeping a "deleted" flag for a while (a soft delete) avoids this.
    5. **New columns in the source.** UPDATE SET * may fail or ignore the new column unless schema evolution is enabled. Decide deliberately.

    ## MERGE on big lakehouse tables (one level deeper)

    Parquet files can't be edited in place, so a MERGE in Delta **finds the files containing the affected rows and rewrites them**. That means **the cost depends on how many files are touched, not how many rows changed**. 50,000 changes scattered across a 5 TB table can rewrite most of the table.

    **Fixes:**
    - Organise (partition or cluster) the table by the column the changes are concentrated on, such as date.
    - Add that column to the ON condition, so Delta can skip untouched files.
    - Run OPTIMIZE regularly, because MERGE leaves many small files behind.

    ## Alternatives to MERGE

    | Approach | When it fits |
    |---|---|
    | **Overwrite a whole partition** (replace today's data) | Daily loads that recompute a full day; simpler and often cheaper |
    | Append, then deduplicate when reading | Very high write rates |
    | Delete + insert inside **one** transaction | Databases without MERGE |
    | Rebuild the whole table and swap | Small or medium tables, or when the logic changed |

    ## Interview answers

    - **"How do you apply CDC changes safely?"** "Deduplicate the changes to the latest per key, then MERGE: delete on a delete operation, update only if the change is newer than the target row, and insert new keys. That way replays don't corrupt anything."
    - **"MERGE fails with 'multiple source rows matched'. Why?"** "The source has duplicate keys. I deduplicate the source to one row per key first."
    - **"A MERGE of 50,000 rows into a 5 TB table takes 2 hours. Why?"** "The changes are scattered, so most files get rewritten. I'd cluster or partition by the column the changes share and include it in the ON condition so files can be skipped."
  `),

  sqltypes: C(`
    > **In one line:** many "the numbers don't match" problems are really **data type** problems: decimals stored as floats, whole-number division, times without time zones, IDs losing leading zeros. Choosing the right type is part of designing a table.

    ## Numbers

    | Type | Use for | Trap |
    |---|---|---|
    | INTEGER / BIGINT | Counts, IDs | INTEGER tops out at about 2.1 billion, so use BIGINT for event IDs and big totals |
    | **DECIMAL(p, s)** | **Money**, anything that must reconcile exactly | Choose enough digits (precision) |
    | FLOAT / DOUBLE | Measurements, sensor values, ML features | Values are approximate |

    **Why not FLOAT for money?** FLOAT stores numbers in binary, so 0.1 + 0.2 becomes 0.30000000000000004. Over millions of rows, totals drift by small amounts, and finance reconciliations fail. **DECIMAL stores exact digits.**

    **One level deeper:** float sums can also differ slightly between runs in Spark, because the order of adding changes how rounding errors accumulate. Never compare float totals with "=". Use DECIMAL, or allow a tiny tolerance.

    **Integer division:** in many databases 7 / 2 = 3, because both are whole numbers. Write 7 * 1.0 / 2 to get 3.5.

    **Rounding differences:** SQL's ROUND(2.5) gives 3, but Python's round(2.5) gives 2 (Python uses "banker's rounding"). That can make SQL and Python checks disagree.

    ## Text

    - **IDs with leading zeros are text, not numbers.** Part number "00123" stored as a number becomes 123, and may collide with another part.
    - **Case and spaces.** "ESN1", "esn1" and "ESN1 " are different values in Spark and Postgres. Some databases (SQL Server, MySQL) ignore case by default, so joins can behave differently after data is moved between them. Clean keys (trim spaces, consistent case) in the silver layer.

    ## Dates and times

    | Type | Meaning |
    |---|---|
    | DATE | A calendar day, no time |
    | TIMESTAMP (without time zone) | A clock reading, with the time zone only implied |
    | TIMESTAMP WITH TIME ZONE | An exact moment, stored in UTC |

    - **Store moments in UTC**, and convert to local time only for display or business rules.
    - **The day boundary trap:** a claim made at **01:30 in Pune (IST) on 2 November** is **20:00 UTC on 1 November**. If the table is organised by UTC day, it lands on the "wrong" Indian day. If the business reports by Indian day, calculate that day explicitly.
    - **Daylight saving time** in the US and Europe makes some days 23 or 25 hours long, which affects hourly reports.
    - **Spark time zone:** set spark.sql.session.timeZone (usually to UTC) in every job, so results don't depend on the server's settings.
    - **Ambiguous dates:** is 03/04/2026 the 3rd of April or the 4th of March? Always state the date format when parsing.
    - **Timestamps as numbers:** check whether they're seconds, milliseconds or microseconds. A mix-up puts dates in 1970 or far in the future.

    ## Hidden conversions

    Comparing a text column with a number (WHERE dealer_code = 14) makes the database convert every value, which is slow and can fail to match "014". Compare values of the same type.

    **Spark 4 is strict by default (ANSI mode):** an invalid conversion now raises an **error** instead of quietly returning NULL. That's safer, but old jobs may start failing after an upgrade.

    ## Interview answers

    - **"How would you store money?"** "As DECIMAL, never FLOAT, because floats are approximate and totals drift."
    - **"Spark and Python totals differ slightly. Why?"** "Floating-point rounding: the order of additions changes the result slightly, and Python rounds 2.5 differently. I use DECIMAL and a tolerance for float comparisons."
    - **"A claim made at 1:30 am in Pune shows up on the previous day. Why?"** "The data is stored in UTC, which is 5.5 hours behind IST, so it falls on the previous UTC day. I'd derive the business date in IST explicitly."
  `),
};
