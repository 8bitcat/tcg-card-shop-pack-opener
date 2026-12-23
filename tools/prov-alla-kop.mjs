// Prov (balansrundan): trycker på varje köp i rutan Köp (?testkop=1) och kontrollerar att innehållet kommer.  node tools/prov-alla-kop.mjs
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const PORT = 9400 + Math.floor(Math.random() * 300), srv = await startServer(PORT), br = await chromium.launch(); let ok = true;
const VANTAT = { startlada: 10000, myntficka: 2500, myntpase: 8000, glanshylla: 0, samlarparm: 40000, butiksagare: 60000, myntkista: 100000, rygg: 0, vintertema: 0, pass: 0 };
for (const [k, mynt] of Object.entries(VANTAT)) {
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 } }), pg = await ctx.newPage(), fel = []; pg.on('pageerror', (e) => fel.push(e.message));
  await pg.route((u) => u.hostname !== '127.0.0.1', (r) => r.abort());
  await pg.addInitScript(() => { if (sessionStorage.x) return; sessionStorage.x = 1; localStorage.setItem('tcgcardshop.spar', JSON.stringify({ v: 1, mynt: 100, xp: 200, lager: [0, 0], hyllor: [-1, -1, -1, -1], bygg: {}, kort: { 0: 1 }, album: [0], guide: { steg: 6, klar: true }, sessioner: 5, sett: { notisFragad: true } })); });
  await pg.goto(`http://127.0.0.1:${PORT}/?lang=sv&testkop=1`); await pg.waitForFunction(() => window.__S && window.__zon); await pg.waitForTimeout(500);
  const las = () => pg.evaluate(() => import('/js/lager.js').then((m) => ({ mynt: window.__S.mynt, own: Object.keys(window.__S.kop.own), kund: m.kundFaktor(), ink: m.inkomstFaktor(), hall: !!m.byggt('hall'), vitrin: m.vitrinPlatser(), pass: !!m.passNu().betalt })));
  await pg.evaluate((n) => { while (window.__R.namn) window.__stang(); window.__visa(n, {}); }, k === 'pass' ? 'pass' : 'butik');   // passet köps i sin egen ruta
  await pg.waitForTimeout(300);
  const f = await las(); let z = null;
  for (let sy = 0; sy < 900 && !z; sy += 60) { await pg.evaluate((s) => { window.__R.data.sy = s; }, sy); await pg.waitForTimeout(120); z = await pg.evaluate((id) => { const z = window.__zon(id), v = window.__V; if (!z || z.y < 40 || z.y + z.h > v.H - v.bot - 20) return null; const r = document.getElementById('spel').getBoundingClientRect(); return [(z.x + z.w / 2) * r.width / v.W, (z.y + z.h / 2) * r.height / v.H]; }, k === 'pass' ? 'pass_kop' : 'kop_' + k); }
  if (z) { await pg.mouse.click(...z); await pg.waitForTimeout(1500); }
  const e = await las(), b = [];
  if (!z) b.push('knappen hittas inte');
  if (e.mynt - f.mynt !== mynt) b.push(`mynt +${e.mynt - f.mynt}, väntat +${mynt}`);
  if (['startlada', 'glanshylla', 'samlarparm', 'butiksagare', 'rygg', 'vintertema'].includes(k) && !e.own.includes(k)) b.push('ägs inte');
  if (k === 'startlada' && e.vitrin !== f.vitrin + 1) b.push('vitrinplats saknas');
  if (['glanshylla', 'butiksagare'].includes(k) && !(e.kund > f.kund)) b.push('fler kunder saknas');
  if (k === 'butiksagare' && !(e.ink === 2 * f.ink && e.hall)) b.push('dubbla intäkter eller hallen saknas');
  if (k === 'pass' && !e.pass) b.push('passet inte betalt');
  b.push(...fel); if (b.length) ok = false; console.log(b.length ? '✗' : '✓', k, `mynt +${e.mynt - f.mynt}`, b.join(' | ')); await ctx.close();
}
console.log(ok ? 'GODKÄNT' : 'UNDERKÄNT'); await br.close(); srv.close(); process.exit(ok ? 0 : 1);
