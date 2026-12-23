// Startar app/www (det som ligger i bygget) utan nät i Chromium och Safaris motor: spelet ska komma igång och gå att trycka på.
//   node app/build.mjs && node tools/prov-start-utan-nat.mjs
import { chromium, webkit } from 'playwright';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const WWW = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'app', 'www');
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.json': 'application/json', '.css': 'text/css' };
const srv = http.createServer((q, r) => { const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(WWW) || !fs.existsSync(f)) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': TYP[path.extname(f)] || 'application/octet-stream' }).end(fs.readFileSync(f)); });
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); const P = srv.address().port;
let kod = 0;
await Promise.all([['chromium', chromium], ['webkit', webkit]].map(async ([namn, m]) => {
  const fel = [], ut = []; let b;
  try {
    b = await m.launch(); const p = await b.newPage({ viewport: { width: 430, height: 932 } });
    p.on('pageerror', (e) => fel.push(e.message));
    await p.route((u) => u.hostname !== '127.0.0.1', (r) => { ut.push(new URL(r.request().url()).hostname); return r.abort('internetdisconnected'); });
    await p.goto(`http://127.0.0.1:${P}/`); await p.waitForFunction(() => window.__G && window.__zon, null, { timeout: 20000 }); await p.waitForTimeout(2500);
    const l = await p.evaluate(() => ({ var: window.__G.var, guide: window.__S.guide }));
    await p.screenshot({ path: `tools/out/utan-nat-${namn}.png` });
    console.log(namn, fel.length ? 'UNDERKÄNT' : 'GODKÄNT', JSON.stringify(l), 'blockerat:', [...new Set(ut)].join(' ') || 'inget', fel);
    if (fel.length) kod = 1;
  } catch (e) { kod = 1; console.log(namn, 'UNDERKÄNT', e.message.slice(0, 300), fel); } finally { await b?.close(); }
}));
srv.close(); process.exit(kod);
