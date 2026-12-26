// Prov (balansrundan): sparfiler som den gamla versionen själv har skrivit laddas i dagens kod. Inget får försvinna, låsas eller ge mindre.
//   node tools/prov-gamla-sparfiler.mjs <mapp med gamla versionens index.html och js>
import { chromium } from 'playwright';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const NY = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), GAMMAL = path.resolve(process.argv[2]);
let rot = GAMMAL;
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.json': 'application/json', '.css': 'text/css' };
const srv = http.createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'); let f = path.join(rot, p); if (!fs.existsSync(f) && !/\.js$/.test(f)) f = path.join(NY, p); if (!fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': TYP[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(fs.readFileSync(f)); });
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); const URL0 = `http://127.0.0.1:${srv.address().port}/?lang=sv`;
const DAG = 864e5, nu = Date.now(), dag = (n) => { const d = new Date(nu - n * DAG); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const xpFor = (n) => { let s = 0; for (let i = 1; i < n; i++) s += 25 * i + 10 * i * i; return s; };
const kort = Object.fromEntries([...Array(60).keys()].map((i) => [i, 2])), album = [...Array(60).keys()], lek = [0, 3, 6, 9, 12, 1, 4, 5];
const bas = { v: 1, kort, album, lek, guide: { steg: 6, klar: true }, sett: { notisFragad: true, ab: true }, sessioner: 9, dagar: [dag(3), dag(2), dag(1)], borta: nu - 3 * 36e5 };
const alla = { skylt: 1, hylla2: 1, bitrade: 1, vitrin3: 1, dekor: 1, bord2: 1, lampor: 1, hylla3: 1, vitrin4: 1, hall: 1 };
const FALL = {
  nystartad: null,
  tidig: { ...bas, mynt: 380, xp: 60, lager: [7, 0, 0, 0, 0, 0, 0, 0], hyllor: [0, -1, -1, -1], bygg: {}, sessioner: 2, duell: { vinster: 1, forluster: 0 } },
  mitt_i: { ...bas, mynt: 6200, xp: xpFor(7) + 100, lager: [5, 12, 9, 14, 0, 0, 0, 0], hyllor: [1, 2, -1, -1], bygg: { skylt: 1, hylla2: 1, bitrade: 1, vitrin3: 1, dekor: 1, bord2: 1 }, inred: { matta: 1, vaxt: 1 }, vitrin: [{ id: 1, t: 1 }, { id: 8, t: 1 }, null, null, null], gradering: { id: 8, klar: nu + 4e6 } },
  rik: { ...bas, mynt: 2000000, xp: xpFor(16) + 50, lager: [20, 20, 20, 20, 20, 20, 20, 20], hyllor: [7, 6, 5, -1], bygg: alla, inred: { matta: 1, vaxt: 1, soffa: 1, lampa: 1, akvarium: 1, staty: 1 }, betyg: { 8: 10 } },
  kopare: { ...bas, mynt: 71000, xp: xpFor(5) + 10, lager: [30, 30, 30, 0, 0, 0, 0, 0], hyllor: [0, 1, -1, 2], bygg: { hylla2: 1, hall: 1 }, omslag: 'glans', kop: { own: { startlada: 1, glanshylla: 1, butiksagare: 1, samlarparm: 1 }, tx: ['a', 'b'] } },
  bruten_svit: { ...bas, mynt: 900, xp: xpFor(4), svit: { n: 12, sista: dag(5), bast: 20, forlat: '' }, gava: { i: 4, sista: dag(5) }, dagar: [dag(7), dag(6), dag(5)], borta: nu - 5 * DAG },
  utgangen_lada: { ...bas, mynt: 3000, xp: xpFor(6), erbj: { lada: nu - 5 * DAG, ladaSedd: true, pase: true }, duell: { vinster: 9, forluster: 2 }, bygg: { skylt: 1, hylla2: 1 } },
};
const br = await chromium.launch(); let ok = true;
const las = () => import('/js/lager.js').then((m) => { const S = JSON.parse(JSON.stringify(window.__S)); return { S, niva: m.niva(), ink: m.inkomstFaktor(), kund: m.kundFaktor(), hyllor: [0, 1, 2, 3].map((i) => !!m.harHylla(i)), serier: m.oppnaSerier().length, svit: m.svitNu(), bonus: m.byggt('hall') ? 2 : 1, lador: m.oppnaSerier().map((e) => m.ladaPris(e)) }; });
for (const [namn, spar] of Object.entries(FALL)) {
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 } }), pg = await ctx.newPage(), fel = [];
  pg.on('pageerror', (e) => fel.push(e.message));
  await pg.route((u) => u.hostname !== '127.0.0.1', (r) => r.abort());
  const oppna = async () => { await pg.goto(URL0); await pg.waitForFunction(() => window.__S && window.__G, null, { timeout: 30000 }); await pg.waitForTimeout(1200); };
  rot = GAMMAL;
  if (spar) { await pg.goto(URL0 + '&x=1'); await pg.waitForFunction(() => window.__S); await pg.evaluate((s) => { Storage.prototype.setItem2 = Storage.prototype.setItem; localStorage.setItem('tcgcardshop.spar', JSON.stringify(s)); Storage.prototype.setItem = () => {}; }, spar); }
  await oppna(); const f = await pg.evaluate(las);
  await pg.goto('about:blank');                       // pagehide: den gamla koden skriver filen själv
  rot = NY; await oppna(); const e = await pg.evaluate(las);
  await pg.screenshot({ path: `shots/spar-${namn}.png` });
  const b = [], minst = (n, x, y) => { if (!(y >= x)) b.push(`${n} ${x} → ${y}`); };
  minst('mynt', f.S.mynt, e.S.mynt); minst('xp', f.S.xp, e.S.xp); minst('rykte', f.niva, e.niva); minst('inkomst', f.ink, e.ink); minst('kunder', f.kund, e.kund); minst('serier', f.serier, e.serier); minst('svit', f.svit, e.svit); minst('sessioner', f.S.sessioner, e.S.sessioner);
  for (const k of ['kort', 'bygg', 'inred', 'betyg']) for (const i in f.S[k]) minst(`${k}.${i}`, +f.S[k][i], +(e.S[k][i] ?? -1));
  for (const i in f.S.kop.own) if (!e.S.kop.own[i]) b.push('köpet ' + i + ' saknas');
  f.hyllor.forEach((h, i) => h && !e.hyllor[i] && b.push('hylla ' + i + ' låst')); f.S.album.forEach((c) => e.S.album.includes(c) || b.push('album ' + c));
  f.lador.forEach((p, i) => e.lador[i] > p && b.push(`låda ${i} dyrare`));
  for (const k of ['lek', 'vitrin', 'gradering', 'omslag', 'pris']) if (JSON.stringify(f.S[k]) !== JSON.stringify(e.S[k])) b.push(k + ' ändrad');
  if (namn === 'bruten_svit' && e.svit < 12) b.push('sviten kom inte tillbaka');
  if (fel.length) b.push(...fel);
  if (b.length) ok = false;
  console.log(b.length ? '✗' : '✓', namn, `mynt ${f.S.mynt}→${e.S.mynt}, rykte ${f.niva}→${e.niva}, svit ${f.svit}→${e.svit}`, b.join(' | '));
  await ctx.close();
}
console.log(ok ? 'GODKÄNT' : 'UNDERKÄNT'); await br.close(); srv.close(); process.exit(ok ? 0 : 1);
