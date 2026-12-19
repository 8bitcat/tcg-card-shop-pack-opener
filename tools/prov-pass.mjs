// Prov (rapporten p7): säsongspasset – poäng från paket och dueller, gratisspåret, köpet låser upp passpåret, legendariskt kort på steg 10.
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const PORT = 9400 + Math.floor(Math.random() * 300), srv = await startServer(PORT);
const lang = process.argv[2] || 'sv', W = +(process.argv[3] || 390);
const br = await chromium.launch(); const pg = await br.newPage({ viewport: { width: W, height: W === 390 ? 844 : 932 }, deviceScaleFactor: 2 });
const fel = []; pg.on('pageerror', (e) => fel.push(e.message));
await pg.route('**/*.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await pg.addInitScript(() => { if (sessionStorage.getItem('x')) return; sessionStorage.setItem('x', 1);
  localStorage.setItem('tcgcardshop.spar', JSON.stringify({ v: 1, mynt: 5000, xp: 560, lager: [5, 0, 0, 0, 0, 0], hyllor: [0, 1, -1, -1], bygg: { hylla2: 1 }, kort: { 0: 1, 8: 2 }, album: [0, 8], lek: [0, 3, 6, 9, 12, 1, 4, 5], guide: { steg: 6, klar: true }, sessioner: 5, erbj: { ladaSedd: true, parm: true, fickaDag: '2099-01-01' }, sett: { notisFragad: true } })); });
await pg.goto(`http://127.0.0.1:${PORT}/?lang=${lang}&testkop`);
await pg.waitForFunction(() => window.__S);
await pg.waitForTimeout(800);
const stangAlla = () => pg.evaluate(() => { while (window.__R.namn) window.__stang(); });
await stangAlla();
const sk = (W === 390 ? 844 : 932) / await pg.evaluate(() => window.__V.H);
const tryck = async (id, v = 400) => { const z = await pg.evaluate((id) => { const z = window.__zon(id); return z && { x: z.x + z.w / 2, y: z.y + z.h / 2 }; }, id); if (!z) { console.log('saknas', id); return false; } await pg.mouse.click(z.x * sk, z.y * sk); await pg.waitForTimeout(v); return true; };
const bild = async (n) => { await pg.waitForTimeout(300); await pg.screenshot({ path: `shots/pass-${n}-${lang}-${W}.png` }); };
// ett paket = 1 poäng
await pg.evaluate(() => window.__oppna(0)); await pg.waitForTimeout(300);
const p1 = await pg.evaluate(() => window.__S.pass?.p);
await pg.evaluate(() => { window.__O.klar = true; }); await pg.reload(); await pg.waitForFunction(() => window.__S); await pg.waitForTimeout(800); await stangAlla();
// händelserutan → passet
await pg.evaluate(() => window.__visa('handelse')); await pg.waitForTimeout(400); await bild('1-handelse');
await tryck('h_pass'); const ruta = await pg.evaluate(() => window.__R.namn);
await bild('2-tomt');
// 25 poäng → steg 2: ta gratis steg 1
await pg.evaluate(() => { window.__S.pass.p = 25; }); await pg.waitForTimeout(200);
const m0 = await pg.evaluate(() => window.__S.mynt);
await tryck('pass_g0', 600);
const m1 = await pg.evaluate(() => window.__S.mynt);
const lastB = await pg.evaluate(() => !window.__S.pass.betalt);
await bild('3-steg2');
// köp passet (testkop) och ta betalt steg 1
await tryck('pass_kop', 800);
const betalt = await pg.evaluate(() => window.__S.pass.betalt && window.__R.namn === 'pass');
const t0 = await pg.evaluate(() => window.__S.handelse.paket | 0);
await tryck('pass_b0', 600);
const t1 = await pg.evaluate(() => window.__S.handelse.paket | 0);
// max: legendariskt kort på steg 10
await pg.evaluate(() => { window.__S.pass.p = 100; }); await pg.waitForTimeout(200);
await pg.evaluate(() => { window.__R.data.sy = 9999; }); await pg.waitForTimeout(300);
await bild('4-fullt');
const fore = await pg.evaluate(() => Object.keys(window.__S.kort).length);
await tryck('pass_b9', 800);
const efter = await pg.evaluate(() => Object.keys(window.__S.kort).length);
const legend = await pg.evaluate(() => window.__S.pass.b.includes(9));
await stangAlla(); await pg.waitForTimeout(300);
// ny månad nollställer
const ny = await pg.evaluate(() => { window.__S.pass.man = '2000-01'; window.__visa('handelse'); return true; });
await pg.waitForTimeout(300);
const nollad = await pg.evaluate(() => window.__S.pass.p === 0 && !window.__S.pass.betalt);
console.log({ p1, ruta, mynt: m1 - m0, lastB, betalt, glans: t1 - t0, legend, kort: efter - fore, nollad });
const ok = p1 === 1 && ruta === 'pass' && m1 - m0 === 300 && lastB && betalt && t1 - t0 === 1 && legend && nollad && ny && !fel.length;
console.log(ok ? 'GODKÄNT' : 'UNDERKÄNT', fel);
await br.close(); srv.close(); process.exit(ok ? 0 : 1);
