// Cummins DE 1 interview patterns for "Python in 50": each concept teaches the pattern, then a warm-up,
// then the exact question type asked. Plain Python only (runs in the browser).
const { py, learn } = require('./_h.cjs');
const c = (id, title, md, questions) => ({ id, title, md: learn(title, md).md, questions });

module.exports = [
  c('cu-parse', 'Cummins 1: parse malformed sensor log lines', `
    **The pattern:** raw lines of text come in from devices or files. You **split** each line into fields, **convert** the types, **skip** the bad lines without crashing, and **count** what you skipped (so nothing disappears silently).

    ## The tools

    - «line.split(",")» splits text into a list of fields: «"ENG-104,2026-11-29T10:15:00,88.5,OK".split(",")» gives «["ENG-104", "2026-11-29T10:15:00", "88.5", "OK"]».
    - «len(parts) != 4»: wrong number of fields, so the line is malformed.
    - «.strip()» removes spaces around a field. An empty string «""» means the value is missing.
    - «float(text)» converts text to a number. If the text isn't a number (like «"abc"»), Python **raises a ValueError**. You catch it with **try/except**, so one bad line doesn't stop the whole file.

    «««python
    def parse_lines(lines):
        good, skipped = [], 0
        for line in lines:
            parts = line.split(",")
            if len(parts) != 4:          # wrong shape
                skipped += 1
                continue                 # go to the next line
            engine, ts, temp, status = [p.strip() for p in parts]
            try:
                temp = float(temp)       # "" or "abc" raise ValueError
            except ValueError:
                skipped += 1
                continue
            good.append({"engine_id": engine, "ts": ts, "temp": temp, "status": status})
        return good, skipped
    »»»
    **Why count the skipped rows:** in a real pipeline the count goes into logs or a quality check. A sudden jump in skipped rows means the source changed. Even better, keep the bad lines with a reason (a dead-letter list), which is Cummins 6.

    **Big files:** for a 10 GB log you'd loop over the file object («for line in f:»), which reads one line at a time, instead of loading everything into memory. The logic stays exactly the same.
  `, [
    py({ q: 'Warm-up: write «to_float_or_none(text)» that returns the text as a **float**, or **None** if it is empty or not a number. Use try/except.', starter: 'def to_float_or_none(text):\n    pass', solution: 'def to_float_or_none(text):\n    try:\n        return float(text)\n    except ValueError:\n        return None', tests: 'assert to_float_or_none("88.5") == 88.5\nassert to_float_or_none("") is None\nassert to_float_or_none("abc") is None\nassert to_float_or_none(" 90 ") == 90.0', hint: 'float(" 90 ") works (spaces are allowed); float("") and float("abc") raise ValueError.' }),
    py({ q: '**Interview question:** write «parse_telemetry(lines)». Each line looks like «"ENG-104,2026-11-29T10:15:00,88.5,OK"» (engine_id, timestamp, temperature, status). Parse valid lines into dicts with keys «engine_id, ts, temp (float), status». **Skip** lines that don\'t have exactly 4 fields, or whose temperature is missing or not a number. Return a tuple «(records, skipped_count)».', starter: 'def parse_telemetry(lines):\n    records = []\n    skipped = 0\n    # your code\n    return records, skipped', solution: 'def parse_telemetry(lines):\n    records = []\n    skipped = 0\n    for line in lines:\n        parts = [p.strip() for p in line.split(",")]\n        if len(parts) != 4:\n            skipped += 1\n            continue\n        engine, ts, temp, status = parts\n        try:\n            temp = float(temp)\n        except ValueError:\n            skipped += 1\n            continue\n        records.append({"engine_id": engine, "ts": ts, "temp": temp, "status": status})\n    return records, skipped', tests: 'lines = ["ENG-104,2026-11-29T10:15:00,88.5,OK", "ENG-105,2026-11-29T10:16:00,,OK", "ENG-106,2026-11-29T10:17:00,hot,WARN", "garbage", "ENG-107,2026-11-29T10:18:00,91,WARN"]\nrecs, skipped = parse_telemetry(lines)\nassert skipped == 3, skipped\nassert len(recs) == 2\nassert recs[0] == {"engine_id": "ENG-104", "ts": "2026-11-29T10:15:00", "temp": 88.5, "status": "OK"}, recs[0]\nassert recs[1]["temp"] == 91.0\nassert parse_telemetry([]) == ([], 0)', hint: 'split(","), check len == 4, then float() inside try/except; count every skip.' }),
  ]),

  c('cu-groupagg', 'Cummins 2: group and aggregate with dictionaries', `
    **The pattern:** Python's version of «GROUP BY»: walk through records once and build a **dict keyed by the group** (engine_id, plant, dealer), updating counts and collections as you go.

    ## The building blocks

    - **Counting:** «counts[key] = counts.get(key, 0) + 1». «.get(key, 0)» returns 0 the first time the key is seen.
    - **Collecting unique values:** use a **set**, which ignores duplicates automatically: «codes.setdefault(key, set()).add(code)». «setdefault» creates the empty set the first time.
    - **Sorting at the end:** sets have no order, so convert with «sorted(the_set)» when you build the result.

    «««python
    def faults_by_engine(pairs):
        counts, codes = {}, {}
        for engine_id, fault in pairs:
            counts[engine_id] = counts.get(engine_id, 0) + 1
            codes.setdefault(engine_id, set()).add(fault)
        return {e: {"total": counts[e], "codes": sorted(codes[e])} for e in counts}
    »»»
    **Shortcuts worth naming:** «collections.Counter» counts things for you, and «collections.defaultdict(set)» creates the empty set automatically. Interviewers are happy with either, but be able to write the plain-dict version too.

    **SQL equivalent:** «SELECT engine_id, COUNT(*), GROUP_CONCAT(DISTINCT fault_code ORDER BY fault_code) FROM faults GROUP BY engine_id». Saying this shows you see the link.
  `, [
    py({ q: 'Warm-up: write «count_by_plant(plants)» that takes a list of plant codes like «["PUN", "JAM", "PUN"]» and returns a dict of counts, e.g. «{"PUN": 2, "JAM": 1}». Use «.get()».', starter: 'def count_by_plant(plants):\n    counts = {}\n    # your code\n    return counts', solution: 'def count_by_plant(plants):\n    counts = {}\n    for p in plants:\n        counts[p] = counts.get(p, 0) + 1\n    return counts', tests: 'assert count_by_plant(["PUN", "JAM", "PUN"]) == {"PUN": 2, "JAM": 1}\nassert count_by_plant([]) == {}', hint: 'counts[p] = counts.get(p, 0) + 1' }),
    py({ q: '**Interview question:** given a list of «(engine_id, fault_code)» tuples, write «fault_summary(pairs)» returning a dict mapping each engine_id to «{"total": <fault count>, "codes": <sorted list of unique fault codes>}».', starter: 'def fault_summary(pairs):\n    pass', solution: 'def fault_summary(pairs):\n    counts, codes = {}, {}\n    for engine_id, fault in pairs:\n        counts[engine_id] = counts.get(engine_id, 0) + 1\n        codes.setdefault(engine_id, set()).add(fault)\n    return {e: {"total": counts[e], "codes": sorted(codes[e])} for e in counts}', tests: 'pairs = [("E1", "P0420"), ("E2", "P0300"), ("E1", "P0171"), ("E1", "P0420"), ("E3", "P0101")]\nout = fault_summary(pairs)\nassert out["E1"] == {"total": 3, "codes": ["P0171", "P0420"]}, out["E1"]\nassert out["E2"] == {"total": 1, "codes": ["P0300"]}\nassert len(out) == 3\nassert fault_summary([]) == {}', hint: 'One dict for counts (.get), one dict of sets (setdefault(...).add), then sorted() when building the result.' }),
  ]),

  c('cu-latest', 'Cummins 3: deduplicate records, keeping the latest', `
    **The pattern:** a feed sends the same record several times (dealer updates, CRM changes). Keep **one record per ID**, the one with the **latest timestamp**. This is Python's version of the SQL ROW_NUMBER dedupe.

    ## How to do it in one pass

    Keep a dict «latest» keyed by the ID. For each record:
    - if the ID isn't in the dict yet, store the record;
    - if it is, **replace** it only if this record is newer.

    «««python
    def latest_per_dealer(rows):
        latest = {}
        for r in rows:
            key = r["dealer_id"]
            if key not in latest or r["updated_at"] > latest[key]["updated_at"]:
                latest[key] = r
        return list(latest.values())
    »»»

    ## Why comparing timestamp strings works (and when it doesn't)

    ISO timestamps like «"2026-11-29T10:15:00"» sort correctly **as text**, because the biggest unit (year) comes first and every part has a fixed width. Formats like «"29/11/2026"» do **not** sort correctly as text. Convert them with «datetime.strptime» first. Say this in the interview; it shows care.

    **Ties:** if two records have the exact same updated_at, decide on purpose (e.g. keep the first seen, using a strict «>» as above, or the last seen, using «>=»).

    **Alternative:** sort by updated_at, then build a dict so later records overwrite earlier ones: «{r["dealer_id"]: r for r in sorted(rows, key=lambda r: r["updated_at"])}». It's shorter, but sorting costs more than one pass.
  `, [
    py({ q: 'Warm-up: write «newest(a, b)» that takes two ISO timestamp strings and returns the **later** one.', starter: 'def newest(a, b):\n    pass', solution: 'def newest(a, b):\n    return a if a >= b else b', tests: 'assert newest("2026-11-29T10:00:00", "2026-11-28T23:59:59") == "2026-11-29T10:00:00"\nassert newest("2026-01-01T00:00:00", "2026-02-01T00:00:00") == "2026-02-01T00:00:00"', hint: 'ISO timestamps compare correctly as text, so a >= b works (max(a, b) too).' }),
    py({ q: '**Interview question:** given a list of dealer update dicts («dealer_id, city, updated_at» with ISO timestamps), write «dedupe_dealers(rows)» that removes duplicate dealer_ids, keeping only the dict with the **latest updated_at**. Return the kept dicts **sorted by dealer_id**.', starter: 'def dedupe_dealers(rows):\n    pass', solution: 'def dedupe_dealers(rows):\n    latest = {}\n    for r in rows:\n        k = r["dealer_id"]\n        if k not in latest or r["updated_at"] > latest[k]["updated_at"]:\n            latest[k] = r\n    return sorted(latest.values(), key=lambda r: r["dealer_id"])', tests: 'rows = [\n {"dealer_id": "D2", "city": "Pune", "updated_at": "2026-11-01T09:00:00"},\n {"dealer_id": "D1", "city": "Nagpur", "updated_at": "2026-10-01T09:00:00"},\n {"dealer_id": "D2", "city": "Mumbai", "updated_at": "2026-11-20T09:00:00"},\n {"dealer_id": "D1", "city": "Nashik", "updated_at": "2026-09-01T09:00:00"},\n {"dealer_id": "D3", "city": "Goa", "updated_at": "2026-08-01T09:00:00"}]\nout = dedupe_dealers(rows)\nassert [r["dealer_id"] for r in out] == ["D1", "D2", "D3"], out\nassert out[0]["city"] == "Nagpur" and out[1]["city"] == "Mumbai", out\nassert dedupe_dealers([]) == []', hint: 'Dict keyed by dealer_id; replace when the new updated_at is greater; sorted(..., key=lambda r: r["dealer_id"]) at the end.' }),
  ]),

  c('cu-flatten', 'Cummins 4: flatten nested JSON into rows', `
    **The pattern:** APIs return **nested** JSON (a report containing a list of parts). Tables and Spark want **flat rows**. You turn **one parent with N children into N rows**, copying the parent's fields onto each child row.

    ## What nested looks like

    «««python
    report = {"report_id": "R1", "engine_id": "E-7",
              "replaced_parts": [{"part_no": "P-10", "cost": 1200.0},
                                 {"part_no": "P-22", "cost": 300.0}]}
    »»»
    Flattened, that's two rows:
    «««python
    {"report_id": "R1", "engine_id": "E-7", "part_no": "P-10", "cost": 1200.0}
    {"report_id": "R1", "engine_id": "E-7", "part_no": "P-22", "cost": 300.0}
    »»»

    ## How: a loop inside a loop

    «««python
    rows = []
    for rep in reports:                                   # each parent
        for part in rep.get("replaced_parts") or []:      # each child
            rows.append({"report_id": rep["report_id"], "engine_id": rep["engine_id"],
                         "part_no": part["part_no"], "cost": part["cost"]})
    »»»
    **Edge cases interviewers look for:**
    - **The list is missing or None:** «rep.get("replaced_parts") or []» treats both as "no parts", instead of crashing.
    - **A report with no parts:** decide on purpose. Drop it (like an INNER JOIN), or keep one row with None for the part fields (like a LEFT JOIN). Say which and why.
    - **Text JSON:** if the data arrives as a string, «json.loads(text)» turns it into Python dicts and lists first.

    **Same idea elsewhere:** in Spark this is «explode()», and in SQL it's joining a parent table to a child table.
  `, [
    py({ q: 'Warm-up: write «part_numbers(report)» that returns the list of «part_no» values from one report\'s «replaced_parts» list, or an **empty list** if the key is missing or None.', starter: 'def part_numbers(report):\n    pass', solution: 'def part_numbers(report):\n    return [p["part_no"] for p in (report.get("replaced_parts") or [])]', tests: 'assert part_numbers({"replaced_parts": [{"part_no": "P-1", "cost": 1}, {"part_no": "P-2", "cost": 2}]}) == ["P-1", "P-2"]\nassert part_numbers({"report_id": "R9"}) == []\nassert part_numbers({"replaced_parts": None}) == []', hint: 'report.get("replaced_parts") or [] handles both missing and None.' }),
    py({ q: '**Interview question:** given a list of nested service reports (each has «report_id, engine_id» and a list «replaced_parts» of dicts with «part_no, cost»), write «flatten_reports(reports)» that returns flat rows with keys «report_id, engine_id, part_no, cost», one per replaced part. Reports with no parts (missing, None or empty list) produce **no rows**.', starter: 'def flatten_reports(reports):\n    rows = []\n    # your code\n    return rows', solution: 'def flatten_reports(reports):\n    rows = []\n    for rep in reports:\n        for part in rep.get("replaced_parts") or []:\n            rows.append({"report_id": rep["report_id"], "engine_id": rep["engine_id"], "part_no": part["part_no"], "cost": part["cost"]})\n    return rows', tests: 'reports = [\n {"report_id": "R1", "engine_id": "E-7", "replaced_parts": [{"part_no": "P-10", "cost": 1200.0}, {"part_no": "P-22", "cost": 300.0}]},\n {"report_id": "R2", "engine_id": "E-9", "replaced_parts": []},\n {"report_id": "R3", "engine_id": "E-9"},\n {"report_id": "R4", "engine_id": "E-1", "replaced_parts": [{"part_no": "P-5", "cost": 80.5}]}]\nrows = flatten_reports(reports)\nassert len(rows) == 3, rows\nassert rows[0] == {"report_id": "R1", "engine_id": "E-7", "part_no": "P-10", "cost": 1200.0}\nassert rows[2]["report_id"] == "R4" and rows[2]["cost"] == 80.5\nassert flatten_reports([]) == []', hint: 'Outer loop over reports, inner loop over rep.get("replaced_parts") or [], append a new dict per part.' }),
  ]),

  c('cu-enrich', 'Cummins 5: enrich records with a lookup (an in-memory join)', `
    **The pattern:** add details from **master data** to transaction records (city of each plant to each shipment). This is a **join**, done in Python with a **dict as a lookup table**.

    ## Step 1: build the lookup once

    «««python
    city_by_plant = {p["plant_id"]: p["city"] for p in plants}
    # {"PL1": "Pune", "PL2": "Jamshedpur"}
    »»»
    *Why a dict?* Looking up a key in a dict is instant, no matter how big it is. Searching the plants list for every shipment would be slow: a loop inside a loop, which grows as rows × plants.

    ## Step 2: enrich each record, with a default

    «««python
    for s in shipments:
        city = city_by_plant.get(s["plant_id"], "UNKNOWN")   # default if missing
    »»»
    - «.get(key, default)» returns the default instead of crashing with a KeyError.
    - Copy the record before adding fields («{**s, "city": city}») so you don't change the caller's data.

    ## Step 3: report the orphans

    **Orphan** records point to a key that doesn't exist in the master data (plant PL9 isn't in the plants list). In SQL that's the LEFT JOIN anti-join from SQL Cummins 1. Collect them, because they usually mean the master data is behind or the source has a bad code. **Report them; don't hide them.**

    **Interview sentence:** "I build a dict from the master data for constant-time lookups, enrich with .get and a default, and collect orphan keys for a data-quality report."
  `, [
    py({ q: 'Warm-up: write «build_lookup(plants)» that turns a list of dicts with «plant_id, city» into a dict «{plant_id: city}».', starter: 'def build_lookup(plants):\n    pass', solution: 'def build_lookup(plants):\n    return {p["plant_id"]: p["city"] for p in plants}', tests: 'assert build_lookup([{"plant_id": "PL1", "city": "Pune"}, {"plant_id": "PL2", "city": "Jamshedpur"}]) == {"PL1": "Pune", "PL2": "Jamshedpur"}\nassert build_lookup([]) == {}', hint: 'A dict comprehension: {p["plant_id"]: p["city"] for p in plants}' }),
    py({ q: '**Interview question:** given «shipments» (dicts with «shipment_id, plant_id, units») and «plants» (dicts with «plant_id, city»), write «enrich(shipments, plants)» that returns a tuple «(enriched, orphan_plant_ids)». Each enriched shipment is a **new** dict with all its fields plus «city» («"UNKNOWN"» if the plant is missing). «orphan_plant_ids» is a **sorted list of unique** plant_ids not found in plants. Don\'t modify the input dicts.', starter: 'def enrich(shipments, plants):\n    pass', solution: 'def enrich(shipments, plants):\n    city_by_plant = {p["plant_id"]: p["city"] for p in plants}\n    enriched, orphans = [], set()\n    for s in shipments:\n        if s["plant_id"] not in city_by_plant:\n            orphans.add(s["plant_id"])\n        enriched.append({**s, "city": city_by_plant.get(s["plant_id"], "UNKNOWN")})\n    return enriched, sorted(orphans)', tests: 'plants = [{"plant_id": "PL1", "city": "Pune"}, {"plant_id": "PL2", "city": "Jamshedpur"}]\nships = [{"shipment_id": 1, "plant_id": "PL1", "units": 10}, {"shipment_id": 2, "plant_id": "PL9", "units": 5}, {"shipment_id": 3, "plant_id": "PL2", "units": 7}, {"shipment_id": 4, "plant_id": "PL9", "units": 1}]\nout, orphans = enrich(ships, plants)\nassert [r["city"] for r in out] == ["Pune", "UNKNOWN", "Jamshedpur", "UNKNOWN"], out\nassert out[0] == {"shipment_id": 1, "plant_id": "PL1", "units": 10, "city": "Pune"}\nassert orphans == ["PL9"], orphans\nassert "city" not in ships[0], "input was modified"', hint: 'Lookup dict first; {**s, "city": ...} makes a new dict; a set for orphans, sorted() at the end.' }),
  ]),

  c('cu-validate', 'Cummins 6: validation gate, split valid and quarantined records', `
    **The pattern:** before data enters a clean table, a **validation gate** checks every record. Good records go on; bad records go to a **quarantine** (dead-letter) list **with the reason**, so nothing is silently lost and someone can fix the source. This is exactly your project's silver layer and dead-letter table, in plain Python.

    ## How to write the checks

    - Write **one small check per rule**, and record **which rule failed**.
    - **Check the type before the range:** «0 <= rpm <= 5000» crashes if rpm is None or a string, so first check «isinstance(rpm, (int, float))».
    - **Empty vs missing:** «not r.get("engine_id")» catches a missing key, None and an empty string «""» in one go. Add «.strip()» if spaces-only values should count as empty.
    - **Return both lists,** so the caller can write the clean rows and the rejects (and count them for monitoring).

    «««python
    def check(r):
        engine = r.get("engine_id")
        if not engine or not str(engine).strip():
            return "MISSING_ENGINE_ID"
        rpm = r.get("rpm")
        if not isinstance(rpm, (int, float)) or isinstance(rpm, bool):
            return "RPM_NOT_NUMERIC"
        if not 0 <= rpm <= 5000:
            return "RPM_OUT_OF_RANGE"
        return None                      # None means "passed"
    »»»
    **A subtle Python fact:** True and False count as ints (True == 1), so «isinstance(True, int)» is True. Excluding bool avoids accepting «rpm=True». Mentioning this is a nice touch, but don't get stuck on it.

    **Interview sentence:** "My validation gate splits each batch into clean and rejected records, attaches a reason code to each reject, writes rejects to a quarantine table and alerts if the reject rate jumps."
  `, [
    py({ q: 'Warm-up: write «rpm_ok(rpm)» that returns True only if rpm is a number (int or float, not bool) **between 0 and 5000 inclusive**; otherwise False (including None and strings).', starter: 'def rpm_ok(rpm):\n    pass', solution: 'def rpm_ok(rpm):\n    if isinstance(rpm, bool) or not isinstance(rpm, (int, float)):\n        return False\n    return 0 <= rpm <= 5000', tests: 'assert rpm_ok(0) and rpm_ok(5000) and rpm_ok(1500.5)\nassert not rpm_ok(-1) and not rpm_ok(5001)\nassert not rpm_ok(None) and not rpm_ok("1500") and not rpm_ok(True)', hint: 'Check the type first (and exclude bool), then the range.' }),
    py({ q: '**Interview question:** write «validate_batch(records)» that checks each record: «engine_id» must be non-empty (not missing, None, or blank), and «rpm» must be a number between 0 and 5000. Return «(clean_records, rejected)» where «rejected» is a list of «(record, reason)» tuples. Reasons: «"MISSING_ENGINE_ID"» (checked first), «"RPM_NOT_NUMERIC"», «"RPM_OUT_OF_RANGE"».', starter: 'def validate_batch(records):\n    clean, rejected = [], []\n    # your code\n    return clean, rejected', solution: 'def validate_batch(records):\n    clean, rejected = [], []\n    for r in records:\n        engine = r.get("engine_id")\n        rpm = r.get("rpm")\n        if not engine or not str(engine).strip():\n            rejected.append((r, "MISSING_ENGINE_ID"))\n        elif isinstance(rpm, bool) or not isinstance(rpm, (int, float)):\n            rejected.append((r, "RPM_NOT_NUMERIC"))\n        elif not 0 <= rpm <= 5000:\n            rejected.append((r, "RPM_OUT_OF_RANGE"))\n        else:\n            clean.append(r)\n    return clean, rejected', tests: 'batch = [{"engine_id": "E1", "rpm": 1500}, {"engine_id": "", "rpm": 1200}, {"engine_id": "E3", "rpm": 7000}, {"engine_id": "E4", "rpm": "fast"}, {"rpm": 100}, {"engine_id": "  ", "rpm": 10}, {"engine_id": "E7", "rpm": 0}]\nclean, rej = validate_batch(batch)\nassert [r["engine_id"] for r in clean] == ["E1", "E7"], clean\nassert [reason for _, reason in rej] == ["MISSING_ENGINE_ID", "RPM_OUT_OF_RANGE", "RPM_NOT_NUMERIC", "MISSING_ENGINE_ID", "MISSING_ENGINE_ID"], rej\nassert rej[1][0]["engine_id"] == "E3"\nassert validate_batch([]) == ([], [])', hint: 'if / elif chain: engine check first, then type, then range; else append to clean.' }),
  ]),
];
