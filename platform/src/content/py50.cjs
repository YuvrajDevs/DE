// "Python in 50": Python from zero to DE 1 interview level. 25 concepts, each = a short explainer + 2 practice exercises
// (the second one is there for a second try). Exercises run in the browser (Pyodide) and are checked by tests.
const { py, learn } = require('./_h.cjs');

const c = (id, title, md, questions) => ({ id, title, md: learn(title, md).md, questions: questions.map(q => ({ level: 1, ...q })) });

module.exports = {
  id: 'py50',
  title: 'Python in 50',
  blurb: 'Python from zero to DE 1 interview level: 25 concepts, each with a short explainer and 2 auto-checked exercises, then 6 Cummins interview patterns (taught first, then a warm-up and the exact question type).',
  concepts: [
    // ---------------------------------------------------------------- 1-6: basics
    c('run', 'Running code, print and comments', `
      Python runs your code **top to bottom, one line at a time**.

      «««python
      # A line starting with # is a comment: Python ignores it. Use it to explain your code.
      print("Hello, data")        # print() shows something on the screen
      print(2 + 3)                # 5
      »»»
      - **print()** shows a value. It's how you look at what your code is doing.
      - **Text** goes inside quotes: "Hello" or 'Hello' (both work).
      - **Indentation matters** in Python. Lines inside a block (you'll see these soon) are indented with 4 spaces.

      **Functions (a preview).** In these exercises you'll write small **functions**: named pieces of code that take inputs and **return** a result. The tests then call your function and check what it returns.
      «««python
      def greet():           # define a function called greet
          return "Hello"     # give back the text "Hello"
      »»»
      You don't need to understand functions fully yet (concept 12 covers them). For now: put your answer after **return**.
    `, [
      py({ q: 'Make the function «pipeline_name()» **return** the text «"claims_daily"».', starter: 'def pipeline_name():\n    return ""', solution: 'def pipeline_name():\n    return "claims_daily"', tests: 'assert pipeline_name() == "claims_daily", pipeline_name()', hint: 'Put the text inside quotes after return: return "claims_daily"' }),
      py({ q: 'Make «total()» return the result of **120 + 80** (let Python do the maths).', starter: 'def total():\n    return 0', solution: 'def total():\n    return 120 + 80', tests: 'assert total() == 200, total()', hint: 'return 120 + 80' }),
    ]),

    c('vars', 'Variables and basic types', `
      A **variable** is a name that points to a value. You create one with «=».

      «««python
      dealer = "Apex Motors"     # str   (text)
      claims = 42                # int   (whole number)
      amount = 1250.50           # float (decimal number)
      approved = True            # bool  (True or False)
      missing = None             # None  (no value, like NULL in SQL)
      »»»
      | Type | What it holds | Example |
      |---|---|---|
      | **str** | Text | "D-014" |
      | **int** | Whole numbers | 42 |
      | **float** | Decimal numbers | 1250.5 |
      | **bool** | True or False | True |
      | **None** | "Nothing here" | None |

      - **type(x)** tells you a value's type: type(42) is int.
      - **Converting types:** int("42") gives 42, str(42) gives "42", float("12.5") gives 12.5.
      - **Why converting matters for a DE:** data from files and APIs usually arrives as **text**. "42" + "8" is "428" (text joined together), but int("42") + int("8") is 50.
    `, [
      py({ q: 'Write «to_int(text)» that converts a text number like «"42"» into the **int** 42.', starter: 'def to_int(text):\n    pass', solution: 'def to_int(text):\n    return int(text)', tests: 'assert to_int("42") == 42\nassert to_int("7") == 7\nassert isinstance(to_int("3"), int)', hint: 'int("42") converts text to a whole number.' }),
      py({ q: 'Write «claim_label(claim_id)» that takes an int like 9001 and returns the **text** «"9001"».', starter: 'def claim_label(claim_id):\n    pass', solution: 'def claim_label(claim_id):\n    return str(claim_id)', tests: 'assert claim_label(9001) == "9001"\nassert claim_label(5) == "5"', hint: 'str(x) turns a value into text.' }),
    ]),

    c('maths', 'Numbers, maths and comparisons', `
      «««python
      10 + 3    # 13   add
      10 - 3    # 7    subtract
      10 * 3    # 30   multiply
      10 / 3    # 3.333...  divide (always gives a float)
      10 // 3   # 3    whole-number division (drops the remainder)
      10 % 3    # 1    remainder ("modulo")
      2 ** 3    # 8    power
      round(3.14159, 2)   # 3.14
      »»»
      **Comparisons** give True or False:
      «««python
      5 > 3      # True
      5 == 5     # True   (== compares; a single = assigns a variable)
      5 != 4     # True   (not equal)
      »»»
      - **% is useful:** n % 2 == 0 means n is even.
      - **Careful with floats:** 0.1 + 0.2 is 0.30000000000000004, because decimals are stored approximately. For money, real pipelines use Decimal (see Theory: dates, time zones, Decimal).
    `, [
      py({ q: 'Write «approval_rate(approved, total)» that returns the percentage of approved claims, **rounded to 1 decimal**. Example: 3 approved of 8 → 37.5. If total is 0, return 0.0.', starter: 'def approval_rate(approved, total):\n    pass', solution: 'def approval_rate(approved, total):\n    if total == 0:\n        return 0.0\n    return round(approved / total * 100, 1)', tests: 'assert approval_rate(3, 8) == 37.5\nassert approval_rate(1, 3) == 33.3\nassert approval_rate(0, 0) == 0.0', hint: 'Divide, multiply by 100, then round(x, 1). Check total == 0 first so you don\'t divide by zero.' }),
      py({ q: 'Write «is_even(n)» that returns True when n is even and False otherwise.', starter: 'def is_even(n):\n    pass', solution: 'def is_even(n):\n    return n % 2 == 0', tests: 'assert is_even(4) is True\nassert is_even(7) is False\nassert is_even(0) is True', hint: 'n % 2 is the remainder after dividing by 2.' }),
    ]),

    c('strings', 'Strings and f-strings', `
      A **string** is text. You can join strings, take parts of them, and build them with values inside.

      «««python
      code = "D-014"
      len(code)          # 5   (number of characters)
      code[0]            # "D" (first character; counting starts at 0)
      code[-1]           # "4" (last character)
      code[2:5]          # "014" (characters 2, 3, 4: the end number is NOT included)
      "D-" + "014"       # "D-014" (joining with +)
      »»»
      **f-strings** put values inside text. Put an **f** before the quotes and the values in **{ }**:
      «««python
      dealer = "Apex"
      claims = 12
      f"{dealer} has {claims} claims"        # "Apex has 12 claims"
      f"{1250.456:.2f}"                     # "1250.46"  (2 decimal places)
      »»»
      **Why it matters:** building file paths, log messages and labels like "claims/2026-11-26/part-1.parquet" is everyday DE work.
    `, [
      py({ q: 'Write «file_path(day)» that builds a path like «"bronze/claims/2026-11-26.json"» from a day like «"2026-11-26"».', starter: 'def file_path(day):\n    pass', solution: 'def file_path(day):\n    return f"bronze/claims/{day}.json"', tests: 'assert file_path("2026-11-26") == "bronze/claims/2026-11-26.json"\nassert file_path("2025-01-01") == "bronze/claims/2025-01-01.json"', hint: 'Use an f-string: f"bronze/claims/{day}.json"' }),
      py({ q: 'Dealer codes look like «"D-014"». Write «dealer_number(code)» that returns just the number part as **text**: «"014"».', starter: 'def dealer_number(code):\n    pass', solution: 'def dealer_number(code):\n    return code[2:]', tests: 'assert dealer_number("D-014") == "014"\nassert dealer_number("D-7") == "7"', hint: 'Slicing: code[2:] means "from character 2 to the end".' }),
    ]),

    c('strmethods', 'String methods: cleaning text', `
      Messy text is one of the most common data problems. Strings have built-in **methods** (functions you call with a dot) to clean them:

      «««python
      "  apex motors ".strip()        # "apex motors"   remove spaces at both ends
      "apex".upper()                  # "APEX"
      "APEX".lower()                  # "apex"
      "1,24,500".replace(",", "")     # "124500"
      "a,b,c".split(",")              # ["a", "b", "c"]   split text into a list
      "-".join(["2026", "11", "26"])  # "2026-11-26"      join a list into text
      "D-014".startswith("D-")        # True
      »»»
      **Methods don't change the original string,** they return a new one (strings can't be changed in place). So write s = s.strip(), not just s.strip().

      **Why it matters:** "D-014", "d-014 " and " D-014" look the same to a person, but they won't match in a join. Cleaning keys (strip + upper) before joining is a standard pipeline step.
    `, [
      py({ q: 'Write «clean_code(code)» that removes surrounding spaces and makes the code upper case. Example: «"  d-014 "» → «"D-014"».', starter: 'def clean_code(code):\n    pass', solution: 'def clean_code(code):\n    return code.strip().upper()', tests: 'assert clean_code("  d-014 ") == "D-014"\nassert clean_code("D-7") == "D-7"', hint: 'Chain the methods: code.strip().upper()' }),
      py({ q: 'Indian-format amounts arrive as text like «"1,24,500.50"». Write «parse_amount(text)» that returns the **float** 124500.5.', starter: 'def parse_amount(text):\n    pass', solution: 'def parse_amount(text):\n    return float(text.replace(",", ""))', tests: 'assert parse_amount("1,24,500.50") == 124500.5\nassert parse_amount("300") == 300.0', hint: 'Remove the commas with replace, then convert with float().' }),
    ]),

    c('ifs', 'if, elif and else: making decisions', `
      **if** runs a block of code only when a condition is True. The block is the **indented** lines underneath.

      «««python
      amount = 150000
      if amount >= 100000:
          size = "HIGH"
      elif amount >= 20000:        # "else if": checked only when the first was False
          size = "MEDIUM"
      else:                        # when none of the above were True
          size = "LOW"
      »»»
      - Conditions are checked **top to bottom**, and the first True one wins.
      - Combine conditions with **and**, **or**, **not**: if status == "Approved" and amount > 0:
      - **Checking for None:** use "is None", not "== None": if approved_amount is None:
      - **Values that count as False:** 0, "", [], {} and None. So "if rows:" means "if the list isn't empty".
    `, [
      py({ q: 'Write «size_band(amount)» returning «"HIGH"» when amount ≥ 100000, «"MEDIUM"» when ≥ 20000, «"LOW"» otherwise, and «"UNKNOWN"» when amount is None.', starter: 'def size_band(amount):\n    pass', solution: 'def size_band(amount):\n    if amount is None:\n        return "UNKNOWN"\n    if amount >= 100000:\n        return "HIGH"\n    elif amount >= 20000:\n        return "MEDIUM"\n    else:\n        return "LOW"', tests: 'assert size_band(150000) == "HIGH"\nassert size_band(100000) == "HIGH"\nassert size_band(25000) == "MEDIUM"\nassert size_band(500) == "LOW"\nassert size_band(None) == "UNKNOWN"', hint: 'Check None first (comparing None with a number raises an error), then the biggest band.' }),
      py({ q: 'Write «is_valid_claim(amount, status)» that returns True only when amount is not None, amount ≥ 0, and status is one of «"Submitted"», «"Approved"» or «"Rejected"».', starter: 'def is_valid_claim(amount, status):\n    pass', solution: 'def is_valid_claim(amount, status):\n    if amount is None:\n        return False\n    return amount >= 0 and status in ("Submitted", "Approved", "Rejected")', tests: 'assert is_valid_claim(100, "Approved") is True\nassert is_valid_claim(-5, "Approved") is False\nassert is_valid_claim(100, "Unknown") is False\nassert is_valid_claim(None, "Approved") is False', hint: 'x in ("a", "b") checks membership. Handle None before comparing.' }),
    ]),

    // ---------------------------------------------------------------- 7-11: collections and loops
    c('lists', 'Lists', `
      A **list** holds several values in order, inside square brackets.

      «««python
      amounts = [500, 300, 700]
      amounts[0]            # 500   (first item; positions start at 0)
      amounts[-1]           # 700   (last item)
      len(amounts)          # 3
      amounts.append(200)   # add to the end   -> [500, 300, 700, 200]
      sum(amounts)          # 1700
      max(amounts)          # 700
      min(amounts)          # 200
      700 in amounts        # True
      amounts[1:3]          # [300, 700]   slicing works like strings
      »»»
      - Lists **can be changed** (unlike strings): append, remove, sort.
      - **sorted(amounts)** returns a new sorted list; amounts.sort() sorts the list itself.
      - A list can hold anything, including other lists or dictionaries. A list of dictionaries is the most common way to hold rows of data in plain Python.
    `, [
      py({ q: 'Write «average(values)» that returns the average of a list of numbers, or «None» for an empty list.', starter: 'def average(values):\n    pass', solution: 'def average(values):\n    if not values:\n        return None\n    return sum(values) / len(values)', tests: 'assert average([500, 300, 700]) == 500\nassert average([10]) == 10\nassert average([]) is None', hint: 'sum(values) / len(values), but check for an empty list first.' }),
      py({ q: 'Write «top_three(values)» that returns the 3 biggest values, biggest first. Example: «[5, 1, 9, 7, 3]» → «[9, 7, 5]».', starter: 'def top_three(values):\n    pass', solution: 'def top_three(values):\n    return sorted(values, reverse=True)[:3]', tests: 'assert top_three([5, 1, 9, 7, 3]) == [9, 7, 5]\nassert top_three([2, 1]) == [2, 1]', hint: 'sorted(values, reverse=True) sorts biggest first; [:3] keeps the first three.' }),
    ]),

    c('forloops', 'for loops and range', `
      A **for loop** repeats a block once for each item in a list (or anything you can loop over).

      «««python
      amounts = [500, 300, 700]
      total = 0
      for a in amounts:        # a takes each value in turn
          total = total + a    # (or: total += a)
      print(total)             # 1500
      »»»
      - **range(n)** gives 0, 1, 2, … n-1: for i in range(3): runs with i = 0, 1, 2.
      - **enumerate** gives the position and the value: for i, a in enumerate(amounts):
      - **zip** walks two lists together: for name, amt in zip(names, amounts):

      **The "accumulator" pattern** (start empty, add to it in the loop) is everywhere in data work:
      «««python
      big = []
      for a in amounts:
          if a > 400:
              big.append(a)    # big becomes [500, 700]
      »»»
    `, [
      py({ q: 'Write «count_rejected(statuses)» that returns how many items in the list equal «"Rejected"». Use a loop.', starter: 'def count_rejected(statuses):\n    pass', solution: 'def count_rejected(statuses):\n    n = 0\n    for s in statuses:\n        if s == "Rejected":\n            n += 1\n    return n', tests: 'assert count_rejected(["Approved", "Rejected", "Rejected"]) == 2\nassert count_rejected([]) == 0', hint: 'Start a counter at 0 and add 1 each time you see "Rejected".' }),
      py({ q: 'Write «over_limit(amounts, limit)» that returns a new list with only the amounts **greater than** limit, in the same order.', starter: 'def over_limit(amounts, limit):\n    pass', solution: 'def over_limit(amounts, limit):\n    out = []\n    for a in amounts:\n        if a > limit:\n            out.append(a)\n    return out', tests: 'assert over_limit([500, 300, 700], 400) == [500, 700]\nassert over_limit([1, 2], 5) == []', hint: 'Start with an empty list and append matching values.' }),
    ]),

    c('whileloops', 'while loops, break and continue', `
      A **while loop** repeats **as long as a condition is True**. Use it when you don't know in advance how many times to loop.

      «««python
      attempt = 1
      while attempt <= 3:
          print("try", attempt)
          attempt += 1          # without this, the loop would never end!
      »»»
      - **break** stops the loop immediately.
      - **continue** skips to the next round of the loop.

      «««python
      for row in rows:
          if row is None:
              continue          # skip empty rows
          if row == "STOP":
              break             # stop reading completely
      »»»
      **Where you'll see it in DE:** retry loops ("try up to 3 times"), and reading an API page by page "while there's a next page".
    `, [
      py({ q: 'An API returns pages. Write «count_until_empty(pages)» that adds up «len(page)» for each page in order, but **stops at the first empty page** (an empty list).', starter: 'def count_until_empty(pages):\n    pass', solution: 'def count_until_empty(pages):\n    total = 0\n    for page in pages:\n        if not page:\n            break\n        total += len(page)\n    return total', tests: 'assert count_until_empty([[1, 2], [3], [], [4, 5]]) == 3\nassert count_until_empty([[]]) == 0\nassert count_until_empty([[1], [2]]) == 2', hint: 'Loop over the pages; when a page is empty, break.' }),
      py({ q: 'Write «sum_valid(values)» that adds up the numbers in the list but **skips None** values, using continue.', starter: 'def sum_valid(values):\n    pass', solution: 'def sum_valid(values):\n    total = 0\n    for v in values:\n        if v is None:\n            continue\n        total += v\n    return total', tests: 'assert sum_valid([1, None, 2, None, 3]) == 6\nassert sum_valid([None]) == 0', hint: 'if v is None: continue, then add v.' }),
    ]),

    c('dicts', 'Dictionaries', `
      A **dictionary (dict)** stores **key → value** pairs, like a lookup table. It's the most useful data structure in data engineering Python.

      «««python
      claim = {"claim_id": 9001, "dealer": "D-014", "amount": 500.0}
      claim["amount"]               # 500.0   look up by key
      claim["status"] = "Approved"  # add or change a key
      "dealer" in claim             # True    does the key exist?
      claim.get("region")           # None    (no error when the key is missing)
      claim.get("region", "Unknown")  # "Unknown"  (with a default)
      »»»
      **Looping over a dict:**
      «««python
      for key, value in claim.items():
          print(key, value)
      »»»
      - Keys must be unique. Setting an existing key overwrites its value.
      - **claim["region"]** raises a **KeyError** if the key is missing, while **claim.get("region")** returns None. Use .get when a field might be missing, which is common with JSON from APIs.
      - A **list of dicts** is how rows look when you read JSON: [{"claim_id": 1, ...}, {"claim_id": 2, ...}].
    `, [
      py({ q: 'Write «region_of(dealer)» that returns the dealer dict\'s «"region"» value, or «"Unknown"» if the key is missing.', starter: 'def region_of(dealer):\n    pass', solution: 'def region_of(dealer):\n    return dealer.get("region", "Unknown")', tests: 'assert region_of({"code": "D-1", "region": "West"}) == "West"\nassert region_of({"code": "D-2"}) == "Unknown"', hint: 'dict.get(key, default)' }),
      py({ q: 'Write «build_lookup(dealers)» that turns a list of dicts like «[{"code": "D-1", "name": "Apex"}, ...]» into a dict mapping code → name: «{"D-1": "Apex", ...}».', starter: 'def build_lookup(dealers):\n    pass', solution: 'def build_lookup(dealers):\n    out = {}\n    for d in dealers:\n        out[d["code"]] = d["name"]\n    return out', tests: 'assert build_lookup([{"code": "D-1", "name": "Apex"}, {"code": "D-2", "name": "Zen"}]) == {"D-1": "Apex", "D-2": "Zen"}\nassert build_lookup([]) == {}', hint: 'Start with {} and set out[code] = name for each dealer.' }),
    ]),

    c('tuplesets', 'Tuples and sets', `
      **Tuples** are like lists but **can't be changed**. Write them with round brackets:
      «««python
      point = (18.52, 73.85)       # latitude, longitude
      lat, lon = point             # "unpacking" into two variables
      »»»
      Use a tuple for a fixed group of values, like a pair or a composite key: (country, claim_no).

      **Sets** hold **unique** values with no order. Write them with curly brackets:
      «««python
      ids = {3, 1, 3, 2}           # {1, 2, 3}: the duplicate 3 is dropped
      set([3, 1, 3, 2])            # same, from a list
      5 in ids                     # very fast membership check
      a = {1, 2, 3}; b = {2, 3, 4}
      a - b                        # {1}        in a but not in b
      a & b                        # {2, 3}     in both
      a | b                        # {1, 2, 3, 4}  in either
      »»»
      **Why sets matter for a DE:** "which IDs are in the source but missing from the target?" is just source_ids - target_ids. That's a reconciliation in one line.
    `, [
      py({ q: 'Write «missing_in_target(source_ids, target_ids)» that returns a **sorted list** of IDs that are in source but not in target.', starter: 'def missing_in_target(source_ids, target_ids):\n    pass', solution: 'def missing_in_target(source_ids, target_ids):\n    return sorted(set(source_ids) - set(target_ids))', tests: 'assert missing_in_target([1, 2, 3, 4], [2, 4]) == [1, 3]\nassert missing_in_target([1], [1]) == []', hint: 'Convert both to sets, subtract, then sorted().' }),
      py({ q: 'Write «count_distinct(ids)» that returns how many **different** values are in the list.', starter: 'def count_distinct(ids):\n    pass', solution: 'def count_distinct(ids):\n    return len(set(ids))', tests: 'assert count_distinct([3, 1, 3, 2, 1]) == 3\nassert count_distinct([]) == 0', hint: 'A set keeps only unique values; len() counts them.' }),
    ]),

    // ---------------------------------------------------------------- 12-16: functions and patterns
    c('functions', 'Functions and return', `
      A **function** is a named, reusable piece of code. It takes **inputs** (parameters) and **returns** a result.

      «««python
      def net_amount(amount, tax_rate):      # define it
          tax = amount * tax_rate
          return amount - tax                # send the result back

      net_amount(1000, 0.18)                 # call it: 820.0
      »»»
      - **def** starts the definition; the body is indented.
      - **return** sends a value back and **ends the function immediately**.
      - A function with no return gives back **None**.
      - Variables created inside a function exist only inside it.

      **Why functions matter in pipelines:** small functions that take data in and return data out (with no reading or writing files inside) are easy to **test**. That's how good pipeline code is structured: pure logic in functions, file and database access kept separate.
    `, [
      py({ q: 'Write «net_amount(amount, tax_rate)» that returns the amount after removing tax, rounded to 2 decimals. Example: 1000 with 0.18 → 820.0.', starter: 'def net_amount(amount, tax_rate):\n    pass', solution: 'def net_amount(amount, tax_rate):\n    return round(amount - amount * tax_rate, 2)', tests: 'assert net_amount(1000, 0.18) == 820.0\nassert net_amount(99.99, 0) == 99.99', hint: 'amount - amount * tax_rate, then round(..., 2).' }),
      py({ q: 'Write «days_late(expected_day, received_day)» where both are day numbers (ints). Return how many days late the delivery was, or 0 if it was on time or early.', starter: 'def days_late(expected_day, received_day):\n    pass', solution: 'def days_late(expected_day, received_day):\n    late = received_day - expected_day\n    if late < 0:\n        return 0\n    return late', tests: 'assert days_late(10, 13) == 3\nassert days_late(10, 8) == 0\nassert days_late(5, 5) == 0', hint: 'Subtract, and return 0 if the result is negative. (max(0, x) also works.)' }),
    ]),

    c('args', 'Function arguments and defaults', `
      Parameters can have **default values**, used when the caller doesn't pass that argument:

      «««python
      def batches(items, size=1000):        # size defaults to 1000
          ...
      batches(rows)            # size is 1000
      batches(rows, 500)       # size is 500
      batches(rows, size=500)  # same, "keyword argument": clearer to read
      »»»

      **The classic trap: a list as a default value.**
      «««python
      def add_row(row, batch=[]):     # BAD: this list is created ONCE and shared by every call
          batch.append(row)
          return batch
      add_row(1)    # [1]
      add_row(2)    # [1, 2]   the old row is still there!
      »»»
      **The fix:** use None as the default and create the list inside:
      «««python
      def add_row(row, batch=None):
          if batch is None:
              batch = []
          batch.append(row)
          return batch
      »»»
      This is a common interview question: in a worker that runs many jobs, data from one job would leak into the next.
    `, [
      py({ q: 'Write «add_row(row, batch=None)» that appends row to batch and returns it. If no batch is given, start a **new empty list each call** (avoid the shared-default trap).', starter: 'def add_row(row, batch=[]):\n    batch.append(row)\n    return batch', solution: 'def add_row(row, batch=None):\n    if batch is None:\n        batch = []\n    batch.append(row)\n    return batch', tests: 'assert add_row(1) == [1]\nassert add_row(2) == [2]\nassert add_row(3, [9]) == [9, 3]', hint: 'Default to None; inside, if batch is None: batch = []' }),
      py({ q: 'Write «make_path(table, day, layer="bronze")» that returns «"{layer}/{table}/{day}"». Example: «make_path("claims", "2026-11-26")» → «"bronze/claims/2026-11-26"».', starter: 'def make_path(table, day, layer):\n    pass', solution: 'def make_path(table, day, layer="bronze"):\n    return f"{layer}/{table}/{day}"', tests: 'assert make_path("claims", "2026-11-26") == "bronze/claims/2026-11-26"\nassert make_path("claims", "2026-11-26", layer="silver") == "silver/claims/2026-11-26"', hint: 'Give layer a default: layer="bronze", then use an f-string.' }),
    ]),

    c('grouping', 'Patterns: count, sum and group with a dict', `
      This is the plain-Python version of SQL's GROUP BY, and it comes up in almost every Python interview for data roles.

      **Count per group:**
      «««python
      statuses = ["Approved", "Rejected", "Approved"]
      counts = {}
      for s in statuses:
          counts[s] = counts.get(s, 0) + 1     # start at 0 if the key is new
      # {"Approved": 2, "Rejected": 1}
      »»»
      **Sum per group:**
      «««python
      totals = {}
      for claim in claims:
          d = claim["dealer"]
          totals[d] = totals.get(d, 0) + claim["amount"]
      »»»
      **Find the max per group:** keep the best value seen so far for each key, and replace it when you find a bigger one.

      **Why it matters:** "count events per engine", "total amount per dealer" and "latest record per key" are the same pattern. Spark and pandas do the same thing at scale.
    `, [
      py({ q: 'Write «total_per_dealer(claims)» where claims is a list of dicts with «"dealer"» and «"amount"». Return a dict of dealer → total amount.', starter: 'def total_per_dealer(claims):\n    pass', solution: 'def total_per_dealer(claims):\n    totals = {}\n    for c in claims:\n        totals[c["dealer"]] = totals.get(c["dealer"], 0) + c["amount"]\n    return totals', tests: 'rows = [{"dealer": "A", "amount": 100}, {"dealer": "B", "amount": 50}, {"dealer": "A", "amount": 25}]\nassert total_per_dealer(rows) == {"A": 125, "B": 50}\nassert total_per_dealer([]) == {}', hint: 'totals[d] = totals.get(d, 0) + amount' }),
      py({ q: 'Write «latest_per_order(events)». Each event is a dict with «"order_id"», «"status"» and «"ts"» (a number; bigger = later). Return a dict of order_id → the status of its **latest** event. (This is deduplication: keep the latest row per key.)', starter: 'def latest_per_order(events):\n    pass', solution: 'def latest_per_order(events):\n    best = {}\n    for e in events:\n        k = e["order_id"]\n        if k not in best or e["ts"] > best[k]["ts"]:\n            best[k] = e\n    return {k: e["status"] for k, e in best.items()}', tests: 'ev = [{"order_id": 1, "status": "CREATED", "ts": 1}, {"order_id": 1, "status": "SHIPPED", "ts": 3}, {"order_id": 2, "status": "CREATED", "ts": 2}, {"order_id": 1, "status": "PAID", "ts": 2}]\nassert latest_per_order(ev) == {1: "SHIPPED", 2: "CREATED"}', hint: 'Keep the whole best event per key; replace it when you see a bigger ts. Then build the result dict.' }),
    ]),

    c('comprehensions', 'List and dict comprehensions', `
      A **comprehension** builds a list (or dict) in one line. It's shorter than a loop with append, and very common in real code.

      «««python
      amounts = [500, 300, 700]
      doubled = [a * 2 for a in amounts]            # [1000, 600, 1400]
      big     = [a for a in amounts if a > 400]     # [500, 700]   with a filter

      codes = ["d-1", "d-2"]
      clean = [c.upper() for c in codes]            # ["D-1", "D-2"]

      # dict comprehension: key: value
      squares = {n: n * n for n in [1, 2, 3]}       # {1: 1, 2: 4, 3: 9}
      »»»
      Read it as: "**[what to keep] for [each item] in [the list] if [condition]**".

      **When not to use one:** if the logic needs several steps or try/except, a normal loop is clearer.
    `, [
      py({ q: 'Write «approved_ids(claims)» that returns a list of the «"id"» of every claim whose «"status"» is «"Approved"», using a list comprehension.', starter: 'def approved_ids(claims):\n    pass', solution: 'def approved_ids(claims):\n    return [c["id"] for c in claims if c["status"] == "Approved"]', tests: 'rows = [{"id": 1, "status": "Approved"}, {"id": 2, "status": "Rejected"}, {"id": 3, "status": "Approved"}]\nassert approved_ids(rows) == [1, 3]\nassert approved_ids([]) == []', hint: '[c["id"] for c in claims if c["status"] == "Approved"]' }),
      py({ q: 'Write «rename_keys(row, mapping)» that returns a **new dict** where each key is renamed using mapping (keys not in mapping stay the same). Example: «{"cust_id": 1, "amt": 5}» with «{"cust_id": "customer_id"}» → «{"customer_id": 1, "amt": 5}».', starter: 'def rename_keys(row, mapping):\n    pass', solution: 'def rename_keys(row, mapping):\n    return {mapping.get(k, k): v for k, v in row.items()}', tests: 'assert rename_keys({"cust_id": 1, "amt": 5}, {"cust_id": "customer_id"}) == {"customer_id": 1, "amt": 5}\nassert rename_keys({}, {"a": "b"}) == {}', hint: '{mapping.get(k, k): v for k, v in row.items()}' }),
    ]),

    c('sorting', 'Sorting with a key, and min/max by a field', `
      **sorted()** can sort by any field using **key=**, a small function that says what to sort by:

      «««python
      claims = [{"id": 1, "amount": 500}, {"id": 2, "amount": 900}, {"id": 3, "amount": 100}]

      sorted(claims, key=lambda c: c["amount"])                 # smallest amount first
      sorted(claims, key=lambda c: c["amount"], reverse=True)   # biggest first
      max(claims, key=lambda c: c["amount"])                    # the claim with the biggest amount
      »»»
      **lambda** is a tiny unnamed function: lambda c: c["amount"] means "given c, return c['amount']".

      **Sorting by two fields** (for example dealer, then amount): return a tuple.
      «««python
      sorted(claims, key=lambda c: (c["dealer"], c["amount"]))
      »»»
      **Why it matters:** "top N by value", "latest by timestamp" and "sort with a tie-breaker" are the same ideas as ORDER BY and ROW_NUMBER in SQL.
    `, [
      py({ q: 'Write «biggest_claim(claims)» that returns the «"id"» of the claim with the largest «"amount"».', starter: 'def biggest_claim(claims):\n    pass', solution: 'def biggest_claim(claims):\n    return max(claims, key=lambda c: c["amount"])["id"]', tests: 'assert biggest_claim([{"id": 1, "amount": 500}, {"id": 2, "amount": 900}, {"id": 3, "amount": 100}]) == 2', hint: 'max(claims, key=lambda c: c["amount"]) gives the whole dict; then take ["id"].' }),
      py({ q: 'Write «sort_readings(readings)» that sorts readings by «"engine"» ascending, then by «"ts"» ascending, and returns the sorted list.', starter: 'def sort_readings(readings):\n    pass', solution: 'def sort_readings(readings):\n    return sorted(readings, key=lambda r: (r["engine"], r["ts"]))', tests: 'r = [{"engine": 2, "ts": 1}, {"engine": 1, "ts": 5}, {"engine": 1, "ts": 2}]\nassert sort_readings(r) == [{"engine": 1, "ts": 2}, {"engine": 1, "ts": 5}, {"engine": 2, "ts": 1}]', hint: 'key=lambda r: (r["engine"], r["ts"]) sorts by engine first, then ts.' }),
    ]),

    // ---------------------------------------------------------------- 17-22: real-world data handling
    c('errors', 'Error handling with try and except', `
      When something goes wrong, Python raises an **exception** (an error) and stops. **try / except** lets you catch it and decide what to do.

      «««python
      try:
          amount = float("abc")         # this raises a ValueError
      except ValueError:
          amount = None                 # handle it: mark as missing
      »»»
      - Catch the **specific** error you expect (ValueError, KeyError, ZeroDivisionError), not every error.
      - **finally:** runs whether or not there was an error (used for cleanup).
      - **raise** creates an error yourself: raise ValueError("amount can't be negative").

      **The worst thing you can do:**
      «««python
      try:
          load_data()
      except Exception:
          pass          # the error vanishes, and so does your data
      »»»
      **The DE pattern: quarantine bad records.** Process each row; if a row fails, put it aside with the reason instead of crashing the whole job, and continue.
    `, [
      py({ q: 'Write «safe_float(text)» that converts text to a float, but returns «None» if the text isn\'t a valid number (instead of crashing).', starter: 'def safe_float(text):\n    return float(text)', solution: 'def safe_float(text):\n    try:\n        return float(text)\n    except (ValueError, TypeError):\n        return None', tests: 'assert safe_float("12.5") == 12.5\nassert safe_float("abc") is None\nassert safe_float(None) is None', hint: 'Wrap float(text) in try; except ValueError (and TypeError for None): return None.' }),
      py({ q: 'Write «split_good_bad(values)» that tries to convert each text value to an int. Return a tuple «(good, bad)»: good is the list of converted ints, bad is the list of original texts that failed.', starter: 'def split_good_bad(values):\n    pass', solution: 'def split_good_bad(values):\n    good, bad = [], []\n    for v in values:\n        try:\n            good.append(int(v))\n        except ValueError:\n            bad.append(v)\n    return good, bad', tests: 'assert split_good_bad(["1", "x", "3", ""]) == ([1, 3], ["x", ""])\nassert split_good_bad([]) == ([], [])', hint: 'Loop; inside try append int(v) to good; in except ValueError append v to bad.' }),
    ]),

    c('json', 'Working with JSON', `
      **JSON** is the text format APIs and event streams use. In Python it maps neatly onto dicts and lists.

      «««python
      import json

      text = '{"claim_id": 9001, "amount": 500.0, "parts": ["P-1", "P-2"]}'
      data = json.loads(text)          # text -> Python dict ("load string")
      data["parts"][0]                 # "P-1"

      back = json.dumps(data)          # Python -> JSON text ("dump string")
      »»»
      | JSON | Python |
      |---|---|
      | object { } | dict |
      | array [ ] | list |
      | "text" | str |
      | 123 / 1.5 | int / float |
      | true / false | True / False |
      | null | None |

      **JSON Lines** files have one JSON object per line. It's the standard for event dumps, because you can read them one line at a time.

      **Nested JSON:** reach inside step by step, and use .get() for fields that may be missing: data.get("dealer", {}).get("region").
    `, [
      py({ q: 'Write «parse_event(text)» that parses a JSON string and returns the value of its «"engine_id"» field.', starter: 'import json\n\ndef parse_event(text):\n    pass', solution: 'import json\n\ndef parse_event(text):\n    return json.loads(text)["engine_id"]', tests: 'assert parse_event(\'{"engine_id": 77, "temp": 96.4}\') == 77', hint: 'json.loads(text) gives a dict.' }),
      py({ q: 'Each line of a JSON Lines dump is one event. Write «total_amount(lines)» that parses each line (a list of strings) and returns the sum of their «"amount"» fields. **Skip lines that aren\'t valid JSON.**', starter: 'import json\n\ndef total_amount(lines):\n    pass', solution: 'import json\n\ndef total_amount(lines):\n    total = 0\n    for line in lines:\n        try:\n            total += json.loads(line)["amount"]\n        except json.JSONDecodeError:\n            continue\n    return total', tests: 'lines = [\'{"amount": 100}\', \'not json\', \'{"amount": 50}\']\nassert total_amount(lines) == 150', hint: 'Use try/except json.JSONDecodeError around json.loads.' }),
    ]),

    c('csv', 'Reading CSV data', `
      **CSV** is text with one row per line and values separated by commas. **Never split lines on commas yourself:** a value like "Pune, MH" contains a comma inside quotes. Use the **csv** module.

      «««python
      import csv, io

      text = "dealer,city,amount\\nApex,\\"Pune, MH\\",500\\nZen,Delhi,300\\n"
      reader = csv.DictReader(io.StringIO(text))     # each row becomes a dict
      for row in reader:
          print(row["dealer"], row["city"], row["amount"])
      # Apex Pune, MH 500
      # Zen Delhi 300
      »»»
      - **csv.DictReader** uses the header line as the keys.
      - **Every value comes back as text,** so convert amounts with float() or int().
      - **io.StringIO(text)** makes a string behave like a file. With a real file you'd write: with open("claims.csv", newline="", encoding="utf-8") as f: reader = csv.DictReader(f).

      **Common traps:** leading zeros (keep IDs as text), empty values (""), and the file's encoding.
    `, [
      py({ q: 'Write «sum_csv_amounts(text)» that reads CSV text with a header (columns «dealer,amount») and returns the total of the amount column as a float.', starter: 'import csv, io\n\ndef sum_csv_amounts(text):\n    pass', solution: 'import csv, io\n\ndef sum_csv_amounts(text):\n    total = 0.0\n    for row in csv.DictReader(io.StringIO(text)):\n        total += float(row["amount"])\n    return total', tests: 'assert sum_csv_amounts("dealer,amount\\nA,100\\nB,50.5\\n") == 150.5', hint: 'csv.DictReader(io.StringIO(text)), then float(row["amount"]).' }),
      py({ q: 'Write «cities(text)» that reads CSV text with columns «dealer,city» and returns the list of cities. Some cities contain commas inside quotes, like «"Pune, MH"».', starter: 'import csv, io\n\ndef cities(text):\n    return [line.split(",")[1] for line in text.splitlines()[1:]]', solution: 'import csv, io\n\ndef cities(text):\n    return [row["city"] for row in csv.DictReader(io.StringIO(text))]', tests: 'assert cities(\'dealer,city\\nApex,"Pune, MH"\\nZen,Delhi\\n\') == ["Pune, MH", "Delhi"]', hint: 'The starter splits on commas and breaks on quoted values. Use csv.DictReader instead.' }),
    ]),

    c('files', 'Files and the with statement', `
      To read or write a file, use **open()** inside a **with** block. The with block **closes the file automatically**, even if an error happens.

      «««python
      # write
      with open("report.txt", "w", encoding="utf-8") as f:
          f.write("claims: 42\\n")

      # read the whole file
      with open("report.txt", encoding="utf-8") as f:
          text = f.read()

      # read line by line (works for huge files: only one line in memory at a time)
      with open("events.jsonl", encoding="utf-8") as f:
          for line in f:
              process(line)
      »»»
      | Mode | Meaning |
      |---|---|
      | "r" | Read (the default) |
      | "w" | Write: **replaces** the file |
      | "a" | Append to the end |

      - **Always set encoding="utf-8"** so text reads the same on every machine.
      - **line.strip()** removes the newline at the end of each line.
      - **Writing safely:** write to a temporary name and rename it when done, so other jobs never read a half-written file.

      (In these exercises, files are simulated with a list of lines or io.StringIO, which behave the same way as a real file.)
    `, [
      py({ q: 'Write «count_errors(f)» where f is an open file (or anything you can loop over line by line). Return how many lines contain the word «"ERROR"».', starter: 'def count_errors(f):\n    pass', solution: 'def count_errors(f):\n    n = 0\n    for line in f:\n        if "ERROR" in line:\n            n += 1\n    return n', tests: 'import io\nlog = io.StringIO("INFO start\\nERROR disk full\\nINFO done\\nERROR retry\\n")\nassert count_errors(log) == 2', hint: 'Loop with: for line in f, and check "ERROR" in line.' }),
      py({ q: 'Write «non_empty_lines(f)» that returns a list of the lines in f with surrounding spaces and newlines removed, **skipping blank lines**.', starter: 'def non_empty_lines(f):\n    pass', solution: 'def non_empty_lines(f):\n    out = []\n    for line in f:\n        s = line.strip()\n        if s:\n            out.append(s)\n    return out', tests: 'import io\nassert non_empty_lines(io.StringIO("a\\n\\n  b  \\n\\n")) == ["a", "b"]', hint: 'line.strip() removes spaces and the newline; skip it if the result is empty.' }),
    ]),

    c('dates', 'Dates and times with datetime', `
      «««python
      from datetime import datetime, date, timedelta, timezone

      d = date(2026, 11, 26)
      d + timedelta(days=1)                            # date(2026, 11, 27)
      (date(2026, 12, 1) - d).days                     # 5

      ts = datetime.fromisoformat("2026-11-26T10:15:00")   # text -> datetime
      ts.strftime("%Y-%m")                             # "2026-11"  datetime -> text
      datetime.strptime("26/11/2026", "%d/%m/%Y")      # parse with an explicit format
      »»»
      | Code | Means |
      |---|---|
      | %Y | 4-digit year |
      | %m | month 01-12 |
      | %d | day 01-31 |
      | %H:%M | hour and minute |

      - **Always give the format when parsing.** Is 03/04/2026 the 3rd of April or the 4th of March? Never guess.
      - **Time zones:** in pipelines, keep times in UTC (datetime.now(timezone.utc)) and convert to local time only for display.
      - **Don't use datetime.now() to decide which day to process.** Use the run date the orchestrator gives you, so re-running yesterday's job processes yesterday.
    `, [
      py({ q: 'Write «month_of(ts_text)» that takes an ISO timestamp text like «"2026-11-26T10:15:00"» and returns the month as «"2026-11"».', starter: 'from datetime import datetime\n\ndef month_of(ts_text):\n    pass', solution: 'from datetime import datetime\n\ndef month_of(ts_text):\n    return datetime.fromisoformat(ts_text).strftime("%Y-%m")', tests: 'assert month_of("2026-11-26T10:15:00") == "2026-11"\nassert month_of("2025-01-05T00:00:00") == "2025-01"', hint: 'datetime.fromisoformat(...) then .strftime("%Y-%m")' }),
      py({ q: 'Write «days_open(opened, closed)» where both are texts like «"2026-11-01"». If closed is None, use «"2026-11-25"» as the end date. Return the number of days between them.', starter: 'from datetime import date\n\ndef days_open(opened, closed):\n    pass', solution: 'from datetime import date\n\ndef days_open(opened, closed):\n    end = closed if closed is not None else "2026-11-25"\n    return (date.fromisoformat(end) - date.fromisoformat(opened)).days', tests: 'assert days_open("2026-11-01", "2026-11-04") == 3\nassert days_open("2026-11-20", None) == 5', hint: 'date.fromisoformat(text) parses "YYYY-MM-DD"; subtracting dates gives a timedelta with .days.' }),
    ]),

    c('modules', 'Modules and imports: the standard library', `
      A **module** is a file of ready-made code. You bring it in with **import**. Python's standard library already has a lot of useful modules.

      «««python
      import json                         # use as json.loads(...)
      from datetime import date           # bring in one name
      from collections import Counter, defaultdict
      import math as m                    # give it a short name
      »»»
      **Two very handy tools for data work:**

      **Counter** counts things for you:
      «««python
      from collections import Counter
      Counter(["Approved", "Rejected", "Approved"])     # Counter({"Approved": 2, "Rejected": 1})
      Counter(statuses).most_common(1)                  # [("Approved", 2)]
      »»»
      **defaultdict** creates a default value for new keys automatically:
      «««python
      from collections import defaultdict
      by_dealer = defaultdict(list)            # new keys start as an empty list
      for c in claims:
          by_dealer[c["dealer"]].append(c["id"])
      »»»
      **Installing outside libraries** (pandas, requests, pyspark): pip install pandas, inside a virtual environment, with versions pinned so every run uses the same version.
    `, [
      py({ q: 'Write «most_common_status(statuses)» that returns the status that appears most often, using «collections.Counter».', starter: 'def most_common_status(statuses):\n    pass', solution: 'from collections import Counter\n\ndef most_common_status(statuses):\n    return Counter(statuses).most_common(1)[0][0]', tests: 'assert most_common_status(["A", "R", "A", "S", "A"]) == "A"', hint: 'Counter(statuses).most_common(1) returns [(value, count)].' }),
      py({ q: 'Write «claims_by_dealer(claims)» that returns a dict of dealer → list of claim ids (in the original order), using «defaultdict(list)». Return a normal dict.', starter: 'def claims_by_dealer(claims):\n    pass', solution: 'from collections import defaultdict\n\ndef claims_by_dealer(claims):\n    out = defaultdict(list)\n    for c in claims:\n        out[c["dealer"]].append(c["id"])\n    return dict(out)', tests: 'rows = [{"id": 1, "dealer": "A"}, {"id": 2, "dealer": "B"}, {"id": 3, "dealer": "A"}]\nassert claims_by_dealer(rows) == {"A": [1, 3], "B": [2]}', hint: 'out = defaultdict(list); out[dealer].append(id); return dict(out)' }),
    ]),

    // ---------------------------------------------------------------- 23-25: DE-level Python
    c('classes', 'Classes basics and dataclasses', `
      A **class** is a template for creating objects that bundle **data** (attributes) and **behaviour** (methods).

      «««python
      class Claim:
          def __init__(self, claim_id, amount):     # runs when you create a Claim
              self.claim_id = claim_id              # self = this particular object
              self.amount = amount

          def is_large(self):                       # a method
              return self.amount >= 100000

      c = Claim(9001, 150000)
      c.amount          # 150000
      c.is_large()      # True
      »»»
      **dataclasses** write the boring parts for you. They're ideal for simple records like events or config:
      «««python
      from dataclasses import dataclass

      @dataclass
      class Reading:
          engine_id: int
          temp_c: float

      r = Reading(77, 96.4)      # Reading(engine_id=77, temp_c=96.4)
      r.temp_c                   # 96.4
      »»»
      **How much does a DE 1 need?** Know how to read and write simple classes and dataclasses. Most pipeline code is functions plus a few small classes.
    `, [
      py({ q: 'Complete the class: give «Claim» a method «is_large()» that returns True when amount ≥ 100000.', starter: 'class Claim:\n    def __init__(self, claim_id, amount):\n        self.claim_id = claim_id\n        self.amount = amount\n\n    def is_large(self):\n        pass', solution: 'class Claim:\n    def __init__(self, claim_id, amount):\n        self.claim_id = claim_id\n        self.amount = amount\n\n    def is_large(self):\n        return self.amount >= 100000', tests: 'assert Claim(1, 150000).is_large() is True\nassert Claim(2, 500).is_large() is False', hint: 'Inside a method, use self.amount.' }),
      py({ q: 'Create a dataclass «Reading» with fields «engine_id» (int) and «temp_c» (float), and a method «is_hot()» that returns True when temp_c > 95.', starter: 'from dataclasses import dataclass\n\n# define Reading here\n', solution: 'from dataclasses import dataclass\n\n@dataclass\nclass Reading:\n    engine_id: int\n    temp_c: float\n\n    def is_hot(self):\n        return self.temp_c > 95', tests: 'r = Reading(77, 96.4)\nassert r.engine_id == 77\nassert r.is_hot() is True\nassert Reading(1, 80.0).is_hot() is False', hint: '@dataclass above class Reading, the two fields with types, then def is_hot(self).' }),
    ]),

    c('generators', 'Generators: processing big data piece by piece', `
      A normal function builds the whole result and returns it at once. A **generator** gives back items **one at a time** using **yield**, so it never holds everything in memory.

      «««python
      def read_big_file(path):
          with open(path, encoding="utf-8") as f:
              for line in f:
                  yield line          # hand back one line, pause, continue when asked

      for line in read_big_file("events.jsonl"):     # works even for a 50 GB file
          process(line)
      »»»
      **Batching** (grouping rows into chunks of, say, 5,000 to write to a database) is a classic generator:
      «««python
      def batched(items, size):
          batch = []
          for x in items:
              batch.append(x)
              if len(batch) == size:
                  yield batch
                  batch = []
          if batch:
              yield batch          # don't forget the last, smaller batch
      »»»
      - **A generator can be used only once.** Loop over it a second time and you get nothing.
      - **Why a DE cares:** processing a 50 GB file on an 8 GB laptop is impossible with readlines(), but easy with a generator.
    `, [
      py({ q: 'Write a generator «batched(items, size)» that yields lists of up to «size» items. The last batch may be smaller.', starter: 'def batched(items, size):\n    pass', solution: 'def batched(items, size):\n    batch = []\n    for x in items:\n        batch.append(x)\n        if len(batch) == size:\n            yield batch\n            batch = []\n    if batch:\n        yield batch', tests: 'assert list(batched([1, 2, 3, 4, 5], 2)) == [[1, 2], [3, 4], [5]]\nassert list(batched([], 3)) == []\nimport types\nassert isinstance(batched([1], 1), types.GeneratorType)', hint: 'Fill a list, yield it when it reaches size, start a new one, and yield any leftovers at the end.' }),
      py({ q: 'Write a generator «parse_valid(lines)» that yields «int(line)» for each line that is a valid whole number, and silently skips the others.', starter: 'def parse_valid(lines):\n    return [int(x) for x in lines]', solution: 'def parse_valid(lines):\n    for line in lines:\n        try:\n            yield int(line)\n        except ValueError:\n            continue', tests: 'assert list(parse_valid(["1", "x", "3"])) == [1, 3]\nimport types\nassert isinstance(parse_valid([]), types.GeneratorType)', hint: 'Use yield inside a for loop with try/except ValueError.' }),
    ]),

    c('pandasidea', 'Tabular data: filter, group and join (the pandas idea)', `
      In real work you'll use **pandas** (or Polars, or PySpark) for tables. The ideas are exactly what you've practised: **filter rows, pick columns, group and aggregate, join**.

      **pandas in 30 seconds** (for reading; pandas can't run in this browser editor):
      «««python
      import pandas as pd
      df = pd.read_csv("claims.csv")                       # load a table
      df[df["status"] == "Approved"]                       # filter rows
      df[["claim_id", "amount"]]                           # pick columns
      df.groupby("dealer")["amount"].sum()                 # total per dealer
      df.merge(dealers, on="dealer", how="left")           # join (like LEFT JOIN)
      df["amount"].fillna(0)                               # replace missing values
      df.drop_duplicates("claim_id")                       # remove duplicate keys
      »»»
      **Two pandas rules interviewers ask about:**
      - **Vectorise, don't loop:** df["net"] = df["amount"] - df["tax"] runs fast, in C. df.apply(..., axis=1) and iterrows() run Python on every row and are 100× slower.
      - **merge can multiply rows** if the key repeats on the other side, just like a SQL join. Use validate="many_to_one" to catch it.

      **The same logic in plain Python** (what these exercises use): a join is a dict lookup, and a group-by is a dict of totals.
      «««python
      region = {d["dealer"]: d["region"] for d in dealers}          # dealer -> region lookup
      for c in claims:
          c["region"] = region.get(c["dealer"], "Unknown")          # LEFT JOIN with a default
      »»»
    `, [
      py({ q: 'Write «join_region(claims, dealers)». Add a «"region"» key to each claim dict (from the dealer with the same «"dealer"» code), using «"Unknown"» when the dealer isn\'t found. Return the list of claims. (This is a LEFT JOIN.)', starter: 'def join_region(claims, dealers):\n    pass', solution: 'def join_region(claims, dealers):\n    region = {d["dealer"]: d["region"] for d in dealers}\n    out = []\n    for c in claims:\n        out.append({**c, "region": region.get(c["dealer"], "Unknown")})\n    return out', tests: 'claims = [{"id": 1, "dealer": "A"}, {"id": 2, "dealer": "Z"}]\ndealers = [{"dealer": "A", "region": "West"}]\nassert join_region(claims, dealers) == [{"id": 1, "dealer": "A", "region": "West"}, {"id": 2, "dealer": "Z", "region": "Unknown"}]', hint: 'Build a dealer -> region dict first, then look up each claim with .get(code, "Unknown").' }),
      py({ q: 'Write «approved_total_by_region(claims)» where each claim has «"region"», «"status"» and «"amount"». Return a dict of region → total amount of **Approved** claims only, with totals rounded to 2 decimals.', starter: 'def approved_total_by_region(claims):\n    pass', solution: 'def approved_total_by_region(claims):\n    totals = {}\n    for c in claims:\n        if c["status"] != "Approved":\n            continue\n        totals[c["region"]] = totals.get(c["region"], 0) + c["amount"]\n    return {k: round(v, 2) for k, v in totals.items()}', tests: 'rows = [{"region": "West", "status": "Approved", "amount": 100.555}, {"region": "West", "status": "Rejected", "amount": 999}, {"region": "North", "status": "Approved", "amount": 50}, {"region": "West", "status": "Approved", "amount": 10}]\nassert approved_total_by_region(rows) == {"West": 110.56, "North": 50}', hint: 'Filter (skip non-Approved), group with a dict, then round each total.' }),
    ]),
    // ---------------------------------------------------------------- Cummins DE 1 interview patterns
    ...require('./py50-cummins.cjs'),
  ],
};
