const { T } = require('../_t.cjs');
const C = md => ({ ...T(md), level: 'core' });
const A = md => ({ ...T(md), level: 'aware' });

module.exports = {
  pymodel: C(`
    > **In one line:** in Python, a variable is a **name pointing to an object**, not a box holding a copy. Assigning one variable to another doesn't copy the data. Whether a change shows up through both names depends on whether the object is **mutable** (changeable). This explains several classic bugs in data code.

    ## Names point to objects

    «««python
    a = [1, 2]
    b = a          # b points to the SAME list, it's not a copy
    b.append(3)
    print(a)       # [1, 2, 3]  -- a changed too!
    »»»
    There is one list with two names. Changing it through either name changes it for both.

    ## Mutable vs immutable

    - **Immutable (can't be changed):** int, float, str, tuple, None. "Changing" one actually creates a new object, so other names are unaffected.
    - **Mutable (can be changed in place):** list, dict, set, most objects, pandas DataFrames.

    **Passing to functions:** a function receives a reference to the same object. If it modifies a list you passed in, your list changes too.

    ## The classic bug: a mutable default argument

    «««python
    def add_row(row, batch=[]):      # this list is created ONCE, when the function is defined
        batch.append(row)
        return batch

    add_row(1)   # [1]
    add_row(2)   # [1, 2]  -- the old row is still there!
    »»»
    **Why?** The default list is created once and **shared by every call**, so data leaks from one call into the next. In a pipeline worker that runs many jobs, data from one job can leak into the next.

    **Fix:**
    «««python
    def add_row(row, batch=None):
        if batch is None:
            batch = []
        batch.append(row)
        return batch
    »»»

    ## Copies: shallow vs deep

    - list(x), x.copy() and x[:] make a **shallow copy**: a new outer list, but the items inside are still shared. Changing a dictionary inside the copy also changes the original.
    - copy.deepcopy(x) copies everything, but it's slow.
    - In pipelines, it's cleaner to **build new records** than to edit existing ones: new_row = {**row, "status": "done"}.

    **pandas:** df2 = df is not a copy either, just a second name. And df[df.x > 0]["y"] = 1 may change a temporary copy instead of df (pandas warns with SettingWithCopyWarning). Use df.loc[mask, "y"] = 1. In pandas 3 (2026), this behaviour is now consistent: chained assignment like that never changes the original.

    ## Equality and hashing

    - **== compares values; "is" checks whether it's the same object.** Use "is" only for None (x is None).
    - **Dictionary keys and set members must be "hashable"**, meaning they can't change. Lists and dicts can't be dictionary keys or set members. To remove duplicate dictionaries, convert each to a tuple first.
    - **NaN isn't equal to itself:** float("nan") == float("nan") is False, so NaN values don't deduplicate in a set.
    - **Sets have no order.** Sort them if the output order matters.

    ## Why this matters for memory

    A Python int takes about 28 bytes, and a small dict over 200 bytes. 10 million rows stored as Python dicts can use several gigabytes, where the same data in Parquet or Arrow takes tens of megabytes. *That's why data work uses pandas, Polars or Spark, and generators (next topic), not big lists of dicts.*

    ## Interview answers

    - **"What happens with a mutable default argument?"** "The default object is created once and shared across calls, so changes from one call leak into the next. Use None as the default and create the list inside."
    - **"Shallow vs deep copy?"** "A shallow copy creates a new outer container but shares the inner objects; a deep copy duplicates everything."
    - **"Why can't you put a dict in a set?"** "Set members must be hashable, meaning unchangeable. Dicts are mutable. Convert to a tuple of items first."
  `),

  pyiter: C(`
    > **In one line:** a **generator** produces items **one at a time, only when asked**, instead of building a whole list in memory. Chaining generators lets you process a 50 GB file with just a few MB of memory. It's the most useful Python idea for data engineering outside Spark.

    ## The problem

    «««python
    lines = open("telemetry.jsonl").readlines()   # loads the WHOLE file into memory
    »»»
    For a 50 GB file on a laptop with 8 GB of memory, this crashes.

    ## Generators: one item at a time

    A function that uses **yield** instead of return becomes a generator. It pauses after each item and continues when the next one is requested.

    «««python
    def read_lines(path):
        with open(path, encoding="utf-8") as f:
            for line in f:            # a file is read line by line
                yield line

    def parse(lines):
        for n, line in enumerate(lines, 1):
            try:
                yield json.loads(line)
            except json.JSONDecodeError:
                log.warning("bad line %d", n)    # skip or send to a dead-letter file

    def batched(items, size):
        batch = []
        for x in items:
            batch.append(x)
            if len(batch) == size:
                yield batch
                batch = []
        if batch:
            yield batch                          # don't forget the last partial batch

    for chunk in batched(parse(read_lines("telemetry.jsonl")), 5000):
        write_to_db(chunk)                       # insert 5,000 rows at a time
    »»»
    **Why this works:** only one line, plus one batch of 5,000 rows, is in memory at any time, however big the file is. Each step pulls the next item from the step before it. (Python 3.12 also has a built-in itertools.batched.)

    **Generator expression:** like a list comprehension, but with round brackets, so it's lazy:
    «««python
    total = sum(r["amount"] for r in records)     # no list is built
    »»»

    ## Iterables vs iterators

    - An **iterable** can be looped over: lists, dicts, files, range.
    - An **iterator** remembers its position and can be used **only once**.

    **Classic bug:** looping over a generator twice. The second loop gets nothing, silently, because the generator is already used up. Convert it to a list (if it fits in memory), or create it again.

    ## Useful itertools functions

    - **islice:** take the first N items lazily.
    - **chain:** join several iterables into one.
    - **groupby:** group consecutive items with the same key. *Careful:* it only groups items that are **next to each other**, so sort by the key first.
    - **pairwise** (Python 3.10+): consecutive pairs, useful for the change between readings.

    ## Reading big data in chunks with libraries

    - pandas: read_csv(path, chunksize=100_000) gives DataFrames of 100,000 rows at a time.
    - pyarrow: ParquetFile(path).iter_batches() reads a Parquet file piece by piece.
    - Databases: cursor.fetchmany(10_000) instead of fetchall().
    - APIs: a generator that requests one page at a time until there are no more.

    ## Things to watch

    - **Errors appear when the item is consumed,** not when the generator is created, so log useful context such as the file name and line number.
    - **Files stay open** until the generator is finished. Use "with" inside the generator and consume it fully.
    - **Generators are lazy, not parallel.** They save memory but don't make things run on several cores.

    ## Interview answers

    - **"How would you process a 20 GB CSV on an 8 GB laptop?"** "Stream it: read line by line or in chunks with a generator (or pandas chunksize), process each batch, and write it out, so only one batch is in memory at a time. Or use DuckDB or Polars, which handle larger-than-memory files."
    - **"List comprehension vs generator expression?"** "A list comprehension builds the whole list in memory immediately. A generator expression produces items one at a time when needed."
    - **"Why did my second loop over the data do nothing?"** "It was a generator or iterator, which can only be consumed once."
  `),

  pyconc: A(`
    > **In one line:** Python can do several things at once in two ways: **threads** (good for waiting on the network, like calling APIs) and **processes** (good for heavy computing). This is because of the **GIL**, a lock that lets only one thread run Python code at a time. Often the best answer is a library that does the work in fast native code.

    ## The GIL in plain words

    CPython (the standard Python) has a **Global Interpreter Lock (GIL)**: within one process, only one thread can run Python code at any moment.

    - When a thread is **waiting** (for a network response, a file, a database), it releases the lock, so other threads can run. That's why **threads help with waiting-heavy work**.
    - When the work is **pure computation** in Python, threads take turns and give no speed-up. Separate **processes** each have their own GIL, so they really run in parallel.

    *(Python 3.13 added an experimental version without the GIL, and 3.14 made it officially supported but optional. Most production platforms still use the normal version, so it's worth mentioning but not relying on.)*

    ## Which tool for which job

    | Job | Use | Why |
    |---|---|---|
    | Calling an API 2,000 times, downloading files | **Threads** (ThreadPoolExecutor) or asyncio | Most of the time is spent waiting on the network |
    | Parsing 200 CSV files with Python logic | **Processes** (ProcessPoolExecutor) | Each process has its own GIL |
    | Aggregating 50 GB on one machine | **DuckDB or Polars** | Fast native code that uses all cores |
    | Processing terabytes | **Spark** | Many machines |

    ## Threads example: calling an API many times

    «««python
    from concurrent.futures import ThreadPoolExecutor, as_completed

    with ThreadPoolExecutor(max_workers=16) as pool:
        futures = {pool.submit(fetch, url): url for url in urls}
        for fut in as_completed(futures):
            try:
                results.append(fut.result())
            except Exception as e:
                failures.append((futures[fut], repr(e)))   # one failure doesn't stop the rest
    »»»
    **Important points:**
    - **Limit the number of workers** (max_workers=16). Unlimited parallel calls can overload the API or exceed its rate limit.
    - **An error inside a thread only shows up when you call result().** If you never call it, the error vanishes silently.

    ## Processes: things to know

    - Data passed to and from processes is **copied**. Sending a 2 GB DataFrame costs more than the work itself, so pass file paths instead.
    - Guard the start of your script with if __name__ == "__main__":, because some systems re-import your module in each new process.

    ## asyncio (briefly)

    asyncio runs many waiting tasks in a single thread, which suits thousands of simultaneous network calls. But one ordinary blocking call (like requests.get or time.sleep) freezes everything, so you need async-compatible libraries. For 20 API calls, threads are simpler.

    ## In data platforms

    - Listing or downloading 100,000 files from cloud storage takes hours one by one, and minutes with a limited thread pool.
    - **Don't use Python threads for work Spark should do.** And note that Python UDFs in Spark are slow partly because data is sent to separate Python processes.

    ## Interview answers

    - **"Threads didn't speed up my CSV parsing. Why?"** "Parsing is CPU-bound, and the GIL lets only one thread run Python at a time. I'd use processes, or a native library like DuckDB or Polars."
    - **"How would you call an API for 100,000 IDs?"** "A thread pool (or asyncio) with limited concurrency to respect rate limits, retries with backoff for temporary errors, and saving progress so a crash can resume."
  `),

  pyerrors: C(`
    > **In one line:** production data code must **fail loudly on real bugs, retry temporary problems, set aside bad records, and always clean up**. That means sorting errors into kinds, retrying with increasing waits, logging with context, and using "with" blocks for resources.

    ## Three kinds of errors, three responses

    | Kind | Examples | What to do |
    |---|---|---|
    | **Temporary** | Timeout, connection reset, HTTP 429 (too many requests) or 503 (service unavailable) | **Retry**, waiting a bit longer each time |
    | **Bad record** | Malformed JSON, a missing field in one record | **Don't retry.** Send it to a "dead-letter" file or table with the reason, and continue |
    | **Permanent / bug** | Wrong password (401/403), missing table, KeyError in your code | **Stop and alert.** Retrying only hides the problem |

    **The worst thing you can do:**
    «««python
    try:
        load_batch()
    except Exception:
        pass        # the error vanishes, and so does the data
    »»»
    Nobody knows data was lost. This is called **swallowing** an error.

    ## Retrying properly

    «««python
    import random, time

    def with_retry(fn, attempts=5, base=0.5, cap=30):
        for i in range(attempts):
            try:
                return fn()
            except (TimeoutError, ConnectionError) as e:      # only temporary errors
                if i == attempts - 1:
                    raise                                     # give up loudly after the last try
                sleep = min(cap, base * 2 ** i) * random.uniform(0.5, 1.0)
                log.warning("retry %d/%d after %s, sleeping %.1fs", i + 1, attempts, type(e).__name__, sleep)
                time.sleep(sleep)
    »»»
    - **Exponential backoff:** wait 0.5 s, then 1 s, then 2 s, then 4 s… *Why?* It gives the failing service time to recover.
    - **Jitter** (the random part): *why?* If 200 workers fail at the same moment and all retry after exactly 1 second, they hit the service together again. Random waits spread them out.
    - **Limit the attempts,** then give up loudly.
    - **Respect the Retry-After header** when an API sends one.
    - **Only retry operations that are safe to repeat.** Retrying "create order" might create two orders.
    - The tenacity library does all of this for you.

    ## Exceptions done well

    - **Catch the most specific error type,** not every Exception.
    - **Add context when re-raising,** for example raise LoadError("failed loading claims for 2026-11-26") from e. The "from e" keeps the original error attached.
    - **Custom error classes** (RetryableError, DataContractError) let the orchestrator react to each type differently.

    ## Cleanup with "with" blocks (context managers)

    A "with" block guarantees cleanup **whether the code succeeds, fails, or is interrupted**:
    «««python
    with open(path) as f:           # the file is always closed
        ...
    with engine.connect() as conn:  # the connection is always returned
        ...
    »»»
    You can write your own, for example "create a staging table, and always drop it at the end, even if the load fails".

    ## Logging that helps at 3 a.m.

    - **Use the logging module, not print.** It has levels (INFO, WARNING, ERROR), and tools like Airflow and Databricks capture its output.
    - **Include context in every line:** pipeline name, run date, partition, batch number.
    - **Log counts at every step:** rows read, rows valid, rows rejected, rows written. If they don't add up, you've found a problem early.
    - **Never log passwords or personal data.**
    - Inside an except block, **log.exception(...)** also records the full error trace.

    ## Interview answers

    - **"How do you handle a flaky API?"** "Retry only temporary errors like timeouts, 429s and 503s, with exponential backoff and jitter, a maximum number of attempts, and respecting Retry-After. Fail immediately on authentication errors, and set aside malformed records."
    - **"What's wrong with except Exception: pass?"** "It hides every error, so data is lost silently. Catch specific errors and log or re-raise them."
    - **"How do you make sure a temporary table always gets dropped?"** "Put the cleanup in a context manager or a finally block, so it runs even when the load fails."
  `),

  pyio: C(`
    > **In one line:** reading and writing files is a big part of junior data engineering work, and of its bugs: **wrong encodings, CSV quoting, guessed types, huge files and half-written files**. Know CSV's traps, use **JSON Lines** for events and **Parquet** for analytics, and write files safely.

    ## CSV: the traps

    - **Never split lines on commas yourself.** A field like "Pune, MH" contains a comma inside quotes. Use the csv module, pandas or DuckDB.
    - **Always set the encoding.** Files from Excel are often utf-8-sig, where an invisible character (a BOM) ends up stuck to the first column name, or cp1252.
    - **Guessed types cause damage in pandas:**
      - Leading zeros disappear: "00123" becomes 123.
      - One missing value turns a whole ID column into floats (123.0).
      - Text like "NA" or "null" silently becomes a missing value.
      - Dates may be read day-first or month-first.
    - **Fix:** in the raw layer, read everything as text (dtype=str), then convert types explicitly in the cleaned layer.
    - **Check the header** against what you expect, and use columns by **name**, not position.

    ## JSON and JSON Lines

    - A normal JSON file is one big array that must be read as a whole.
    - **JSON Lines** has one JSON object per line, so it can be streamed, appended to and split. It's the standard for event dumps.
    - **Big integer IDs lose precision** in some JSON readers (anything above about 9 quadrillion), so keep IDs as strings.
    - JSON has no date type. Use ISO-8601 text with a time zone, like "2026-11-27T10:15:00+05:30".

    ## Parquet with pyarrow

    «««python
    import pyarrow as pa, pyarrow.parquet as pq

    schema = pa.schema([("engine_id", pa.int32()),
                        ("ts", pa.timestamp("ms", tz="UTC")),
                        ("temp_c", pa.float32())])
    table = pa.Table.from_pylist(rows, schema=schema)      # an explicit schema: no guessing
    pq.write_table(table, "part-0001.parquet", compression="zstd")

    # read only 2 columns and only engine 7's chunks
    pq.read_table("data/", columns=["engine_id", "temp_c"], filters=[("engine_id", "=", 7)])
    »»»
    **Why Parquet:** it stores the schema and types, compresses well, and lets you read only the columns and chunks you need. Aim for files of roughly 128 MB to 1 GB; thousands of tiny files are slow.

    ## Writing files safely (atomic writes)

    **The problem:** if a job crashes halfway through writing a file, the next step may read the half-written file as if it were complete.

    **Fix on a local disk:** write to a temporary file, then rename it to the final name. A rename is "atomic": it happens all at once, so readers see either the old file or the complete new one.
    «««python
    write_to("report.csv.tmp")
    os.replace("report.csv.tmp", "report.csv")
    »»»
    **On cloud storage** there's no cheap rename, so write a **_SUCCESS marker** or manifest file once all the data files are written, and have readers wait for it. **Best of all:** write through a table format like Delta, which only makes new data visible once the write fully succeeds.

    ## Compression

    **A gzip-compressed CSV can't be split,** so a single 20 GB .csv.gz is processed by one worker in Spark. Prefer Parquet (which can always be split), or many smaller gzip files.

    ## Interview answers

    - **"My IDs became floats and lost their leading zeros. Why?"** "pandas guessed the types. Missing values turn integer columns into floats, and numeric parsing drops leading zeros. Read IDs as strings."
    - **"JSON Lines vs a JSON array?"** "JSON Lines has one record per line, so it can be streamed, appended and split. A JSON array must be read as a whole."
    - **"How do you stop downstream jobs reading half-written files?"** "Write to a temporary name and rename, write a _SUCCESS marker last, or use a table format like Delta that commits atomically."
  `),

  pydf: C(`
    > **In one line:** choose a DataFrame tool by **data size and where it runs**. **pandas** for small data in memory; **Polars or DuckDB** for fast work on one machine with up to hundreds of GB; **PySpark** when data is too big for one machine, or on Databricks. The concepts are the same; the memory behaviour isn't.

    ## The four tools

    | | pandas | Polars | DuckDB | PySpark |
    |---|---|---|---|---|
    | Runs on | One machine, mostly one core | One machine, all cores | One machine, all cores | A cluster of machines |
    | Style | Python code | Python expressions | SQL | DataFrames and SQL |
    | Laziness | Runs each step immediately | Can plan the whole query first | Plans the whole query | Plans the whole query |
    | Sweet spot | Under ~1-5 GB, notebooks, ML prep | 1 to 100+ GB | SQL on Parquet/CSV files, tests | 100 GB to petabytes, Databricks |

    ## Why pandas uses so much memory

    A 1 GB CSV can need 5 to 10 GB of memory in pandas:
    - each text value is stored as a separate Python object;
    - many operations make copies;
    - numbers default to 64-bit.

    **Reduce it:** read only the needed columns (usecols), use "category" for repeated text, use smaller number types, or switch to the pyarrow backend. If that's not enough, switch to Polars or DuckDB.

    ## Vectorise, don't loop

    «««python
    df["margin"] = df["approved"] - df["cost"]       # fast: runs in optimised C code on the whole column

    df.apply(lambda r: r.approved - r.cost, axis=1)  # slow: runs Python once per row
    »»»
    **Why:** apply(axis=1) and iterrows() call Python for every row, which can be 100 to 1,000 times slower. The same rule in Spark: prefer built-in functions over Python UDFs.

    ## Why "lazy" tools are faster on big files

    Polars (scan_parquet) and DuckDB look at the **whole query before running it**, so they read only the needed columns and skip data that the filter excludes, just like Spark. pandas' read_parquet loads the whole file first and then filters.

    ## pandas gotchas that produce wrong numbers

    - **merge is an inner join by default,** and it silently multiplies rows if keys are duplicated. Add validate="many_to_one" so it raises an error instead.
    - **groupby drops missing (NaN) keys by default.** Use dropna=False to keep them.
    - **Integers with missing values become floats.** Use the nullable "Int64" type.
    - **Adding two Series matches them by index label, not position.** Mismatched labels give NaN.
    - **pandas 3.0 (2026)** stores text as a proper string type instead of "object", so old checks like dtype == object no longer work.

    ## Moving between tools

    All of these speak **Apache Arrow**, a shared in-memory format, so converting between them is cheap. One big warning: in Spark, **toPandas() pulls all the data onto the driver machine**, which is a classic way to crash it. Aggregate or sample first.

    ## Interview answers

    - **"You have a 30 GB Parquet file and a laptop. What do you use?"** "DuckDB or Polars with a lazy scan. They read only the needed columns, skip irrelevant data and use all cores, without loading everything into memory."
    - **"Why is df.apply slow?"** "It runs a Python function per row. Vectorised column operations run in optimised native code."
    - **"When would you not use Spark?"** "When the data fits on one machine. Cluster start-up and coordination overhead aren't worth it, and DuckDB or Polars are faster and simpler."
  `),

  pydb: C(`
    > **In one line:** pulling data from databases and APIs is where pipelines meet other people's systems. Do it with **parameterised queries, batched reads and writes, connection pooling, reliable pagination, respect for rate limits, and saved progress**, so a crash can resume.

    ## Databases from Python

    **Always use parameters, never string formatting:**
    «««python
    cur.execute("SELECT * FROM claims WHERE dealer_id = %s", (dealer_id,))   # safe

    cur.execute(f"SELECT * FROM claims WHERE dealer_id = {dealer_id}")       # unsafe
    »»»
    *Why?* String formatting allows **SQL injection** (malicious input running its own SQL), and it breaks on values containing quotes, like O'Brien.

    **Write in batches, not row by row.** Use executemany, the database's bulk load (COPY in Postgres), or write Parquet files for the warehouse to load. *Why?* Each separate insert is a round trip over the network, so row-by-row can be 100 to 1,000 times slower.

    **Read in batches too.** Use fetchmany(10_000) or a server-side cursor instead of fetchall(), which pulls everything into memory at once.

    **Commit once per batch, not per row,** and record how far you got.

    **Reuse connections (pooling).** Opening a connection takes tens to hundreds of milliseconds (encryption plus login), so keep a pool, for example with SQLAlchemy.

    **Pull big extracts from a read replica,** not the production database during business hours.

    ## Reading a database with Spark (JDBC)

    «««python
    spark.read.jdbc(url, "claims", column="claim_id",
                    lowerBound=1, upperBound=10_000_000, numPartitions=16)
    »»»
    This runs 16 range queries in parallel. Know three things:
    - **Each partition opens a database connection,** so keep numPartitions modest to avoid overloading the source.
    - **lowerBound and upperBound don't filter rows.** They only decide how the ID range is split.
    - **Unevenly spread IDs** make one partition much bigger than the others.

    ## API pagination

    APIs return data page by page. How they page matters:

    | Pagination style | How | Risk |
    |---|---|---|
    | Page number / offset | ?page=7 | If records are added or deleted while you page, you get **duplicates or missed records** |
    | **Cursor / token** | The API gives you a "next" token | Stable; **preferred** |
    | Keyset | ?updated_after=…&id_after=… sorted by those fields | Stable and resumable |
    | Time window | ?from=…&to=… | Late records can land in windows you've already read, so overlap windows and dedupe |

    **Always deduplicate by record ID after loading.** Paging is rarely perfect.

    ## Rate limits

    - Read the API's limits and stay under them on your side.
    - Back off with jitter on 429 (too many requests), and honour the Retry-After header.
    - Size your concurrency to the limit: 16 threads × 5 requests per second each = 80 requests per second.

    ## Saving progress (resumable extraction)

    Store the last cursor, or the last (updated_at, id), in a control table or file after each batch. If the job crashes, restart from there instead of from the beginning. Combined with loads that are safe to repeat (overwrite the window or upsert by ID), re-runs are always safe.

    ## Secrets

    Passwords and API keys come from a secret store (Azure Key Vault, Databricks secret scopes, Airflow connections), **never from code** or notebooks committed to Git. Never print them in logs.

    ## Interview answers

    - **"How do you extract 50 million rows nightly from SQL Server without hurting it?"** "Incrementally on an indexed updated_at column, from a read replica if available, in batches, with limited parallel connections, saving progress, during off-peak hours. Or use CDC."
    - **"What's wrong with offset pagination?"** "If data changes while you page, rows shift between pages, so you get duplicates or miss records. Use cursor or keyset pagination, and dedupe by ID."
    - **"Why are row-by-row inserts slow?"** "Each insert is a network round trip. Batching or bulk loading sends many rows per trip."
  `),

  pytest: C(`
    > **In one line:** test data code at three levels. **Unit tests** check pure logic on tiny hand-made inputs. **Integration tests** run a step against real engines like local Spark or DuckDB. **Data tests** check every production load for things like unique keys and no missing values. pytest is the standard Python tool for the first two.

    ## Design code so it can be tested

    Separate **pure logic** (parse, validate, compute a health score, deduplicate) from **input/output** (reading Kafka, writing Delta). Pure functions are easy to test with tiny inputs. Keep the I/O parts thin. (In the Turbofan project, events.py is pure logic with unit tests, and the Spark jobs call it.)

    ## pytest basics

    «««python
    import pytest

    @pytest.mark.parametrize("event, expected", [
        ({"engine_id": 1, "cycle": 5, "sensors": {"t": 90}}, None),   # valid event
        ({"cycle": 5}, "MISSING_FIELD"),                               # missing engine_id
    ])
    def test_validate(event, expected):
        assert validate(event) == expected
    »»»
    - **parametrize** runs one test with many inputs. It's ideal for edge cases.
    - **assert** checks the result.
    - **pytest.raises(SomeError)** checks that an error is raised when it should be.

    **Fixtures** set up shared things (with automatic cleanup), such as a local Spark session for all tests:
    «««python
    @pytest.fixture(scope="session")
    def spark():
        s = (SparkSession.builder.master("local[2]")
             .config("spark.sql.shuffle.partitions", "2")    # tiny data: avoid 200 empty tasks
             .config("spark.sql.session.timeZone", "UTC")
             .getOrCreate())
        yield s
        s.stop()
    »»»
    - **monkeypatch / mock** replace things like the current time, network calls or environment variables. *Why?* Code that uses "now" gives different results on different days, so tests should freeze the time.
    - **Markers** like @pytest.mark.slow let you run fast tests on every change and slow ones less often.

    ## Edge cases to always test

    Empty input, duplicates, NULLs in keys and values, late or out-of-order records, time zone boundaries (just before and after midnight), unexpected schemas, extreme values, and **running twice** (the result should be the same).

    ## Testing DataFrames

    - **Spark doesn't guarantee row order,** so compare sorted rows or use assertDataFrameEqual (Spark 3.5+) or the chispa library.
    - pandas: pandas.testing.assert_frame_equal, with a tolerance for floats.
    - **Test the schema too:** column types and whether values can be NULL.
    - Keep test data tiny, with edge cases written out explicitly.

    ## Other kinds of tests

    | Test | What it checks | Tools |
    |---|---|---|
    | Integration | A step works end to end | Local Spark, DuckDB, Testcontainers (real Kafka or Postgres in Docker) |
    | Data tests | Every production load: not null, unique, valid values, relationships, freshness | dbt tests, Great Expectations, Soda, Delta/DLT expectations |
    | Regression | A code change didn't change outputs unexpectedly | Compare old vs new output on the same input |

    ## In CI (automatic checks on every change)

    Run linting (ruff), type checks (mypy) and unit tests on every pull request; run slower integration tests on merge or nightly.

    ## Interview answers

    - **"How do you test a PySpark transformation?"** "Keep the transformation a pure function from DataFrame to DataFrame, create tiny input DataFrames with edge cases in a local Spark session fixture, and compare sorted output rows and the schema with the expected result."
    - **"Unit tests vs data quality tests?"** "Unit tests check the code's logic on hand-made inputs before deployment. Data tests check the real data on every production run."
    - **"A test passes locally but fails in CI on row order. Why?"** "Spark doesn't guarantee order. Sort before comparing, or use an order-insensitive comparison."
  `),

  pypack: C(`
    > **In one line:** a pipeline is real software. It needs a **reproducible environment** (pinned library versions), a **clear project layout**, **configuration kept outside the code**, **code quality checks**, and one build that is tested and then deployed everywhere. "It works in my notebook" isn't a deliverable.

    ## Environments and pinned versions

    - Use **one virtual environment per project** (venv, uv, poetry or conda), never the system Python.
    - **Pin exact versions** with a lock file (uv.lock, poetry.lock, or requirements.txt with exact versions). *Why?* "pandas>=2" means today's build can get a different version from last month's. "The job broke after a cluster restart with no code change" is very often an unpinned library that silently upgraded.
    - **Match the platform:** Databricks runtimes come with fixed versions of PySpark, pandas and pyarrow. Don't install a different PySpark on top. Pin to what the runtime provides, and test against the same runtime in CI.

    ## Project layout

    «««text
    turbofan-telemetry/
      pyproject.toml        # project info, dependencies, tool settings
      src/telemetry/        # the importable code: pure logic plus thin I/O
      tests/                # pytest tests
      resources/            # Databricks Asset Bundle YAML (or dags/ for Airflow)
      Dockerfile
      .github/workflows/ci.yml
    »»»
    **Notebooks are for exploring.** Production logic lives in Python modules that jobs import. Build the code **once** (a wheel package or a container image) and deploy **that same build** to dev, then test, then production.

    ## Configuration outside the code

    - Values that differ per environment (storage paths, catalog names, Kafka addresses, cluster sizes) go in config files or environment variables.
    - **Secrets** come from a vault, never from code.
    - **Check the config at start-up and fail fast** if something is missing (pydantic settings can do this).
    - Then the same code runs everywhere; only the config changes.

    ## Code quality tools

    - **Type hints:** def score(readings: list[Reading]) -> float: documents what goes in and out, and **mypy** catches mistakes like passing None before the code runs.
    - **ruff:** a fast linter and formatter, replacing flake8, isort and black.
    - **pre-commit:** runs these checks automatically before each commit.

    ## Entry points and exit codes

    - Give the pipeline one command-line entry point, for example python -m telemetry.cli stream silver, which runs the same way locally, in Docker and from the orchestrator.
    - **Exit codes matter.** Orchestrators like Airflow only know a job failed if the process exits with a non-zero code. A script that catches every error and exits normally hides failures.

    ## Interview answers

    - **"How do you take code from a notebook to production?"** "Move the logic into a Python package with tests, pin dependencies, keep config and secrets outside the code, build one artifact in CI, and deploy that same artifact through dev, test and prod, for example with Databricks Asset Bundles."
    - **"A job broke after a cluster restart with no code change. What do you suspect?"** "An unpinned dependency resolved to a new version. I'd pin versions with a lock file and match the runtime."
    - **"How do you handle dev vs prod settings?"** "The same code with per-environment config files or environment variables, and secrets from a vault."
  `),

  pytime: C(`
    > **In one line:** Python has **"naive" datetimes** (no time zone, so they're ambiguous) and **"aware" datetimes** (with a time zone). Use aware UTC times inside pipelines, convert to local time only at the edges, parse dates with an explicit format, and use **Decimal** for money. Most bugs come from mixing naive and aware times, using the local "now", or float rounding.

    ## The rules

    **1. Don't use datetime.now() or utcnow() in pipeline logic.**
    - datetime.now() returns the **worker machine's local time**, which varies by server.
    - utcnow() returns a time **without** a time zone attached, and is deprecated.
    - Use datetime.now(timezone.utc) if you must, and **better still, use the orchestrator's run date** (the "logical date"). *Why?* Re-running yesterday's job should process yesterday's data, not whatever "now" is when you re-run it.

    **2. Store and calculate in UTC.** Convert to local time for display or business rules:
    «««python
    from zoneinfo import ZoneInfo
    local = ts.astimezone(ZoneInfo("Asia/Kolkata"))
    »»»

    **3. Parse with an explicit format.**
    «««python
    datetime.strptime("03/04/2026", "%d/%m/%Y")      # clearly the 3rd of April
    datetime.fromisoformat("2026-11-27T10:15:00Z")    # ISO format, Python 3.11+
    »»»
    Never let a library guess whether 03/04 is day-first or month-first.

    **4. Comparing naive and aware datetimes raises a TypeError.** Worse, two naive times from different time zones compare **silently wrong**.

    **5. Converting epoch numbers:** check the unit (seconds, milliseconds or microseconds):
    «««python
    datetime.fromtimestamp(ms / 1000, tz=timezone.utc)
    »»»
    A quick sanity check: the year should be between 2000 and 2100.

    ## Daylight saving time (one level deeper)

    timedelta(days=1) is always exactly 24 hours. But in countries with daylight saving time, "the same time tomorrow" can be 23 or 25 hours away. Some local times don't exist (clocks jump forward) and some happen twice (clocks go back). **Rule:** do calendar maths ("add one day") in local time, and duration maths ("how many hours passed") in UTC.

    Months also aren't fixed lengths. What is 31 January plus one month? Use dateutil's relativedelta, and decide the rule explicitly.

    ## Decimal for money

    «««python
    from decimal import Decimal, ROUND_HALF_UP

    0.1 + 0.2 == 0.3                                       # False: floats are approximate
    Decimal("0.1") + Decimal("0.2") == Decimal("0.3")      # True

    Decimal("2.675").quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)   # 2.68
    »»»
    - **Create Decimals from strings,** not floats. Decimal(0.1) keeps the float's tiny error.
    - **Python's round() uses "banker's rounding":** round(2.5) is 2 and round(3.5) is 4. Finance usually expects "half up" (2.5 → 3), so set the rounding mode explicitly.

    ## Interview answers

    - **"Why not use datetime.now() in a pipeline?"** "It depends on the server's time zone and changes on every run, so re-running a past day gives different results. I use the orchestrator's logical date, in UTC."
    - **"Convert a Kafka timestamp in milliseconds to an IST business date."** "datetime.fromtimestamp(ms / 1000, tz=timezone.utc), then astimezone(ZoneInfo('Asia/Kolkata')), then take the date."
    - **"Why does round(2.5) give 2 in Python?"** "Python uses banker's rounding, which rounds halves to the nearest even number. For finance I use Decimal with ROUND_HALF_UP."
  `),
};
