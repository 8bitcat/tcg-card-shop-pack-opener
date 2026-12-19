// Prov av duellen tur för tur (Carl 19 dec): spelar en hel duell med riktiga tryck (handen → bordet, anfall,
// Avsluta tur), tar bilder i shots/duell-*.png och kollar att slutrutan kommer och att inga fel uppstår.
// node tools/prov-duell.mjs [sv|en] [coach]
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const sprak = process.argv[2] || 'sv', coach = process.argv[3] === 'coach';
const PORT = 9400 + Math.floor(Math.random() * 300), srv = await startServer(PORT);
const br = await chromium.launch(); const pg = await br.newPage({ viewport: { width: 390, height: 844 } });
const fel = []; pg.on('pageerror', (e) => fel.push(e.message));
await pg.route('**/*.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await pg.addInitScript((coach) => { if (sessionStorage.getItem('x')) return; sessionStorage.setItem('x', 1);
  localStorage.setItem('tcgcardshop.spar', JSON.stringify({ v: 1, mynt: 500, xp: 300, lager: [5, 0, 0, 0, 0], hyllor: [0, -1, -1, -1], bygg: {}, kort: { 0: 1, 1: 1, 3: 1, 4: 1, 5: 1, 6: 1, 9: 1, 12: 1 }, album: [0], lek: [0, 3, 6, 9, 12, 1, 4, 5], guide: { steg: 6, klar: true }, duell: coach ? { vinster: 0, forluster: 0 } : { vinster: 3, forluster: 1 }, sessioner: 5, erbj: { ladaSedd: true, pase: true, hylla: true, parm: true, agare: true }, sett: { notisFragad: true, regler: true, coach: !coach } })); }, coach);
await pg.clock.install();
await pg.goto(`http://127.0.0.1:${PORT}/?lang=${sprak}&notch=1`);
await pg.clock.runFor(1500);
await pg.waitForFunction(() => window.__S);
await pg.evaluate(() => { while (window.__R.namn) window.__stang(); window.__duell('stamkund'); while (window.__R.namn) window.__stang(); });
await pg.clock.runFor(1500);
const sk = 844 / await pg.evaluate(() => window.__V.H);
const tryck = async (id) => { const z = await pg.evaluate((id) => { const z = window.__zon(id); return z && { x: z.x + z.w / 2, y: z.y + z.h / 2 }; }, id); if (z) { await pg.mouse.click(z.x * sk, z.y * sk); await pg.clock.runFor(120); } return !!z; };
const lage = () => pg.evaluate(() => { const D = window.__DV.D; return { vem: D.vem, laget: D.laget, tur: D.tur, energi: D.jag.energi, hand: D.jag.hand.slice(), kan: D.jag.hand.map((id, i) => i).filter((i) => window.__KAN(D, D.jag.hand[i])), redo: D.jag.bord.map((k, i) => i).filter((i) => D.jag.bord[i].redo), liv: [D.jag.liv, D.mot.liv], bord: [D.jag.bord.length, D.mot.bord.length] }; });
await pg.evaluate(async () => { const m = await import('/js/duell.js'); window.__KAN = (D, id) => m.kanSpela(D, 'jag', id); window.__MAL = (D, uid) => m.malFor(D, 'jag', uid); });
let bild = 0;
const foto = async (namn) => pg.screenshot({ path: `shots/duell-${String(bild++).padStart(2, '0')}-${namn}.png` });
await foto('start');
for (let varv = 0; varv < 30; varv++) {
  let L = await lage();
  if (L.laget !== 'spel') break;
  if (L.vem !== 'jag') { await pg.clock.runFor(500); continue; }
  // lägg ut allt som går: tryck på kortet, sedan på bordet
  for (let n = 0; n < 6; n++) {
    L = await lage(); if (!L.kan.length) break;
    await tryck('hand' + L.kan[L.kan.length - 1]);
    if (varv === 0 && n === 0) await foto('valt');
    await tryck('bord_jag'); await pg.clock.runFor(300);
    if (varv === 0 && n === 0) await foto('lagt');
  }
  // anfall med varje redo kort: hjälten om det går, annars första målet
  for (let n = 0; n < 5; n++) {
    L = await lage(); if (!L.redo.length || L.laget !== 'spel') break;
    await tryck(`kort_jag_${L.redo[0]}`);
    const m = await pg.evaluate((i) => { const D = window.__DV.D; return window.__MAL(D, D.jag.bord[i].uid).map((u) => u === 'hjalte' ? 'mal_hjalte' : 'kort_mot_' + D.mot.bord.findIndex((k) => k.uid === u)); }, L.redo[0]);
    if (!m.length) break;
    if (bild < 8) await foto('anfall-val');
    await tryck(m.includes('mal_hjalte') ? 'mal_hjalte' : m[0]);
    await pg.clock.runFor(120); if (bild < 9) await foto('anfall'); await pg.clock.runFor(500);
  }
  L = await lage(); if (L.laget !== 'spel') break;
  if (bild < 10) await foto('fore-slut');
  await tryck('duell_klar');
  await pg.clock.runFor(1600); if (bild < 12) await foto('mot-tur');
  for (let w = 0; w < 30 && (await lage()).vem === 'mot' && (await lage()).laget === 'spel'; w++) await pg.clock.runFor(500);
  console.log('tur', L.tur, 'liv', JSON.stringify((await lage()).liv), 'bord', JSON.stringify((await lage()).bord));
}
await pg.clock.runFor(800); await foto('slut-banderoll');
await pg.clock.runFor(2500);
const ruta = await pg.evaluate(() => window.__R.namn);
await foto('slutruta');
console.log('ruta', ruta, ruta === 'duellslut' && !fel.length ? 'GODKÄNT' : 'UNDERKÄNT', fel);
await br.close(); srv.close();
