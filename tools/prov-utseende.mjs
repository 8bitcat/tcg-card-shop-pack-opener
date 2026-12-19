// Prov (rapporten p6): Stjärnryggar och Vinterbutiken som egna köp – köp i butiken, syns i scenen och i paketöppningen, går att stänga av.
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const PORT = 9400 + Math.floor(Math.random() * 300), srv = await startServer(PORT);
const lang = process.argv[2] || 'sv';
const br = await chromium.launch(); const pg = await br.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const fel = []; pg.on('pageerror', (e) => fel.push(e.message));
await pg.route('**/*.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await pg.addInitScript(() => { if (sessionStorage.getItem('x')) return; sessionStorage.setItem('x', 1);
  localStorage.setItem('tcgcardshop.spar', JSON.stringify({ v: 1, mynt: 5000, xp: 560, lager: [3, 0, 0, 0, 0, 0], hyllor: [0, 1, -1, -1], bygg: { hylla2: 1 }, kort: { 0: 1, 8: 2 }, album: [0, 8], lek: [0, 3, 6, 9, 12, 1, 4, 5], guide: { steg: 6, klar: true }, sessioner: 5, erbj: { ladaSedd: true, parm: true, fickaDag: '2099-01-01' }, sett: { notisFragad: true, hetDag: '2099-01-01' } })); });
await pg.goto(`http://127.0.0.1:${PORT}/?lang=${lang}&testkop`);
await pg.waitForFunction(() => window.__S);
await pg.waitForTimeout(800);
const stangAlla = () => pg.evaluate(() => { while (window.__R.namn) window.__stang(); });
await stangAlla();
const sk = 844 / await pg.evaluate(() => window.__V.H);
const tryck = async (id, v = 400) => { const z = await pg.evaluate((id) => { const z = window.__zon(id); return z && { x: z.x + z.w / 2, y: z.y + z.h / 2 }; }, id); if (!z) { console.log('saknas', id); return false; } await pg.mouse.click(z.x * sk, z.y * sk); await pg.waitForTimeout(v); return true; };
const bild = async (n) => { await pg.waitForTimeout(300); await pg.screenshot({ path: `shots/utseende-${n}-${lang}.png` }); };
await bild('1-fore');
// köp båda i butiken (testkop)
await pg.evaluate(() => window.__visa('butik'));
await pg.waitForTimeout(400); await bild('2-butik');
for (const k of ['rygg', 'vintertema']) { await pg.evaluate(() => { if (window.__R.namn !== 'butik') { while (window.__R.namn) window.__stang(); window.__visa('butik'); } }); await pg.waitForTimeout(300); await pg.evaluate(() => { window.__R.data.sy = 9999; }); await pg.waitForTimeout(200); await tryck('kop_' + k, 600); }
const agd = await pg.evaluate(() => [!!window.__S.kop.own.rygg, !!window.__S.kop.own.vintertema]);
await stangAlla(); await pg.waitForTimeout(500); await bild('3-vinter');
// paketöppningen: baksidan
await pg.evaluate(() => window.__oppna(0)); await pg.waitForTimeout(1200); await bild('4-rygg-a');
for (let i = 0; i < 3; i++) { await pg.mouse.click(195, 350); await pg.waitForTimeout(700); await bild("4-rygg-" + i); }
await bild('4-rygg-b');
// stäng av i inställningarna
await pg.evaluate(() => { window.__O && (window.__O.klar = true); });
await pg.reload(); await pg.waitForFunction(() => window.__S); await pg.waitForTimeout(800); await stangAlla();
await pg.evaluate(() => window.__visa('install')); await pg.waitForTimeout(300); await bild('5-install');
await tryck('in_r'); await tryck('in_v');
const av = await pg.evaluate(() => [window.__S.sett.rygg, window.__S.sett.tema]);
await stangAlla(); await pg.waitForTimeout(400); await bild('6-av');
console.log('ägda', agd, 'av', av);
const ok = agd[0] && agd[1] && av[0] === 'vanlig' && av[1] === 'vanlig' && !fel.length;
console.log(ok ? 'GODKÄNT' : 'UNDERKÄNT', fel);
await br.close(); srv.close(); process.exit(ok ? 0 : 1);
