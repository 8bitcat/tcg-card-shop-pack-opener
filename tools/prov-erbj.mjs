// Prov (rapporten p5, balansrundan): erbjudandena vid rätt ögonblick och högst ett per spelpass – Glanshyllan efter tom hylla, Myntpåsen vid ny serie, Butiksägaren när hallen syns låst.
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const PORT = 9400 + Math.floor(Math.random() * 300), srv = await startServer(PORT);
const lang = process.argv[2] || 'sv';
const br = await chromium.launch(); const pg = await br.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const fel = []; pg.on('pageerror', (e) => fel.push(e.message));
await pg.route('**/*.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await pg.addInitScript(() => { window.__h = []; Object.defineProperty(window, 'stats8', { get: () => ({ h: (x) => window.__h.push(x) }), set: () => {}, configurable: true }); });
await pg.addInitScript(() => {  });
await pg.addInitScript(() => { if (sessionStorage.getItem('x')) return; sessionStorage.setItem('x', 1);
  localStorage.setItem('tcgcardshop.spar', JSON.stringify({ v: 1, mynt: 100, xp: 560, lager: [0, 0, 0, 0, 0], hyllor: [0, 1, -1, -1], bygg: { hylla2: 1 }, kort: { 0: 1, 8: 2 }, album: [0, 8], lek: [0, 3, 6, 9, 12, 1, 4, 5], guide: { steg: 6, klar: true }, sessioner: 5, erbj: { ladaSedd: true, parm: true }, kunderGick: 3, sett: { notisFragad: true } })); });
await pg.goto(`http://127.0.0.1:${PORT}/?lang=${lang}`);
await pg.waitForFunction(() => window.__S);
await pg.waitForTimeout(800);
await pg.evaluate(() => { while (window.__R.namn) window.__stang(); });
const sk = 844 / await pg.evaluate(() => window.__V.H);
const tryck = async (id, v = 350) => { const z = await pg.evaluate((id) => { const z = window.__zon(id); return z && { x: z.x + z.w / 2, y: z.y + z.h / 2 }; }, id); if (!z) { console.log('saknas', id); return false; } await pg.mouse.click(z.x * sk, z.y * sk); await pg.waitForTimeout(v); return true; };
const bild = async (n) => { await pg.waitForTimeout(400); await pg.screenshot({ path: `shots/erbj-${n}-${lang}.png` }); };
const vanta = (k) => pg.waitForFunction((k) => window.__R.namn === 'erbjudande' && window.__R.data?.k === k, k, { timeout: 45000 }).then(() => true, () => false);
await pg.evaluate(() => { while (window.__R.namn) window.__stang(); });
// A: en kund går från den tomma hyllan
const a = await vanta('glanshylla'); await bild('1-glanshylla');
await pg.evaluate(() => { while (window.__R.namn) window.__stang(); });
// B: ny serie (rykte 5 → Stormserien) och kassan räcker inte till en låda. Samma pass: inget mer erbjudande. Nytt pass: Myntpåsen.
await pg.waitForTimeout(400);
const nyttPass = () => pg.evaluate(() => { window.__S.erbj.visat = 0; });
await pg.evaluate(() => window.__nivaUpp(5));
await pg.waitForTimeout(300);
const bel = await pg.evaluate(() => window.__R.namn);
await pg.evaluate(() => window.__stang());
await pg.waitForTimeout(1500); const samma = await pg.evaluate(() => window.__R.namn);
await nyttPass(); await pg.evaluate(() => { window.__visa('lager'); window.__stang(); });
const b = await vanta('myntpase'); await bild('2-myntpase');
await pg.evaluate(() => { while (window.__R.namn) window.__stang(); });
// C: Bygg ut rullad längst ner så att turneringshallen syns låst
await pg.waitForTimeout(400);
await nyttPass(); await pg.evaluate(() => window.__visa('bygg', {}));
await pg.waitForTimeout(200);
await pg.evaluate(() => { window.__R.data.sy = 264; });
await pg.waitForTimeout(300);
await pg.evaluate(() => window.__stang());
const c = await vanta('butiksagare'); await bild('3-butiksagare');
console.log('glanshylla', a, 'beloning', bel, 'myntpase', b, 'butiksagare', c, 'andra i samma pass:', samma);
const ok = a && samma !== 'erbjudande' && bel === 'beloning' && b && c && !fel.length;
console.log(ok ? 'GODKÄNT' : 'UNDERKÄNT', fel);
await br.close(); srv.close(); process.exit(ok ? 0 : 1);
