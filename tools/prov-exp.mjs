// Prov (rapporten s8): expansionen Stjärnfallet – grossisten, hyllan, ett paket, albumfliken och nya förmågor i duellen.
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const PORT = 9400 + Math.floor(Math.random() * 300), srv = await startServer(PORT);
const lang = process.argv[2] || 'sv';
const br = await chromium.launch(); const pg = await br.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const fel = []; pg.on('pageerror', (e) => fel.push(e.message));
await pg.route('**/*.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await pg.addInitScript(() => { if (sessionStorage.getItem('x')) return; sessionStorage.setItem('x', 1);
  localStorage.setItem('tcgcardshop.spar', JSON.stringify({ v: 1, mynt: 20000, xp: 6000, lager: [12, 9, 0, 0, 0], hyllor: [0, 1, -1, -1], bygg: { hylla2: 1 }, kort: { 0: 1, 8: 2 }, album: [0, 8], lek: [0, 3, 6, 9, 12, 1, 4, 5], guide: { steg: 6, klar: true }, sessioner: 5, erbj: { ladaSedd: true, pase: true, hylla: true, parm: true, agare: true }, sett: { notisFragad: true } })); });
await pg.goto(`http://127.0.0.1:${PORT}/?lang=${lang}`);
await pg.waitForFunction(() => window.__S);
await pg.waitForTimeout(800);
await pg.evaluate(() => { while (window.__R.namn) window.__stang(); });
const sk = 844 / await pg.evaluate(() => window.__V.H);
const tryck = async (id, v = 350) => { const z = await pg.evaluate((id) => { const z = window.__zon(id); return z && { x: z.x + z.w / 2, y: z.y + z.h / 2 }; }, id); if (!z) { console.log('saknas', id); return false; } await pg.mouse.click(z.x * sk, z.y * sk); await pg.waitForTimeout(v); return true; };
const bild = async (n) => { await pg.waitForTimeout(450); await pg.screenshot({ path: `shots/exp-${n}-${lang}.png` }); };
const r0 = await pg.evaluate(() => ({ niva: window.__S.xp, lager: window.__S.lager.length, pris: window.__S.pris.length }));
await pg.evaluate(() => window.__visa('lager')); await bild('1-grossist');
await tryck('lada_5', 400);
const r1 = await pg.evaluate(() => window.__S.lager[5]);
await pg.evaluate(() => { while (window.__R.namn) window.__stang(); window.__visa('hylla', { i: 1 }); }); await bild('2-hylla');
await tryck('hs_5', 300);
await pg.evaluate(() => { while (window.__R.namn) window.__stang(); }); await bild('3-butik');
await pg.evaluate(() => window.__oppna(5)); await pg.waitForTimeout(500); await bild('4a-paket');
for (let i = 0; i < 16; i++) { await pg.mouse.click(195, 420); await pg.waitForTimeout(500); if (await pg.evaluate(() => window.__G.var === 'butik' || window.__R.namn)) break; }
await bild('4-oppnat');
const r2 = await pg.evaluate(async () => { const K = await import('./js/kort.js'); return window.__O.kort.filter((id) => id >= K.EXP_START).length; });
await pg.evaluate(() => { while (window.__R.namn) window.__stang(); window.__G.var = 'butik'; window.__visa('album', { e: 5 }); }); await bild('5-album');
// förmågorna i duellen
const d = await pg.evaluate(async () => {
  const D = await import('./js/duell.js'), K = await import('./js/kort.js');
  const id = (namn) => K.KORT.find((c) => c.namn === namn).id;
  const bana = (jag, mot, b = 0) => { const X = D.nyDuell({ lek: [0, 3, 6, 9, 12, 1, 4, 5], motLek: [0, 3, 6, 9, 12, 1, 4, 5], fro: 1, styrka: 0.5 }); X.bonusar = [{ typ: 'ingen' }, { typ: 'ingen' }, { typ: 'ingen' }]; X.jag.banor[b] = jag.map(id); X.mot.banor[b] = mot.map(id); return D.banKraft(X, b); };
  return {
    katt: bana(['Spark Kitten'], []).jag[0] - K.KORT[id('Spark Kitten')].kraft,
    krabbaYtter: bana(['Spark Nipper'], ['Blaze Lizard'], 0).jag[0] - K.KORT[id('Spark Nipper')].kraft,
    krabbaMitt: bana(['Spark Nipper'], ['Blaze Lizard'], 1).jag[0] - K.KORT[id('Spark Nipper')].kraft,
    orm: bana(['Spark Wyrmling'], ['Blaze Lizard', 'Ember Newt']).mot.map((x, i) => x),
    groda: bana(['Spark Tadpole'], ['Blaze Lizard', 'Ember Newt']).jag[0] - K.KORT[id('Spark Tadpole')].kraft,
    hjort: bana(['Spark Fawn', 'Sprout Fawn'], []).jag[0] - K.KORT[id('Spark Fawn')].kraft,
    ravMotKrabba: bana(['Ember Kit'], ['Spark Nipper'], 0).mot[0] - K.KORT[id('Spark Nipper')].kraft,
  };
});
console.log(JSON.stringify(r0), 'lager5', r1, 'exp i albumet', r2, JSON.stringify(d));
const ok = r0.lager === 6 && r1 > 0 && r2 >= 5 && d.katt === 2 && d.krabbaYtter === 1 && d.krabbaMitt === 0 && d.groda === 2 && d.hjort === 1 && d.ravMotKrabba === 1 && !fel.length;
console.log(ok ? 'GODKÄNT' : 'UNDERKÄNT', fel);
await br.close(); srv.close(); process.exit(ok ? 0 : 1);
