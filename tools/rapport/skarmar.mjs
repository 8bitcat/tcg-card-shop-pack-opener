// Rapportens skärmbilder (rules/rapport.md, flik UX och Spelmoment). Ändrar ingen spelkod: skarm.js får bara en extra
// rad i svaret (window.__allaZoner) så att alla tryckytor kan mätas.
//   node tools/rapport/skarmar.mjs   → <UT>/raw/*.png och <UT>/zoner.json
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { startServer } from '../serve.mjs';
const UT = 'D:/GamesProjects/kontrolltorn/app/rapporter/tcg-card-shop-pack-opener';
const RAW = path.join(UT, 'raw');
fs.mkdirSync(RAW, { recursive: true });
const PORT = 9400 + Math.floor(Math.random() * 300);
const srv = await startServer(PORT);
const br = await chromium.launch({ args: ['--use-angle=d3d11'] });
const zonlogg = {};
const fel = [];

function spar() {
  const saknas = new Set([2, 20, 56, 74, 26, 47, 65, 14, 29, 41, 53, 59, 62, 68, 71, 73, 70]);
  const album = []; const kort = {};
  for (let id = 0; id < 75; id++) if (!saknas.has(id)) { album.push(id); kort[id] = 1 + (id * 7) % 3; }
  const nu = Date.now(), d = new Date(), idag = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const bygg = {}; for (const k of ['skylt', 'hylla2', 'vitrin3', 'dekor', 'bord2', 'lampor']) bygg[k] = 1;
  return {
    v: 1, skapad: nu - 9 * 864e5, mynt: 6450, xp: 1500,
    lager: [36, 24, 18, 0, 0], pris: [1, 1, 1, 1, 1], hyllor: [0, 1, -1, -1], bygg, kort, album,
    lek: [9, 24, 33, 16, 31, 46, 44, 38],
    vitrin: [{ id: 44, t: nu }, { id: 38, t: nu }, { id: 23, t: nu }, null, null],
    sidor: { 0: nu - 3e8 }, omslag: '',
    duell: { vinster: 9, forluster: 4, dag: idag, idag: 1, utmanare: '', kvall: '', kvallSteg: 0, forstaVinst: nu - 8e8 },
    gava: { i: 3, sista: '' }, svit: { n: 3, sista: '', bast: 3, forlat: '' },
    sald: 460, intakt: 21200, kunderGick: 12, oppnade: 64, borta: nu - 5 * 3600e3,
    kop: { own: {}, tx: [] }, erbj: { lada: 0, ladaSedd: true, pase: true, hylla: true, parm: true, agare: true },
    guide: { steg: 6, klar: true }, dagar: [idag], sessioner: 8, glada: 2, nick: 'Lucky Trader 42',
    ljud: { musik: 0, ljud: 0 }, sett: { notisFragad: true }, ab: 'a',
  };
}

