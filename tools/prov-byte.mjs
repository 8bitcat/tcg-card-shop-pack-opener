// Prov (rapporten s3): två spelare mot den riktiga servern. B skickar ett bytesbud (ger 9, vill ha 0), A tar emot,
// och B får sitt kort vid nästa synk. Låtsasspelarna tas bort med /bort efteråt.
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const PORT = 9400 + Math.floor(Math.random() * 300), srv = await startServer(PORT);
const br = await chromium.launch();
const fel = [];
const spelare = async (namn, kort) => {
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const pg = await ctx.newPage(); pg.on('pageerror', (e) => fel.push(namn + ': ' + e.message));
  await pg.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  await pg.addInitScript(([kort]) => { if (sessionStorage.getItem('x')) return; sessionStorage.setItem('x', 1);
    localStorage.setItem('tcgcardshop.spar', JSON.stringify({ v: 1, mynt: 500, xp: 300, lager: [5, 0, 0, 0, 0], hyllor: [0, -1, -1, -1], bygg: {}, kort, album: Object.keys(kort).map(Number), lek: [], guide: { steg: 6, klar: true }, sessioner: 5, erbj: { ladaSedd: true, pase: true, hylla: true, parm: true, agare: true }, sett: { notisFragad: true } })); }, [kort]);
  await pg.goto(`http://127.0.0.1:${PORT}/?lang=sv`);
  await pg.waitForFunction(() => window.__S);
  await pg.evaluate(() => { while (window.__R.namn) window.__stang(); });
  const kod = await pg.evaluate(async (namn) => { const m = await import('/js/vanner.js'); window.__VN = m.vanner; return (await m.vanner.reg({ namn }))?.kod; }, namn);
  const sk = 844 / await pg.evaluate(() => window.__V.H);
  const tryck = async (id, v = 400) => { const z = await pg.evaluate((id) => { const z = window.__zon(id); return z && { x: z.x + z.w / 2, y: z.y + z.h / 2 }; }, id); if (!z) { console.log(namn, 'saknas', id); return false; } await pg.mouse.click(z.x * sk, z.y * sk); await pg.waitForTimeout(v); return true; };
  return { pg, kod, tryck, namn };
};
const A = await spelare('Provare A', { 0: 3, 3: 1 }), B = await spelare('Provare B', { 9: 3, 6: 1 });
let ok = !!(A.kod && B.kod);
const fore = async (p) => p.pg.evaluate(() => ({ n0: window.__S.kort[0] | 0, n9: window.__S.kort[9] | 0 }));
const a0 = await fore(A), b0 = await fore(B);
try {
  await A.pg.evaluate((k) => window.__VN.laggTill(k), B.kod);
  await A.pg.evaluate(() => window.__visa('vanner')); await A.pg.waitForTimeout(1500);   // A publicerar sina dubbletter
  await A.pg.evaluate(() => window.__stang());
  await B.pg.evaluate(() => window.__visa('vanner')); await B.pg.waitForTimeout(2000);
  await B.pg.screenshot({ path: 'shots/byte-1-lista.png' });
  await B.tryck('byt_' + A.kod, 500);
  await B.pg.screenshot({ path: 'shots/byte-2-valj.png' });
  await B.tryck('nat_0'); await B.tryck('nat_9');
  await B.pg.screenshot({ path: 'shots/byte-3-ge.png' });
  await B.tryck('byte_skicka', 1500);
  const b1 = await B.pg.evaluate(() => ({ byten: Object.keys(window.__S.byten).length, n9: window.__S.kort[9] }));
  await A.pg.evaluate(() => window.__visa('vanner')); await A.pg.waitForTimeout(2000);
  await A.tryck('byten', 500);
  await A.pg.screenshot({ path: 'shots/byte-4-bud.png' });
  const ja = await A.pg.evaluate(() => { for (let i = 0; i < 99999; i++) { if (window.__zon('bja_' + i)) return 'bja_' + i; } return null; });
  await A.tryck(ja, 1500);
  const a1 = await A.pg.evaluate(() => ({ n0: window.__S.kort[0], n9: window.__S.kort[9] }));
  await B.pg.evaluate(() => { while (window.__R.namn) window.__stang(); window.__visa('vanner'); }); await B.pg.waitForTimeout(2500);
  const b2 = await B.pg.evaluate(() => ({ byten: Object.keys(window.__S.byten).length, n0: window.__S.kort[0], n9: window.__S.kort[9] }));
  console.log('B efter bud:', JSON.stringify(b1), 'A efter ja:', JSON.stringify(a1), 'B efter synk:', JSON.stringify(b2));
  console.log('före: A', JSON.stringify(a0), 'B', JSON.stringify(b0));
  ok = ok && b1.byten === 1 && b1.n9 === b0.n9 - 1 && a1.n0 === a0.n0 - 1 && a1.n9 === a0.n9 + 1 && b2.byten === 0 && b2.n0 === b0.n0 + 1 && !fel.length;
} catch (e) { ok = false; console.log(e); }
for (const p of [A, B]) await p.pg.evaluate(async () => { await fetch('https://tcgcardshop.8bitcat.io/bort', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: window.__VN.id() }) }); });
console.log(ok ? 'GODKÄNT' : 'UNDERKÄNT', fel);
await br.close(); srv.close(); process.exit(ok ? 0 : 1);
