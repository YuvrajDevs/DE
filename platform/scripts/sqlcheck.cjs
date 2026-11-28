// Runs SQL cards exactly like the browser does: sql.js (SQLite) + mysql-compat (MySQL-style syntax and functions).
// Usage: node scripts/sqlcheck.cjs in.json out.json   where in.json = [{ tag, code, check }]
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const compat = require(path.join(ROOT, 'src', 'mysql-compat.js'));
const initSqlJs = require(path.join(ROOT, 'dist', 'vendor', 'sql', 'sql-wasm.js'));
(async () => {
  const SQL = await initSqlJs({ locateFile: f => path.join(ROOT, 'dist', 'vendor', 'sql', f) });
  const base = new SQL.Database(); base.exec(fs.readFileSync(path.join(ROOT, 'src', 'datasets.sql'), 'utf8'));
  const bytes = base.export(); base.close();
  const execAll = (db, code) => { const res = db.exec(compat.translate(code)).filter(r => r.columns && r.columns.length); const l = res[res.length - 1]; return l ? { cols: l.columns, rows: l.values } : { cols: [], rows: [] }; };
  const out = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).map(({ tag, code, check }) => {
    const db = new SQL.Database(bytes); compat.register(db);
    try { let r = execAll(db, code); if (check) r = execAll(db, check); return { tag, ok: true, cols: r.cols, rows: r.rows }; }
    catch (e) { return { tag, ok: false, error: String(e.message || e) }; }
    finally { db.close(); }
  });
  fs.writeFileSync(process.argv[3], JSON.stringify(out));
})();