async function sida(w, h, { avancerad = false, notch = true } = {}) {
  const pg = await br.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  pg.on('pageerror', (e) => fel.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) fel.push(m.text()); });
  await pg.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  await pg.route('**/appar.8bitcat.io/**', (r) => r.fulfill({ status: 503, body: '' }));
  await pg.route('**/tcgcardshop.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"kod":"482915","vanner":[{"kod":"222333","namn":"Lucky Trader 42","rang":3,"streak":4,"idag":null,"inne":true}],"topp":[{"plats":1,"namn":"Lucky Trader 42","lager":7,"poang":30}],"antal":1}' }));
  await pg.route('**/js/skarm.js', async (r) => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()) + '\nwindow.__allaZoner = () => zoner;\n' }); });
  if (avancerad) await pg.addInitScript((s) => { if (!sessionStorage.getItem('lagd')) { localStorage.setItem('tcgcardshop.spar', JSON.stringify(s)); sessionStorage.setItem('lagd', '1'); } }, spar());
  await pg.goto(`http://127.0.0.1:${PORT}/?lang=sv${notch ? '&notch=1' : ''}&testkop=1`);
  await pg.waitForFunction(() => window.__G && window.__zon && window.__allaZoner, null, { timeout: 30000 });
  return pg;
}
const ev = (pg, f, a) => pg.evaluate(f, a);
async function tryck(pg, id, vanta = 250) {
  for (let f = 0; f < 60; f++) {
    const p = await ev(pg, (id) => { const z = window.__zon(id); if (!z) return null; const v = window.__V, r = document.getElementById('spel').getBoundingClientRect(); return [r.left + (z.x + z.w / 2) * r.width / v.W, r.top + (z.y + z.h / 2) * r.height / v.H]; }, id);
    if (p) { await pg.mouse.click(p[0], p[1]); await pg.waitForTimeout(vanta); return true; }
    await pg.waitForTimeout(100);
  }
  throw new Error('hittar inte ' + id);
}
// mät tryckytorna: storlek i punkter, utanför skärmen, bakom annat (en annan yta tar trycket mitt på)
const matZoner = (pg) => ev(pg, () => {
  const v = window.__V, r = document.getElementById('spel').getBoundingClientRect(), k = r.width / v.W;
  const Z = window.__allaZoner();
  const traff = (x, y) => { for (let i = Z.length - 1; i >= 0; i--) { const z = Z[i], n = z.nyp; if (x >= z.x - n && x < z.x + z.w + n && y >= z.y - n && y < z.y + z.h + n) return z; } return null; };
  return Z.filter((z) => z.id !== 'guide_block' && z.w < 9000).map((z) => {
    const t = traff(z.x + z.w / 2, z.y + z.h / 2);
    const ute = z.x < 0 || z.y < v.top || z.x + z.w > v.W || z.y + z.h > v.H - v.bot;
    return { id: z.id, x: Math.round(z.x * k), y: Math.round(z.y * k), w: Math.round(z.w * k), h: Math.round(z.h * k), ute, bakom: t && t !== z ? t.id : null };
  });
});
async function bild(pg, namn, vanta = 350, zoner = true) {
  await pg.waitForTimeout(vanta);
  await pg.screenshot({ path: path.join(RAW, namn + '.png') });
  if (zoner) zonlogg[namn] = await matZoner(pg);
  console.log('·', namn);
}

// ---------- A: ny spelare genom guiden och första duellen, 390×844 ----------
{
  const pg = await sida(390, 844);
  await bild(pg, 'ny-start', 900);
  await tryck(pg, 'gratispaket');
  await bild(pg, 'ny-paket');
  await tryck(pg, 'paket', 800);
  await bild(pg, 'ny-rivet', 50);
  for (let i = 0; i < 4; i++) await tryck(pg, 'hog', 350);
  await bild(pg, 'ny-vand', 50);
  await tryck(pg, 'hog', 300);
  await pg.waitForTimeout(1300);
  await bild(pg, 'ny-glans', 0);
  await pg.waitForTimeout(2500);
  await bild(pg, 'ny-tillbaka', 0);
  await pg.waitForFunction(() => window.__R.namn === 'bud', null, { timeout: 40000 });
  await bild(pg, 'ny-bud');
  await tryck(pg, 'bud_salj');
  await bild(pg, 'ny-efterbud');
  await tryck(pg, 'nav_lager');
  await bild(pg, 'ny-grossist');
  await tryck(pg, 'lada_0');
  await bild(pg, 'ny-ladakopt');
  await tryck(pg, 'nav_duell');
  await bild(pg, 'ny-duellval');
  await tryck(pg, 'duell_stam', 500);
  await bild(pg, 'ny-regler');
  await tryck(pg, 'stang');
  await bild(pg, 'ny-duell');
  for (let r = 0; r < 3; r++) {
    for (let k = 0; k < 3; k++) {
      const ok = await ev(pg, () => { const D = window.__DV.D; return D && D.laget === 'spel'; });
      if (!ok) break;
      const hand = await ev(pg, () => window.__DV.D.jag.hand.length);
      let lagt = false;
      for (let i = 0; i < hand && !lagt; i++) {
        await tryck(pg, 'hand' + i, 150);
        if (r === 0 && k === 0) await bild(pg, 'ny-duell-valt', 100);
        for (let b = 0; b < 3; b++) { const z = await ev(pg, (b) => !!window.__zon('bana' + b), b); if (z) { const fore = await ev(pg, () => window.__DV.D.lagda.length); await tryck(pg, 'bana' + ((b + r) % 3), 150); if (await ev(pg, () => window.__DV.D.lagda.length) > fore) { lagt = true; break; } } }
        if (!lagt) await ev(pg, () => { window.__DV.vald = null; });
      }
      if (!lagt) break;
    }
    if (r === 1) await bild(pg, 'ny-duell-r2');
    await tryck(pg, 'duell_klar', 300);
    if (r === 0) await bild(pg, 'ny-duell-avslojar', 500, false);
    await pg.waitForFunction((r) => { const D = window.__DV.D; return !D || D.laget !== 'spel' || D.runda > r + 1; }, r, { timeout: 15000 }).catch(() => {});
  }
  await pg.waitForTimeout(2200);
  await bild(pg, 'ny-duellslut');
  await tryck(pg, 'duell_hem');
  await bild(pg, 'ny-efterduell', 800);
  console.log('guiden:', JSON.stringify(await ev(pg, () => window.__S.guide)));
  // andra speltillfället: ladda om sidan (samma sparfil)
  await pg.reload(); await pg.waitForFunction(() => window.__G && window.__allaZoner, null, { timeout: 30000 });
  await bild(pg, 'ny-andra-start', 1500);
  await pg.close();
}

