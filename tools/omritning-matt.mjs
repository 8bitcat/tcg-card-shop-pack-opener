// Små och stora skärmar i omritningen: node tools/omritning-matt.mjs → tools/out/omritning/matt-<namn>-<ruta>.png
// (iPhone SE 375×667, Pro Max 430×932 @3, iPad 820×1180; engelska, tyska och polska). Skriver ut knappar som ligger utanför skärmen.
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const srv = await startServer(9444), br = await chromium.launch({ args: ['--use-angle=d3d11'] });
await Promise.all([['se', 375, 667, 2, 'de'], ['max', 430, 932, 3, 'pl'], ['ipad', 820, 1180, 2, 'en']].map(async ([n, w, h, s, l]) => {
  const p = await br.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: s });
  p.on('pageerror', (e) => console.log(n, 'sidfel', e.message)); await p.route('**/*.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  await p.goto(`http://127.0.0.1:9444/?lang=${l}`); await p.waitForFunction(() => window.__G && window.__zon);
  await p.evaluate(() => { const S = JSON.parse(localStorage.getItem('tcgcardshop.spar') || '{}'); });
  const koll = (vad) => p.evaluate((v) => { const V = window.__V, ut = []; for (const id of ['stang', 'kop_startlada', 'kop_myntkista', 'erbj_kop', 'nav_butik', 'hud_install', 'duell_klar', 'hand0', 'paket']) { const z = window.__zon(id); if (z && (z.x < 0 || z.x + z.w > V.W || z.y < 0 || z.y + z.h > V.H)) ut.push(id); } return ut.length ? v + ' utanför: ' + ut : ''; }, vad).then((r) => r && console.log(n, r));
  for (const [r, d] of [['butik', {}], ['erbjudande', { k: 'startlada' }], ['bygg', { flik: 1 }], ['gava', {}], ['turnering', {}]]) {
    await p.evaluate(([r, d]) => { while (window.__R.namn) window.__stang(); window.__visa(r, d); }, [r, d]); await p.waitForTimeout(300); await koll(r);
    await p.screenshot({ path: `tools/out/omritning/matt-${n}-${r}.png` });
  }
  await p.evaluate(() => { while (window.__R.namn) window.__stang(); }); await p.waitForTimeout(200); await p.screenshot({ path: `tools/out/omritning/matt-${n}-scen.png` });
  await p.evaluate(() => window.__duell('bord')); await p.waitForTimeout(900); await koll('duell'); await p.screenshot({ path: `tools/out/omritning/matt-${n}-duell.png` });
}));
await br.close(); srv.close(); console.log('klart');
