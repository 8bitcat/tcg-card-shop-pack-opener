// Ark med butikens figurer (alla riktningar och gångbilder): node tools/figurark.mjs → shots/figurark.png
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const PORT = 9100 + Math.floor(Math.random() * 400);
const srv = await startServer(PORT);
const br = await chromium.launch();
const pg = await br.newPage({ viewport: { width: 900, height: 700 } });
await pg.goto(`http://127.0.0.1:${PORT}/tools/kortark.html`);
await pg.waitForFunction(() => window.ARK, null, { timeout: 10000 });
await pg.evaluate(async () => {
  const { utseende, figur, AGARE } = await import('/js/figurer.js');
  const c = document.createElement('canvas'); c.width = 300; c.height = 230; const g = c.getContext('2d');
  g.fillStyle = '#c98e52'; g.fillRect(0, 0, 300, 230);
  const looks = [AGARE, ...[1, 2, 3, 4, 5].map((i) => utseende(i * 7, 'kund')), utseende(10, 'samlare'), utseende(17, 'samlare')];
  looks.forEach((L, r) => { for (let d = 0; d < 3; d++) for (let b = 0; b < 3; b++) g.drawImage(figur(L, d, b), 4 + (d * 3 + b) * 30, 2 + r * 28); });
  document.body.innerHTML = ''; c.style.cssText = 'width:900px;height:690px;image-rendering:pixelated'; document.body.appendChild(c);
});
await pg.screenshot({ path: 'shots/figurark.png' });
await br.close(); srv.close();
