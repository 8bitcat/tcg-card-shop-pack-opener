// Kortarket: alla 75 kort, baksidor, silhuetter, paket, lådor, ikoner och varelser i 3× skala → shots/kortark.png
//   node tools/kortark.mjs [skala]
import { startServer } from './serve.mjs';
import { chromium } from 'playwright';
const PORT = 8000 + Math.floor(Math.random() * 900), S = +(process.argv[2] || 3);
const srv = await startServer(PORT);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 800, height: 600 } });
p.on('console', (m) => { if (m.type() === 'error') console.log('konsol:', m.text()); });
p.on('pageerror', (e) => console.log('sidfel:', e.message));
await p.goto(`http://127.0.0.1:${PORT}/tools/kortark.html?s=${S}`);
await p.waitForFunction(() => window.klar, null, { timeout: 15000 });
await p.locator('#c').screenshot({ path: 'shots/kortark.png' });
await b.close(); srv.close();
console.log('shots/kortark.png');
