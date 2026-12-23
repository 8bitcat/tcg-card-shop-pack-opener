// Skärmbilder till App Store ur riktigt spel (aldrig startbilden, APPLE-FEL B 2.3.3), stående, utan rubriker.
//   node tools/storebilder.mjs [en|sv|de…] [iphone69|iphone65|ipad]
//   → app/store/skarmbilder/<språk>/iphone69-N.png (1320×2868), iphone65-N.png (1242×2688), ipad-N.png (2064×2752)
//   node tools/storebilder.mjs iap  → app/store/iap/granskning.jpg (butiken med köpen, 1242×2208)
//   node tools/storebilder.mjs alla → alla 15 språk
// Bilderna: 1 butiken full av kunder, 2 ett legendariskt kort i paketet, 3 duellen, 4 albumet, 5 grossisten, 6 vitrinen.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 10000 + (process.pid % 20000);   // egen port per process (två körningar krockade 23 dec)
const IAP = process.argv[2] === 'iap';
const ALLA = ['en', 'sv', 'de', 'fr', 'es', 'it', 'pt', 'nl', 'da', 'nb', 'fi', 'pl', 'tr', 'id', 'ms'];
const SPRAK = IAP ? ['en'] : process.argv[2] === 'alla' ? ALLA : process.argv[2] ? [process.argv[2]] : ['en', 'sv'];
const ENHET = { iphone69: { vp: [440, 956], dpr: 3 }, iphone65: { vp: [414, 896], dpr: 3 }, ipad: { vp: [1032, 1376], dpr: 2 }, iap: { vp: [414, 736], dpr: 3 } };
const ENHETER = IAP ? ['iap'] : process.argv[3] ? [process.argv[3]] : ['iphone69', 'iphone65', 'ipad'];

// en spelare som kommit en bit: ryktesnivå 10, allt byggt, 58 kort i albumet, tre serier på hyllorna
function spar() {
  const saknas = new Set([2, 20, 56, 74, 26, 47, 65, 14, 29, 41, 53, 59, 62, 68, 71, 73, 70]);
  const album = []; const kort = {};
  for (let id = 0; id < 75; id++) if (!saknas.has(id)) { album.push(id); kort[id] = 1 + (id * 7) % 3; }
  const nu = Date.now(), d = new Date(), idag = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const bygg = {}; for (const k of ['skylt', 'hylla2', 'vitrin3', 'dekor', 'bord2', 'lampor', 'hylla3', 'vitrin4', 'hall']) bygg[k] = 1;
  return {
    v: 1, skapad: nu - 9 * 864e5, mynt: 18450, xp: 4300,
    lager: [36, 24, 18, 9, 0], pris: [1, 1, 1, 1, 1], hyllor: [0, 1, 2, -1], bygg, kort, album,
    lek: [9, 24, 33, 16, 31, 46, 44, 38],
    vitrin: [{ id: 44, t: nu }, { id: 38, t: nu }, { id: 23, t: nu }, { id: 32, t: nu }, null],
    sidor: { 0: nu - 3e8 }, omslag: '',
    duell: { vinster: 23, forluster: 9, dag: idag, idag: 1, utmanare: '', kvall: '', kvallSteg: 0, forstaVinst: nu - 8e8, vecka: '', veckaN: 0 },
    gava: { i: 5, sista: idag }, svit: { n: 6, sista: idag, bast: 6, forlat: '' },
    sald: 1460, intakt: 61200, kunderGick: 40, oppnade: 212, borta: nu,
    kop: { own: {}, tx: [] }, erbj: { lada: nu - 4e8, ladaSedd: true, pase: true, hylla: true, parm: true, agare: true },
    guide: { steg: 6, klar: true }, dagar: [idag], sessioner: 30, glada: 2, nick: 'Lucky Trader 42',
    ljud: { musik: 0, ljud: 0 }, sett: { notisFragad: true }, ab: 'a',
  };
}