// ---------- B: spelare som kommit en bit, 390×844 ----------
{
  const pg = await sida(390, 844, { avancerad: true });
  await bild(pg, 'av-ankomst', 1200);     // rutor som öppnas själva (borta-försäljning, gåva)
  for (let i = 0; i < 3; i++) { const n = await ev(pg, () => window.__R.namn); if (!n) break; await bild(pg, 'av-auto-' + n, 100); await ev(pg, () => window.__stang()); await pg.waitForTimeout(300); }
  await pg.waitForTimeout(9000);
  await bild(pg, 'av-butik');
  for (const [namn, d] of [['hylla', { i: 0 }], ['vitrin', {}], ['album', { e: 0 }], ['kort', { id: 8 }], ['lek', {}], ['bygg', {}], ['butik', {}], ['gava', {}], ['kassa', {}], ['rykte', {}], ['vanner', {}], ['topp', {}], ['install', {}], ['sprak', {}], ['fler', {}], ['erbjudande', { k: 'startlada', kvar: 1 }], ['notis', {}], ['bort', { res: { sek: 9000, antal: 14, summa: 1210 } }], ['oppnaVal', {}], ['lager', {}], ['duell', {}]]) {
    await ev(pg, ([namn, d]) => { while (window.__R.namn) window.__stang(); const x = { ...d }; if (x.kvar) x.kvar = () => 50 * 3600e3; window.__visa(namn, x); }, [namn, d]);
    await bild(pg, 'r-' + namn, namn === 'fler' || namn === 'topp' ? 900 : 300);
  }
  // butiken (köpen) nedskrollad: syns Myntkistan och Återställ köp?
  await ev(pg, () => { while (window.__R.namn) window.__stang(); window.__visa('butik', {}); });
  await pg.waitForTimeout(300);
  await pg.mouse.move(195, 500); await pg.mouse.wheel(0, 900); await pg.waitForTimeout(400);
  await bild(pg, 'r-butik-ner', 200);
  await pg.close();
}

// ---------- C: 430×932 och utan notch (webbläsarens höjd) ----------
{
  const pg = await sida(430, 932, { avancerad: true });
  await ev(pg, () => { while (window.__R.namn) window.__stang(); });
  await pg.waitForTimeout(6000);
  await bild(pg, 'av430-butik');
  await ev(pg, () => window.__visa('lager', {})); await bild(pg, 'av430-lager');
  await ev(pg, () => { while (window.__R.namn) window.__stang(); window.__visa('album', { e: 1 }); }); await bild(pg, 'av430-album');
  await pg.close();
  const p2 = await sida(390, 844, { avancerad: true, notch: false });
  await ev(p2, () => { while (window.__R.namn) window.__stang(); });
  await p2.waitForTimeout(5000);
  await bild(p2, 'utannotch-butik');
  await p2.close();
  const p3 = await sida(430, 932);
  await bild(p3, 'ny430-start', 900);
  await p3.close();
}
fs.writeFileSync(path.join(UT, 'zoner.json'), JSON.stringify(zonlogg, null, 1));
console.log('fel i konsolen:', fel.length ? [...new Set(fel)] : 'inga');
await br.close(); srv.close();
