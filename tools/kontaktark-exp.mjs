// Kontaktark (rapporten s8): alla 75 kort i expansionen Stjärnfallet, 15 per rad (en rad per element), tre gånger förstorade.
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const PORT = 9700 + Math.floor(Math.random() * 200), srv = await startServer(PORT);
const br = await chromium.launch(); const pg = await br.newPage({ viewport: { width: 1600, height: 1100 } });
const fel = []; pg.on('pageerror', (e) => fel.push(e.message));
await pg.route('**/*.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await pg.goto(`http://127.0.0.1:${PORT}/?lang=sv`);
await pg.waitForFunction(() => window.__S);
const url = await pg.evaluate(async () => {
  const GR = await import('./js/grafik.js'), K = await import('./js/kort.js');
  const c = document.createElement('canvas'); c.width = 15 * 52 + 4; c.height = 5 * 68 + 4 + 72; const g = c.getContext('2d');
  g.fillStyle = '#2c1d2e'; g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 75; i++) g.drawImage(GR.kortBild(K.EXP_START + i), 4 + (i % 15) * 52, 4 + Math.floor(i / 15) * 68);
  for (let e = 0; e <= 5; e++) g.drawImage(GR.paket(e), 4 + e * 40, 5 * 68 + 8);
  g.drawImage(GR.lada(5), 260, 5 * 68 + 8);
  const u = document.createElement('canvas'); u.width = c.width * 2; u.height = c.height * 2; const ug = u.getContext('2d'); ug.imageSmoothingEnabled = false; ug.drawImage(c, 0, 0, u.width, u.height);
  return u.toDataURL();
});
const fs = await import('node:fs');
fs.writeFileSync('shots/exp-kontaktark.png', Buffer.from(url.split(',')[1], 'base64'));
console.log(fel.length ? fel : 'inga fel');
await br.close(); srv.close();