const fel = [];
const srv = await startServer(PORT);
const br = await chromium.launch({ args: ['--use-angle=d3d11'] });
for (const lang of SPRAK) for (const enh of ENHETER) {
  const E = ENHET[enh];
  const pg = await br.newPage({ viewport: { width: E.vp[0], height: E.vp[1] }, deviceScaleFactor: E.dpr });
  pg.on('pageerror', (e) => fel.push(`${lang} ${enh}: ${e.message}`));
  await pg.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  await pg.route('**/appar.8bitcat.io/**', (r) => r.fulfill({ status: 503, body: '' }));
  await pg.route('**/tcgcardshop.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"kod":"482915","vanner":[]}' }));
  await pg.addInitScript((s) => { if (!sessionStorage.getItem('lagd')) { localStorage.setItem('tcgcardshop.spar', JSON.stringify(s)); sessionStorage.setItem('lagd', '1'); } }, spar());
  await pg.goto(`http://127.0.0.1:${PORT}/?lang=${lang}${enh.startsWith('iphone') || IAP ? '&notch=1' : ''}`);
  await pg.waitForFunction(() => !!window.__G && !!window.__zon, null, { timeout: 20000 });
  const ev = (f, a) => pg.evaluate(f, a);
  const stang = () => ev(() => { while (window.__R.namn) window.__stang(); });
  await pg.waitForTimeout(600); await stang();
  const mapp = IAP ? path.join(ROOT, 'app', 'store', 'iap') : path.join(ROOT, 'app', 'store', 'skarmbilder', lang);
  fs.mkdirSync(mapp, { recursive: true });
  if (IAP) {
    await ev(() => window.__visa('butik', {}));
    await pg.waitForTimeout(700); await pg.screenshot({ path: path.join(mapp, 'granskning.jpg'), type: 'jpeg', quality: 92 });
    console.log('✓ app/store/iap/granskning.jpg'); await pg.close(); continue;
  }
  async function tryck(id, vanta = 250) {
    for (let f = 0; f < 40; f++) {
      const p = await ev((id) => { const z = window.__zon(id); if (!z) return null; const v = window.__V, r = document.getElementById('spel').getBoundingClientRect(); return [r.left + (z.x + z.w / 2) * r.width / v.W, r.top + (z.y + z.h / 2) * r.height / v.H]; }, id);
      if (p) { await pg.mouse.click(p[0], p[1]); await pg.waitForTimeout(vanta); return true; }
      await pg.waitForTimeout(100);
    }
    throw new Error('hittar inte ' + id);
  }
  let n = 0;
  const bild = async (vanta = 400) => { await pg.waitForTimeout(vanta); await ev(() => { window.__G.toast = null; }); await pg.waitForTimeout(80); await pg.screenshot({ path: path.join(mapp, `${enh}-${++n}.png`) }); };

  // 1. butiken full av kunder (de kommer in medan spelet går)
  await pg.waitForTimeout(16000); await stang();
  await bild(300);
  // 2. paketet: sista kortet är legendariskt
  await ev(() => window.__oppna(2, [30, 33, 31, 32, 38]));
  await tryck('paket', 800);
  // tryck tills sista kortet är vänt (rivningen tar en sekund och kan äta ett tryck)
  for (let i = 0; i < 40 && (await ev(() => window.__O.fas)) !== 'klar'; i++) { if (await ev(() => !!window.__zon('hog'))) await tryck('hog', 380); else await pg.waitForTimeout(150); }
  if ((await ev(() => window.__O.fas)) !== 'klar') throw new Error('paketet blev inte klart');
  await bild(1500);
  await ev(() => { window.__G.var = 'butik'; }); await stang();
  // 3. duellen tur för tur (Carl 19 dec): spelar tre turer så att bordet har kort på båda sidor, sedan bild
  await ev(() => window.__duell('stam'));
  // regelrutan kan komma upp efter en stund: stäng tills den är borta
  for (let i = 0; i < 4; i++) { await pg.waitForTimeout(350); await stang(); }
  await ev(async () => { window.__DM = await import('/js/duell.js'); });
  for (let varv = 0; varv < 3; varv++) {
    await pg.waitForFunction(() => { const D = window.__DV.D; return D && (D.vem === 'jag' || D.laget !== 'spel'); }, null, { timeout: 15000 }).catch(() => {});
    if (!(await ev(() => window.__DV.D.laget === 'spel'))) break;
    for (let n = 0; n < 4; n++) {
      const i = await ev(() => { const D = window.__DV.D; return D.jag.hand.findIndex((id) => window.__DM.kanSpela(D, 'jag', id)); });
      if (i < 0) break;
      for (let f = 0; f < 5 && !(await ev(() => !!window.__zon('bord_jag'))); f++) { await stang(); await tryck('hand' + i, 250); }
      if (!(await ev(() => !!window.__zon('bord_jag')))) throw new Error('kortet gick inte att välja: ' + await ev((i) => JSON.stringify({ ruta: window.__R.namn, vem: window.__DV.D.vem, vald: window.__DV.vald, i, hand: window.__DV.D.jag.hand }), i));
      await tryck('bord_jag', 300);
    }
    if (varv === 2) { const i = await ev(() => window.__DV.D.jag.bord.findIndex((k) => window.__DM.kanAnfalla(window.__DV.D, 'jag', k.uid))); if (i >= 0) await tryck('kort_jag_' + i, 200); break; }
    await tryck('duell_klar', 300);
  }
  await bild(600);
  await ev(() => { window.__DV.D = null; window.__G.var = 'butik'; }); await stang();
  // 4. albumet (Moss-sidan, nästan full)
  await ev(() => window.__visa('album', { e: 1 }));
  await bild(500); await stang();
  // 5. grossisten
  await ev(() => window.__visa('lager', {}));
  await bild(500); await stang();
  // 6. ett kort i närbild
  await ev(() => window.__visa('kort', { id: 44 }));
  await bild(500);
  console.log(`✓ ${lang} ${enh}: ${n} bilder`);
  await pg.close();
}
await br.close(); srv.close();
if (fel.length) { console.log('FEL:\n' + [...new Set(fel)].join('\n')); process.exitCode = 1; }
