// Röktest och skärmbilder med Playwright: node tools/prov.mjs [sv|en] [bredd höjd dpr]
// Spelar som en ny spelare genom guiden (gratispaketet, öppna, samlarens bud, grossisten, en låda, duellerna), spelar en
// duell, öppnar alla rutor och tar en skärmbild av varje. Avslutar med fel om konsolen visar fel.
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
import fs from 'node:fs';
const lang = process.argv[2] || 'sv', W = +(process.argv[3] || 390), H = +(process.argv[4] || 844), D = +(process.argv[5] || 3);
const PORT = 8981 + Math.floor(Math.random() * 500);
const srv = await startServer(PORT);
const br = await chromium.launch({ args: ['--use-angle=d3d11'] });
const pg = await br.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: D });
const errs = [];
pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
pg.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message));
await pg.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await pg.route('**/appar.8bitcat.io/**', (r) => r.fulfill({ status: 503, body: '' }));
await pg.route('**/tcgcardshop.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"kod":"123456","vanner":[{"kod":"222333","namn":"Lucky Trader 42","rang":3,"streak":4,"idag":null,"inne":true}],"topp":[{"plats":1,"namn":"Lucky Trader 42","lager":7,"poang":30}],"antal":1}' }));
fs.mkdirSync('shots', { recursive: true });
await pg.goto(`http://127.0.0.1:${PORT}/?lang=${lang}&notch=1&testkop=1`);
await pg.waitForFunction(() => window.__G && window.__zon, null, { timeout: 20000 });
const n = { i: 0 };
const shot = async (name) => { await pg.waitForTimeout(400); await pg.screenshot({ path: `shots/${lang}-${String(++n.i).padStart(2, '0')}-${name}.png` }); };
const ev = (f, a) => pg.evaluate(f, a);
// tryck mitt på en tryckyta (id) från förra bildrutan
async function tryck(id, vanta = 250) {
  for (let f = 0; f < 40; f++) {
    const p = await ev((id) => { const z = window.__zon(id); if (!z) return null; const v = window.__V, r = document.getElementById('spel').getBoundingClientRect(); return [(z.x + z.w / 2) * r.width / v.W, (z.y + z.h / 2) * r.height / v.H]; }, id);
    if (p) { await pg.mouse.click(p[0], p[1]); await pg.waitForTimeout(vanta); return true; }
    await pg.waitForTimeout(100);
  }
  throw new Error('hittar inte ' + id);
}
const steg = () => ev(() => window.__S.guide);

await shot('start');
await tryck('gratispaket');
await shot('paket');
await tryck('paket', 800);
await shot('rivet');
for (let i = 0; i < 4; i++) await tryck('hog', 350);
await tryck('hog', 300);
await shot('sista-laddar');
await pg.waitForTimeout(1600);
await shot('glans');
await pg.waitForTimeout(800);
await tryck('oppna_klar', 400);
await shot('tillbaka');
// samlaren går in och bjuder
await pg.waitForFunction(() => window.__R.namn === 'bud', null, { timeout: 30000 });
await shot('bud');
await tryck('bud_salj');
await shot('efter-bud');
await tryck('nav_lager');
await shot('grossist');
await tryck('lada_0');
await shot('lada-kopt');
await tryck('hylla0');
await shot('guide-hylla');
await tryck('pris_1');
await tryck('stang');
await tryck('vitrin');
await shot('guide-vitrin');
await tryck('vl_*');
await shot('guide-valj');
await tryck('nat_*', 400);
await tryck('stang');
await tryck('nav_duell');
await shot('duellval');
console.log('guiden:', JSON.stringify(await steg()));
await tryck('duell_stam', 500);
await shot('duell-coach');
// spela lärduellen tur för tur (Carl 19 dec): lägg ut det som går, anfall hjälten, Avsluta tur
await ev(async () => { const m = await import('/js/duell.js'); window.__DM = m; });
for (let varv = 0; varv < 25; varv++) {
  const L = await ev(() => { const D = window.__DV.D; return { laget: D.laget, vem: D.vem }; });
  if (L.laget !== 'spel') break;
  if (L.vem !== 'jag') { await pg.waitForTimeout(600); continue; }
  for (let n = 0; n < 6; n++) {
    const i = await ev(() => { const D = window.__DV.D; return D.jag.hand.findIndex((id) => window.__DM.kanSpela(D, 'jag', id)); });
    if (i < 0) break;
    await tryck('hand' + i, 150);
    if (varv === 0 && n === 0) await shot('duell-coach-bord');
    await tryck('bord_jag', 300);
  }
  for (let n = 0; n < 5; n++) {
    const a = await ev(() => { const D = window.__DV.D; if (D.laget !== 'spel') return null; const i = D.jag.bord.findIndex((k) => window.__DM.kanAnfalla(D, 'jag', k.uid)); if (i < 0) return null; const mal = window.__DM.malFor(D, 'jag', D.jag.bord[i].uid); return { i, mal: mal.includes('hjalte') ? 'mal_hjalte' : 'kort_mot_' + D.mot.bord.findIndex((k) => k.uid === mal[0]) }; });
    if (!a) break;
    await tryck('kort_jag_' + a.i, 150); await tryck(a.mal, 500);
  }
  if (varv === 0) await shot('duell-coach-klar');
  if (varv === 1) await shot('duell-tur2');
  if (!(await ev(() => window.__DV.D.laget === 'spel'))) break;
  await tryck('duell_klar', 800);
}
await pg.waitForTimeout(3500);
await shot('duellslut');
await tryck('duell_hem');
await pg.waitForTimeout(500);
await shot('butik-efter');
// alla rutor
for (const [namn, d] of [['hylla', { i: 0 }], ['vitrin', {}], ['album', { e: 0 }], ['kort', { id: 8 }], ['lek', {}], ['bygg', {}], ['butik', {}], ['gava', {}], ['kassa', {}], ['rykte', {}], ['vanner', {}], ['topp', {}], ['install', {}], ['sprak', {}], ['fler', {}], ['erbjudande', { k: 'startlada', kvar: 1 }], ['notis', {}], ['bort', { res: { sek: 9000, antal: 14, summa: 1210 } }], ['oppnaVal', {}]]) {
  await ev(([namn, d]) => { while (window.__R.namn) window.__stang(); const x = { ...d }; if (x.kvar) x.kvar = () => 50 * 3600e3; window.__visa(namn, x); }, [namn, d]);
  await pg.waitForTimeout(namn === 'fler' || namn === 'topp' ? 900 : 200);
  await shot('ruta-' + namn);
}
console.log('fel i konsolen:', errs.length ? errs : 'inga');
console.log('läget:', JSON.stringify(await ev(() => ({ mynt: window.__S.mynt, xp: window.__S.xp, lager: window.__S.lager, album: window.__S.album.length, guide: window.__S.guide, vinster: window.__S.duell.vinster, forl: window.__S.duell.forluster }))));
await br.close(); srv.close();
process.exit(errs.length ? 1 : 0);
