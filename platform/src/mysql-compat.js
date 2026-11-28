/* MySQL-style SQL on SQLite.
 * Practice SQL is written in MySQL 8 style; the in-browser engine is SQLite (sql.js). This file:
 *   1. translate(code): rewrites MySQL-only syntax to SQLite (outside string literals and comments)
 *   2. register(db): adds MySQL functions SQLite lacks (DATE_FORMAT, DATEDIFF, TIMESTAMPDIFF, DATE_ADD, YEAR, ...)
 * Used by the browser worker (importScripts) and by the content checker (Node require), so both behave the same.
 */
(function (root) {
  'use strict';

  // ---------------------------------------------------------------- text rewrites
  const UNITS = 'MICROSECOND|SECOND|MINUTE|HOUR|DAY|WEEK|MONTH|QUARTER|YEAR';

  function mask(code) {
    // replace string literals and comments with placeholders so rewrites never touch them
    const saved = [];
    let out = '', i = 0;
    while (i < code.length) {
      const ch = code[i], nx = code[i + 1];
      if (ch === "'" || ch === '"') {
        let j = i + 1;
        while (j < code.length) { if (code[j] === ch) { if (code[j + 1] === ch) { j += 2; continue; } break; } if (code[j] === '\\') j++; j++; }
        saved.push(code.slice(i, j + 1)); out += '\u0001' + (saved.length - 1) + '\u0002'; i = j + 1;
      } else if (ch === '-' && nx === '-') {
        let j = code.indexOf('\n', i); if (j < 0) j = code.length;
        saved.push(code.slice(i, j)); out += '\u0001' + (saved.length - 1) + '\u0002'; i = j;
      } else if (ch === '#') {
        let j = code.indexOf('\n', i); if (j < 0) j = code.length;
        saved.push('--' + code.slice(i + 1, j)); out += '\u0001' + (saved.length - 1) + '\u0002'; i = j;
      } else if (ch === '/' && nx === '*') {
        let j = code.indexOf('*/', i + 2); j = j < 0 ? code.length : j + 2;
        saved.push(code.slice(i, j)); out += '\u0001' + (saved.length - 1) + '\u0002'; i = j;
      } else { out += ch; i++; }
    }
    return { text: out, restore: s => s.replace(/\u0001(\d+)\u0002/g, (_, n) => saved[+n]) };
  }

  function rewriteUpsert(stmt) {
    if (!/ON\s+DUPLICATE\s+KEY\s+UPDATE/i.test(stmt)) return stmt;
    const parts = stmt.split(/ON\s+DUPLICATE\s+KEY\s+UPDATE/i);
    const head = parts[0], set = parts.slice(1).join('').replace(/\bVALUES\s*\(\s*([\w`]+)\s*\)/gi, 'excluded.$1');
    // INSERT ... SELECT needs "WHERE true" before ON CONFLICT in SQLite (parser ambiguity): wrap the select
    const m = /^(\s*INSERT\s+INTO\s+[\w.`"]+\s*(?:\([^)]*\))?)\s*((?:SELECT|WITH)\b[\s\S]*)$/i.exec(head);
    const body = m ? `${m[1]} SELECT * FROM (${m[2].trim()}) WHERE true ` : head;
    return `${body} ON CONFLICT DO UPDATE SET ${set}`;
  }

  function translate(code) {
    if (!code) return code;
    const { text, restore } = mask(code);
    let s = text;
    s = s.replace(/<=>/g, ' IS ');
    s = s.replace(/\bINSERT\s+IGNORE\s+INTO\b/gi, 'INSERT OR IGNORE INTO');
    s = s.replace(/\bIF\s*\(/gi, 'IIF(');
    s = s.replace(/\bLEAST\s*\(/gi, 'MIN(').replace(/\bGREATEST\s*\(/gi, 'MAX(');
    s = s.replace(/(^|;)(\s*)EXPLAIN\s+(?!QUERY\s+PLAN)/gi, '$1$2EXPLAIN QUERY PLAN ');
    s = s.replace(/\bLEFT\s*\(/gi, 'MY_LEFT(').replace(/\bRIGHT\s*\(/gi, 'MY_RIGHT(');
    s = s.replace(new RegExp(`\\bINTERVAL\\s+(.+?)\\s+(${UNITS})S?\\b`, 'gi'), (_, n, u) => `${n}, '${u.toUpperCase()}'`);
    s = s.replace(new RegExp(`\\bTIMESTAMPDIFF\\s*\\(\\s*(${UNITS})\\s*,`, 'gi'), (_, u) => `TIMESTAMPDIFF('${u.toUpperCase()}',`);
    s = s.replace(new RegExp(`\\bEXTRACT\\s*\\(\\s*(${UNITS})\\s+FROM\\s+`, 'gi'), (_, u) => `MY_EXTRACT('${u.toUpperCase()}', `);
    s = s.replace(/\s+SEPARATOR\s+/gi, ', ');
    s = s.replace(/\bCAST\s*\(\s*([^()]*(?:\([^()]*\)[^()]*)*?)\s+AS\s+DATETIME\s*\)/gi, 'DATETIME($1)');
    s = s.replace(/\bCAST\s*\(\s*([^()]*(?:\([^()]*\)[^()]*)*?)\s+AS\s+DATE\s*\)/gi, 'DATE($1)');
    s = s.replace(/\bAS\s+(SIGNED|UNSIGNED)(\s+INTEGER)?\b/gi, 'AS INTEGER');
    s = s.replace(/\b(\w+)\s+DIV\s+(\w+)/gi, 'CAST($1 / $2 AS INTEGER)');
    // MySQL "/" always gives a decimal; SQLite truncates integer division. Make "/" decimal like MySQL.
    s = s.replace(/\//g, '* 1.0 /');
    s = s.split(';').map(rewriteUpsert).join(';');
    return restore(s);
  }

  // ---------------------------------------------------------------- functions
  const pad = (n, w = 2) => String(n).padStart(w, '0');
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  function parse(v) {
    if (v === null || v === undefined || v === '') return null;
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?)?/.exec(String(v).trim());
    if (!m) return null;
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)));
    return { d, hasTime: m[4] !== undefined };
  }
  const fmtDate = d => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
  const fmtDT = d => `${fmtDate(d)} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
  const dayNo = d => Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) / 86400000);

  function dateFormat(v, f) {
    const p = parse(v); if (!p || f === null) return null;
    const d = p.d, h = d.getUTCHours();
    const map = {
      Y: d.getUTCFullYear(), y: pad(d.getUTCFullYear() % 100), m: pad(d.getUTCMonth() + 1), c: d.getUTCMonth() + 1,
      d: pad(d.getUTCDate()), e: d.getUTCDate(), H: pad(h), k: h, h: pad(h % 12 || 12), I: pad(h % 12 || 12), l: h % 12 || 12,
      i: pad(d.getUTCMinutes()), s: pad(d.getUTCSeconds()), S: pad(d.getUTCSeconds()), p: h < 12 ? 'AM' : 'PM',
      M: MONTHS[d.getUTCMonth()], b: MONTHS[d.getUTCMonth()].slice(0, 3), W: DAYS[d.getUTCDay()], a: DAYS[d.getUTCDay()].slice(0, 3),
      w: d.getUTCDay(), j: pad(dayNo(d) - Math.floor(Date.UTC(d.getUTCFullYear(), 0, 1) / 86400000) + 1, 3),
      T: `${pad(h)}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`, '%': '%',
    };
    return String(f).replace(/%(.)/g, (all, k) => (k in map ? String(map[k]) : k));
  }

  function addUnits(v, n, unit, sign) {
    const p = parse(v); if (!p || n === null) return null;
    const d = new Date(p.d.getTime()); const k = sign * Number(n); const U = String(unit).toUpperCase();
    if (U === 'YEAR' || U === 'QUARTER' || U === 'MONTH') {
      const months = U === 'YEAR' ? 12 * k : U === 'QUARTER' ? 3 * k : k;
      const day = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + months);
      const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
      d.setUTCDate(Math.min(day, last));
    } else {
      const ms = { WEEK: 604800000, DAY: 86400000, HOUR: 3600000, MINUTE: 60000, SECOND: 1000, MICROSECOND: 0.001 }[U];
      if (ms === undefined) return null;
      d.setTime(d.getTime() + k * ms);
    }
    const timeUnit = ['HOUR', 'MINUTE', 'SECOND', 'MICROSECOND'].includes(U);
    return p.hasTime || timeUnit ? fmtDT(d) : fmtDate(d);
  }

  function tsDiff(unit, a, b) {
    const pa = parse(a), pb = parse(b); if (!pa || !pb) return null;
    const U = String(unit).toUpperCase(), ms = pb.d - pa.d;
    const div = { SECOND: 1000, MINUTE: 60000, HOUR: 3600000, DAY: 86400000, WEEK: 604800000, MICROSECOND: 0.001 }[U];
    if (div) return Math.trunc(ms / div);
    let months = (pb.d.getUTCFullYear() - pa.d.getUTCFullYear()) * 12 + (pb.d.getUTCMonth() - pa.d.getUTCMonth());
    const restA = pa.d.getTime() - Date.UTC(pa.d.getUTCFullYear(), pa.d.getUTCMonth(), 1);
    const restB = pb.d.getTime() - Date.UTC(pb.d.getUTCFullYear(), pb.d.getUTCMonth(), 1);
    if (months > 0 && restB < restA) months--; else if (months < 0 && restB > restA) months++;
    return U === 'MONTH' ? months : U === 'QUARTER' ? Math.trunc(months / 3) : U === 'YEAR' ? Math.trunc(months / 12) : null;
  }

  function strToDate(s, f) {
    if (s === null || f === null) return null;
    const tokens = { Y: '(\\d{4})', y: '(\\d{2})', m: '(\\d{1,2})', c: '(\\d{1,2})', d: '(\\d{1,2})', e: '(\\d{1,2})', H: '(\\d{1,2})', k: '(\\d{1,2})', i: '(\\d{2})', s: '(\\d{2})', S: '(\\d{2})' };
    const order = [];
    const re = String(f).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%(.)/g, (_, k) => { if (tokens[k]) { order.push(k); return tokens[k]; } return k; });
    const m = new RegExp('^' + re + '$').exec(String(s).trim()); if (!m) return null;
    const v = { Y: 0, m: 1, d: 1, H: 0, i: 0, s: 0 };
    order.forEach((k, idx) => { const n = +m[idx + 1]; if (k === 'y') v.Y = 2000 + n; else if (k === 'c') v.m = n; else if (k === 'e') v.d = n; else if (k === 'k') v.H = n; else if (k === 'S') v.s = n; else v[k] = n; });
    const d = new Date(Date.UTC(v.Y, v.m - 1, v.d, v.H, v.i, v.s));
    return order.some(k => 'HkisS'.includes(k)) ? fmtDT(d) : fmtDate(d);
  }

  const part = (v, fn) => { const p = parse(v); return p ? fn(p.d) : null; };
  const FUNCS = {
    DATE_FORMAT: [2, dateFormat],
    DATEDIFF: [2, (a, b) => { const pa = parse(a), pb = parse(b); return pa && pb ? dayNo(pa.d) - dayNo(pb.d) : null; }],
    TIMESTAMPDIFF: [3, tsDiff],
    DATE_ADD: [3, (v, n, u) => addUnits(v, n, u, 1)], ADDDATE: [3, (v, n, u) => addUnits(v, n, u, 1)],
    DATE_SUB: [3, (v, n, u) => addUnits(v, n, u, -1)], SUBDATE: [3, (v, n, u) => addUnits(v, n, u, -1)],
    MY_EXTRACT: [2, (u, v) => part(v, d => ({ YEAR: d.getUTCFullYear(), QUARTER: Math.floor(d.getUTCMonth() / 3) + 1, MONTH: d.getUTCMonth() + 1, WEEK: null, DAY: d.getUTCDate(), HOUR: d.getUTCHours(), MINUTE: d.getUTCMinutes(), SECOND: d.getUTCSeconds() }[String(u).toUpperCase()]))],
    YEAR: [1, v => part(v, d => d.getUTCFullYear())], MONTH: [1, v => part(v, d => d.getUTCMonth() + 1)],
    DAY: [1, v => part(v, d => d.getUTCDate())], DAYOFMONTH: [1, v => part(v, d => d.getUTCDate())],
    HOUR: [1, v => part(v, d => d.getUTCHours())], MINUTE: [1, v => part(v, d => d.getUTCMinutes())], SECOND: [1, v => part(v, d => d.getUTCSeconds())],
    QUARTER: [1, v => part(v, d => Math.floor(d.getUTCMonth() / 3) + 1)],
    DAYOFWEEK: [1, v => part(v, d => d.getUTCDay() + 1)], WEEKDAY: [1, v => part(v, d => (d.getUTCDay() + 6) % 7)],
    DAYNAME: [1, v => part(v, d => DAYS[d.getUTCDay()])], MONTHNAME: [1, v => part(v, d => MONTHS[d.getUTCMonth()])],
    LAST_DAY: [1, v => part(v, d => fmtDate(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0))))],
    STR_TO_DATE: [2, strToDate],
    CURDATE: [0, () => fmtDate(new Date())], NOW: [0, () => fmtDT(new Date())],
    MY_LEFT: [2, (s, n) => (s === null || n === null ? null : String(s).slice(0, Math.max(0, n)))],
    MY_RIGHT: [2, (s, n) => (s === null || n === null ? null : n <= 0 ? '' : String(s).slice(-n))],
    LOCATE: [2, (sub, s) => (s === null || sub === null ? null : String(s).indexOf(String(sub)) + 1)],
    LCASE: [1, s => (s === null ? null : String(s).toLowerCase())], UCASE: [1, s => (s === null ? null : String(s).toUpperCase())],
    CHAR_LENGTH: [1, s => (s === null ? null : [...String(s)].length)],
    LPAD: [3, (s, n, p) => (s === null ? null : String(s).padStart(n, p).slice(0, n))],
    RPAD: [3, (s, n, p) => (s === null ? null : String(s).padEnd(n, p).slice(0, n))],
    TRUNCATE: [2, (x, n) => (x === null ? null : Math.trunc(x * 10 ** n) / 10 ** n)],
  };

  // register(db) for sql.js; registerPy is not needed: the checker uses sql.js too
  function register(db) {
    for (const [name, [n, fn]] of Object.entries(FUNCS)) {
      const wrap = [() => fn(), a => fn(a), (a, b) => fn(a, b), (a, b, c) => fn(a, b, c)][n];
      db.create_function(name, wrap);
    }
  }

  const api = { translate, register };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MySQLCompat = api;
})(typeof self !== 'undefined' ? self : this);
