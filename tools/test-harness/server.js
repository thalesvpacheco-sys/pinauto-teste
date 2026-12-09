const http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const ROOT = require('path').resolve(__dirname, '../..');
const sheets = {};
function mkSheet() {
  const rows = [];
  return { rows, getLastRow: () => rows.length, setFrozenRows() {}, hideColumns() {},
    appendRow: r => rows.push(r.map(String)),
    getRange(r, c, nr, nc) {
      if (typeof r === 'string') return { setNumberFormat() { return this; } };
      nr = nr || 1; nc = nc || 1;
      return {
        setValues(v) { for (let i = 0; i < nr; i++) { rows[r - 1 + i] = rows[r - 1 + i] || []; for (let j = 0; j < nc; j++) rows[r - 1 + i][c - 1 + j] = String(v[i][j]); } return this; },
        setFontWeight() { return this; }, setNumberFormat() { return this; },
        getDisplayValues() { const out = []; for (let i = 0; i < nr; i++) { const row = rows[r - 1 + i] || []; out.push(Array.from({ length: nc }, (_, j) => row[c - 1 + j] == null ? '' : String(row[c - 1 + j]).replace(/^'/, ''))); } return out; }
      };
    } };
}
const ss = { getSheetByName: n => sheets[n] || null, insertSheet: n => (sheets[n] = mkSheet()) };
const cache = new Map();
const ctx = { console, Date, Math, JSON, String, Number, Array, Object, RegExp,
  SpreadsheetApp: { getActiveSpreadsheet: () => ss },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  CacheService: { getScriptCache: () => ({ get: k => cache.get(k) ?? null, put: (k, v) => cache.set(k, v) }) },
  ContentService: { MimeType: { JSON: 'json' }, createTextOutput: s => ({ s, setMimeType() { return this; } }) },
  Utilities: { getUuid: () => crypto.randomUUID(), formatDate: d => d.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }).replace(',', '') } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(ROOT + '/backend/apps-script/Code.gs', 'utf8'), ctx);
ctx.setup();
const dump = () => fs.writeFileSync(__dirname + '/state.json', JSON.stringify({ Cadastros: sheets.Cadastros.rows, Lojas: sheets.Lojas.rows }, null, 1));
dump();
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'); res.setHeader('Access-Control-Allow-Origin', '*');
  if (u.pathname !== '/exec') { res.statusCode = 404; return res.end(); }
  let body = ''; req.on('data', d => body += d);
  req.on('end', () => { const out = req.method === 'POST' ? ctx.doPost({ postData: { contents: body } }) : ctx.doGet({ parameter: Object.fromEntries(u.searchParams) }); dump(); res.setHeader('Content-Type', 'application/json'); res.end(out.s); });
}).listen(8788);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain' };
http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.startsWith('/backend')) { res.statusCode = 404; return res.end(); }
  let f = path.join(ROOT, p);
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { res.statusCode = 404; return res.end('404'); }
  let data = fs.readFileSync(f);
  if (p === '/js/vip.js') data = data.toString().replace(/var API = '[^']+'/, "var API = 'http://localhost:8788/exec'");
  res.setHeader('Content-Type', types[path.extname(f)] || 'application/octet-stream'); res.end(data);
}).listen(8080, () => console.log('ready'));
