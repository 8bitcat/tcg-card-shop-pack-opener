// Före- och efterbilder till omritningen (OMRITNING.md): node tools/omritning.mjs <fore|efter> [grupp,grupp]
//   → tools/out/omritning/<scen>-<fore|efter>.png, 390×844. Grupperna körs på fyra parallella sidor (under en minut).
// Samma sparfil, klocka och slumpfrö varje gång, så att bilderna går att jämföra.
import { chromium } from 'playwright';
import fs from 'node:fs';
import { startServer } from './serve.mjs';
const LAGE = process.argv[2] || 'efter', BARA = process.argv[3]?.split(','), UT = 'tools/out/omritning';
fs.mkdirSync(UT, { recursive: true });
const PORT = 9700 + Math.floor(Math.random() * 280), srv = await startServer(PORT), br = await chromium.launch({ args: ['--use-angle=d3d11'] });
const NU = new Date('2026-12-18T18:00:00').getTime(), fel = [];
const full = (o = {}) => {
  const saknas = new Set([2, 20, 56, 74, 26, 47, 65, 14, 29, 41, 53]), kort = {}, album = [];
  for (let id = 0; id < 240; id++) if (!saknas.has(id) && !(id > 74 && id % 4 === 3)) { album.push(id); kort[id] = 1 + (id * 7) % 3; }
  const bygg = {}; for (const k of ['skylt', 'hylla2', 'bitrade', 'vitrin3', 'dekor', 'bord2', 'lampor', 'hylla3', 'vitrin4', 'hall']) bygg[k] = 1;
  return { v: 1, skapad: NU - 9 * 864e5, mynt: 48450, xp: 16000, lager: [36, 24, 18, 9, 12, 12, 12, 12], hyllor: [0, 1, 3, 5], bygg, kort, album, lek: [9, 24, 33, 16, 31, 46, 44, 38],
    vitrin: [44, 38, 23, 32, 8].map((id) => ({ id, t: NU })), inred: { matta: 1, vaxt: 1, soffa: 1, lampa: 1, akvarium: 1, staty: 1 },
    duell: { vinster: 23, forluster: 9, pokaler: 3, dag: '', idag: 0 }, gava: { i: 3, sista: '2026-12-18' }, svit: { n: 4, sista: '2026-12-18', bast: 6, forlat: '' },
    sald: 1460, intakt: 61200, oppnade: 212, borta: NU, kop: { own: { glanshylla: 1 }, tx: [] }, erbj: { ladaSedd: true, pase: true, hylla: true, parm: true, agare: true, fickaDag: '2099-01-01' },
    guide: { steg: 6, klar: true }, sessioner: 30, nick: 'Lucky Trader 42', ljud: { musik: 0, ljud: 0 }, sett: { notisFragad: true, hetDag: '2026-12-18', regler: true, coach: true }, ...o };
};
const nyborjare = full({ mynt: 900, xp: 60, lager: [14, 0, 0, 0, 0, 0, 0, 0], hyllor: [0, -1, -1, -1], bygg: {}, inred: {}, vitrin: [null, null, null, null, null], kop: { own: {}, tx: [] }, gava: { i: 0, sista: '' }, duell: { vinster: 1, forluster: 0 } });
async function sida(spar, fraga = '') {
  const pg = await br.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  pg.on('pageerror', (e) => fel.push(e.message));
  await pg.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  await pg.route('**/appar.8bitcat.io/**', (r) => r.fulfill({ status: 503, body: '' }));
  await pg.route('**/tcgcardshop.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"kod":"482915","vanner":[{"kod":"222333","namn":"Lucky Trader 42","rang":3,"streak":4,"idag":null,"inne":true}],"topp":[{"plats":1,"namn":"Lucky Trader 42","lager":7,"poang":30},{"plats":2,"namn":"Brave Owl 7","lager":5,"poang":21}],"antal":2}' }));
  await pg.clock.setFixedTime(new Date(NU));
  await pg.addInitScript((s) => { let n = 7; Math.random = () => { n = (n * 16807) % 2147483647; return n / 2147483647; }; if (s && !sessionStorage.getItem('x')) { sessionStorage.setItem('x', 1); localStorage.setItem('tcgcardshop.spar', JSON.stringify(s)); } }, spar);
  await pg.goto(`http://127.0.0.1:${PORT}/?lang=sv&notch=1${fraga}`);
  await pg.waitForFunction(() => window.__G && window.__zon);
  await pg.waitForTimeout(500);
  const stang = () => pg.evaluate(() => { while (window.__R.namn) window.__stang(); window.__G.toast = null; });
  const foto = async (namn, vanta = 350) => { await pg.waitForTimeout(vanta); await pg.screenshot({ path: `${UT}/${namn}-${LAGE}.png` }); };
  const tryck = async (id, vanta = 250) => { for (let f = 0; f < 40; f++) { const p = await pg.evaluate((id) => { const z = window.__zon(id), v = window.__V; return z && [(z.x + z.w / 2) * innerWidth / v.W, (z.y + z.h / 2) * innerHeight / v.H]; }, id); if (p) { await pg.mouse.click(p[0], p[1]); await pg.waitForTimeout(vanta); return true; } await pg.waitForTimeout(80); } console.log('saknas', id); return false; };
  const ruta = async (fil, namn, d = {}, v = 350) => { await stang(); await pg.evaluate(([n, d]) => { if (d.kvar) d.kvar = () => 47 * 3600e3; window.__visa(n, d); }, [namn, d]); await foto(fil, v); };
  return { pg, stang, foto, tryck, ruta };
}
const GRUPP = {
  async butik() {
    for (const [namn, s, v] of [['butik-ny', null, 900], ['butik-borjan', nyborjare, 7000], ['butik-full', full(), 13000]]) { const p = await sida(s); if (s) await p.stang(); await p.foto(namn, v); await p.pg.close(); }
  },
  async vinter() {
    const p = await sida(full({ kop: { own: { glanshylla: 1, vintertema: 1, rygg: 1 }, tx: [] } })); await p.stang(); await p.foto('butik-vinter', 9000);
    await p.pg.evaluate(() => window.__oppna(5)); await p.foto('paket-stjarnfallet', 900); await p.tryck('paket', 1300); await p.foto('hog-stjarnrygg'); await p.pg.close();
  },
  async oppna() {
    const p = await sida(full()); await p.stang();
    await p.pg.evaluate(() => window.__oppna(2, [30, 33, 31, 32, 38])); await p.foto('paket', 700);
    await p.tryck('paket', 450); await p.foto('paket-rivs', 0); await p.pg.waitForTimeout(700); await p.foto('hog');
    for (let i = 0; i < 4; i++) await p.tryck('hog', 420); await p.foto('kort-vant'); await p.tryck('hog', 1700); await p.foto('legendariskt', 900); await p.pg.close();
  },
  async rutor1() {
    const p = await sida(full()); 
    for (const [f, n, d] of [['grossisten', 'lager'], ['hylla', 'hylla', { i: 0 }], ['vitrinen', 'vitrin'], ['album-glod', 'album', { e: 0 }], ['album-mossa', 'album', { e: 1 }], ['album-storm', 'album', { e: 2 }], ['album-tidvatten', 'album', { e: 3 }], ['album-skugga', 'album', { e: 4 }], ['album-stjarnfallet', 'album', { e: 5 }], ['album-kristall', 'album', { e: 6 }], ['album-korall', 'album', { e: 7 }], ['album-frostglans', 'album', { e: 't' }], ['kort', 'kort', { id: 44 }], ['lek', 'lek'], ['bygg', 'bygg']]) await p.ruta(f, n, d);
    await p.tryck('flik_inred'); await p.foto('inred'); await p.pg.close();
  },
  async rutor2() {
    const p = await sida(full());
    for (const [f, n, d, v] of [['kop', 'butik'], ['gava', 'gava'], ['kassa', 'kassa'], ['rykte', 'rykte'], ['kompisar', 'vanner', {}, 700], ['topplista', 'topp', {}, 700], ['installningar', 'install'], ['sprak', 'sprak'], ['fler-spel', 'fler', {}, 900], ['erbjudande', 'erbjudande', { k: 'startlada', kvar: 1 }], ['notiser', 'notis'], ['medan-du-var-borta', 'bort', { res: { sek: 9000, antal: 14, summa: 1210 } }], ['valj-paket', 'oppnaVal'], ['handelse', 'handelse'], ['pass', 'pass'], ['dueller', 'duell'], ['turnering', 'turnering']]) await p.ruta(f, n, d, v);
    await p.pg.close();
  },
  async duell() {
    const p = await sida(full()); await p.stang(); await p.pg.evaluate(() => window.__duell('stam')); await p.pg.waitForTimeout(400); await p.stang(); await p.foto('duell-start', 1300);
    await p.pg.evaluate(async () => { window.__DM = await import('/js/duell.js'); });
    for (let varv = 0; varv < 4; varv++) {
      await p.pg.waitForFunction(() => { const D = window.__DV.D; return D.vem === 'jag' || D.laget !== 'spel'; }, null, { timeout: 15000 }).catch(() => {});
      for (let n = 0; n < 4; n++) { const i = await p.pg.evaluate(() => { const D = window.__DV.D; return D.jag.hand.findIndex((id) => window.__DM.kanSpela(D, 'jag', id)); }); if (i < 0) break; await p.tryck('hand' + i, 120); await p.tryck('bord_jag', 250); }
      if (varv === 3) break; await p.tryck('duell_klar', 200);
    }
    await p.foto('duell-mitt', 1200); await p.pg.close();
  },
};
const kor = Object.keys(GRUPP).filter((k) => !BARA || BARA.includes(k));
await Promise.all(kor.map((k) => GRUPP[k]().catch((e) => fel.push(k + ': ' + e.message))));
await br.close(); srv.close();
console.log(fel.length ? ['FEL', ...new Set(fel)] : 'klart', fs.readdirSync(UT).filter((f) => f.endsWith(`-${LAGE}.png`)).length, 'bilder');
process.exit(fel.length ? 1 : 0);
