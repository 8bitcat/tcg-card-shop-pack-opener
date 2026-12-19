// Skärmbild av köpskärmen med Startlådans nedräkning: node tools/rapport/kopskarm.mjs [sv]
import { chromium } from 'playwright';
import { startServer } from '../serve.mjs';
const lang = process.argv[2] || 'sv', PORT = 9500 + Math.floor(Math.random() * 300), srv = await startServer(PORT);
const br = await chromium.launch(); const pg = await br.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const fel = []; pg.on('pageerror', (e) => fel.push(e.message));
await pg.route('**/*.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await pg.addInitScript((nu) => { if (sessionStorage.getItem('x')) return; sessionStorage.setItem('x', 1);
  localStorage.setItem('tcgcardshop.spar', JSON.stringify({ v: 1, mynt: 900, xp: 300, lager: [6, 0, 0, 0, 0], hyllor: [0, -1, -1, -1], kort: { 0: 1 }, album: [0], lek: [0, 3, 6, 9, 12, 1, 4, 5], guide: { steg: 6, klar: true }, sessioner: 5, borta: nu, duell: { vinster: 0, forluster: 1 }, erbj: { lada: nu - 23 * 3600e3, ladaSedd: true, pase: true, hylla: true, parm: true, agare: true }, sett: { notisFragad: true } })); }, Date.now());
await pg.goto(`http://127.0.0.1:${PORT}/?lang=${lang}&notch=1`);
await pg.waitForFunction(() => window.__S); await pg.waitForTimeout(800);
await pg.evaluate(() => { while (window.__R.namn) window.__stang(); });
await pg.screenshot({ path: 'shots/kop-butik.png' });
await pg.evaluate(() => window.__visa('butik', {})); await pg.waitForTimeout(400);
await pg.screenshot({ path: 'shots/kop-ruta.png' });
console.log(fel.length ? fel : 'inga fel');
await br.close(); srv.close();
