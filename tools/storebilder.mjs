// Skärmbilder till App Store ur riktigt spel (aldrig startbilden, APPLE-FEL B 2.3.3), stående, utan rubriker.
//   node tools/storebilder.mjs [en|sv|de…] [iphone69|iphone65|ipad]
//   → app/store/skarmbilder/<språk>/iphone69-N.png (1320×2868), iphone65-N.png (1242×2688), ipad-N.png (2064×2752)
//   node tools/storebilder.mjs iap  → app/store/iap/granskning.jpg (butiken, 1242×2208)
//   node tools/storebilder.mjs alla → alla 15 språk
// Bilderna: 1 svärmen i kristallgrottan, 2 vakten i svampgrottan, 3 uppgraderingsvalet, 4 byn, 5 smedjan, 6 lagerkartan.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 9100 + Math.floor(Math.random() * 300);
const IAP = process.argv[2] === 'iap';
const ALLA = ['en', 'sv', 'de', 'fr', 'es', 'it', 'pt', 'nl', 'da', 'nb', 'fi', 'pl', 'tr', 'id', 'ms'];
const SPRAK = IAP ? ['en'] : process.argv[2] === 'alla' ? ALLA : process.argv[2] ? [process.argv[2]] : ['en', 'sv'];
const ENHET = { iphone69: { vp: [440, 956], dpr: 3 }, iphone65: { vp: [414, 896], dpr: 3 }, ipad: { vp: [1032, 1376], dpr: 2 }, iap: { vp: [414, 736], dpr: 3 } };
const ENHETER = IAP ? ['iap'] : process.argv[3] ? [process.argv[3]] : ['iphone69', 'iphone65', 'ipad'];
const fel = [];
const srv = await startServer(PORT);
const br = await chromium.launch({ args: ['--use-angle=d3d11', '--autoplay-policy=no-user-gesture-required'] });
for (const lang of SPRAK) for (const enh of ENHETER) {
  const E = ENHET[enh];
  const pg = await br.newPage({ viewport: { width: E.vp[0], height: E.vp[1] }, deviceScaleFactor: E.dpr, hasTouch: true });
  pg.on('pageerror', (e) => fel.push(`${lang} ${enh}: ${e.message}`));
  await pg.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  await pg.route('**/appar.8bitcat.io/**', (r) => r.fulfill({ status: 503, body: '' }));
  await pg.route('**/tcgcardshop.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"kod":"482915","vanner":[]}' }));
  await pg.goto(`http://127.0.0.1:${PORT}/?lang=${lang}${enh.startsWith('iphone') || IAP ? '&notch=1' : ''}`);
  await pg.waitForFunction(() => !!window.__G, null, { timeout: 20000 });
  const ev = (f, a) => pg.evaluate(f, a);
  // en spelare en bit in: alla hus byggda, köket uppgraderat, Glödis med på dykningen
  await ev(() => {
    window.__D.aktiv = false; window.__G.var = 'byn';
    const S = window.__S;
    Object.assign(S, { glimmer: 3460, djupast: 6, besegrad: 6, dyk: 14, klaraDyk: 11 });
    S.stugor.smedja = 2; S.stugor.stall = 2; S.stugor.bod = 3; S.stugor.kok = 2;
    Object.assign(S.kok, { liv: 3, skada: 2, fart: 2, nos: 1, glimmer: 2, ljus: 2 });
    S.svit = { n: 5, sista: new Date().toISOString().slice(0, 10), bast: 5, forlat: '' };
    S.guide.klar = true; S.erbj.ladaSedd = true; S.erbj.borr = true;
    while (window.__R.namn) window.__stang();
  });
  await pg.waitForTimeout(500);
  const mapp = IAP ? path.join(ROOT, 'app', 'store', 'iap') : path.join(ROOT, 'app', 'store', 'skarmbilder', lang);
  fs.mkdirSync(mapp, { recursive: true });
  if (IAP) {
    await ev(() => window.__visa('butik', {}));
    await pg.waitForTimeout(700); await pg.screenshot({ path: path.join(mapp, 'granskning.jpg'), type: 'jpeg', quality: 92 });
    console.log('✓ app/store/iap/granskning.jpg'); await pg.close(); continue;
  }
  let n = 0;
  const bild = async (vanta = 400) => { await pg.waitForTimeout(vanta); await pg.screenshot({ path: path.join(mapp, `${enh}-${++n}.png`) }); };
  // Pim hålls vid liv medan svärmen växer (bara för bilderna)
  const odödlig = () => ev(() => { clearInterval(window.__liv); window.__liv = setInterval(() => { const D = window.__D, p = D.pim; if (p) p.hp = p.max; D.xp = 0; }, 100); });
  const dyk = (lager, vapen) => ev(([lager, vapen]) => {
    while (window.__R.namn) window.__stang();
    window.__dyk({ lager });
    const D = window.__D; D.valKo = 0;
    for (const [k, n] of Object.entries(vapen)) D.vapen[k] = { n, cd: 0.2 };
  }, [lager, vapen]);
  // Pim springer runt i en cirkel, som en spelare som drar fienderna efter sig
  const spring = (fart = 1.6) => ev((fart) => { clearInterval(window.__spr); let a = 0; window.__spr = setInterval(() => { a += 0.05 * fart; const S = window.__D.styr; if (S) { S.x = Math.cos(a); S.y = Math.sin(a); } }, 50); }, fart);
  const ljus = (k) => ev((k) => { const D = window.__D; D.egen.lykta = 3; D.ljus *= k; }, k);
  const stangVal = () => ev(() => { const D = window.__D; D.valKo = 0; if (window.__R.namn === 'val') window.__stang(); });

  // 1. svärmen i kristallgrottan: borr, lampsken, kiselslunga och kristallskärvor
  await dyk(4, { borr: 3, lampa: 2, sten: 2, kristall: 2 });
  await odödlig(); await stangVal();
  await ev(() => { window.__D.t = window.__D.lagerTid * 0.7; });
  await spring(); await ljus(1.5);
  await pg.waitForTimeout(9000); await stangVal();
  await bild(2500);
  // 2. vakten i svampgrottan
  await dyk(7, { borr: 3, lampa: 2, sporer: 2, malar: 2 });
  await odödlig(); await stangVal(); await ev(() => clearInterval(window.__spr)); await ljus(1.25);
  await pg.waitForTimeout(3000); await stangVal();
  await ev(() => { window.__D.t = window.__D.lagerTid - 1; });
  await pg.waitForTimeout(3500); await stangVal();
  await bild(1200);
  // 3. uppgraderingsvalet i den glödande kärnan
  await dyk(10, { borr: 3, lampa: 2, skalv: 1, rotter: 2 });
  await odödlig(); await stangVal(); await spring(); await ljus(1.4);
  await ev(() => { window.__D.t = window.__D.lagerTid * 0.5; });
  await pg.waitForTimeout(4000); await stangVal();
  await ev(() => { clearInterval(window.__spr); window.__D.valKo = 1; });
  await bild(1200);
  // 4. byn
  await ev(() => { clearInterval(window.__liv); clearInterval(window.__spr); window.__D.aktiv = false; window.__G.var = 'byn'; while (window.__R.namn) window.__stang(); });
  await bild(900);
  // 5. smedjan
  await ev(() => window.__visa('stuga', { k: 'smedja' }));
  await bild(500);
  // 6. lagerkartan
  await ev(() => { while (window.__R.namn) window.__stang(); window.__visa('karta', {}); });
  await bild(500);
  console.log(`✓ ${lang} ${enh}: ${n} bilder`);
  await pg.close();
}
await br.close(); srv.close();
if (fel.length) { console.log('FEL:\n' + [...new Set(fel)].join('\n')); process.exitCode = 1; }
