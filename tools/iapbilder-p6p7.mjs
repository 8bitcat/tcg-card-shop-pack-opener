// Granskningsbilder 1242×2208 för köpen i p6/p7: Stjärnryggar (paketöppningen), Vinterbutiken (scenen), Säsongspasset (passrutan).
import { chromium } from 'playwright';
import path from 'node:path';
import { startServer } from './serve.mjs';
const PORT = 9400 + Math.floor(Math.random() * 300), srv = await startServer(PORT);
const mapp = path.join('app', 'store', 'iap');
const br = await chromium.launch(); const pg = await br.newPage({ viewport: { width: 414, height: 736 }, deviceScaleFactor: 3 });
await pg.route('**/*.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await pg.addInitScript(() => { if (sessionStorage.getItem('x')) return; sessionStorage.setItem('x', 1);
  localStorage.setItem('tcgcardshop.spar', JSON.stringify({ v: 1, mynt: 4200, xp: 900, lager: [4, 2, 0, 0, 0, 0], hyllor: [0, 1, -1, -1], bygg: { hylla2: 1 }, kort: { 0: 1, 8: 2, 3: 1 }, album: [0, 8, 3], lek: [0, 3, 6, 9, 12, 1, 4, 5], guide: { steg: 6, klar: true }, sessioner: 5, kop: { own: { rygg: 1, vintertema: 1 }, tx: [] }, erbj: { ladaSedd: true, parm: true, fickaDag: '2099-01-01' }, sett: { notisFragad: true, hetDag: new Date().toLocaleDateString('sv-SE') } })); });
await pg.goto(`http://127.0.0.1:${PORT}/?lang=en`);
await pg.waitForFunction(() => window.__S); await pg.waitForTimeout(900);
const stangAlla = () => pg.evaluate(() => { while (window.__R.namn) window.__stang(); });
const ta = async (n) => { await pg.waitForTimeout(700); await pg.screenshot({ path: path.join(mapp, n + '.jpg'), type: 'jpeg', quality: 92 }); console.log(n); };
await stangAlla(); await pg.waitForTimeout(1500); await ta('vintertema');
await pg.evaluate(() => { window.__S.pass = { man: new Date().toISOString().slice(0, 7), p: 46, betalt: false, g: [0, 1, 2], b: [] }; window.__visa('pass'); }); await ta('pass');
await stangAlla(); await pg.evaluate(() => window.__oppna(0)); await pg.waitForTimeout(800);
await pg.mouse.click(207, 300); await pg.waitForTimeout(900); await ta('rygg');
await br.close(); srv.close();
