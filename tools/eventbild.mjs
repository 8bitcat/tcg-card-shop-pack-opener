// Bilder till App Store-händelsen Frostglans (app/tools/asc-event.mjs): app/store/event/frost/kort.jpg (1920×1080)
// och sida.jpg (1080×1920), ritade med spelets egen kortgrafik (tools/eventbild.html). Samma bild för alla språk.
//   node tools/eventbild.mjs
import fs from 'fs';
import { startServer } from './serve.mjs';
import { chromium } from 'playwright';
const PORT = 8000 + Math.floor(Math.random() * 900), srv = await startServer(PORT);
const UT = 'app/store/event/frost';
fs.mkdirSync(UT, { recursive: true });
const b = await chromium.launch();
for (const typ of ['kort', 'sida']) {
  const [w, h] = typ === 'kort' ? [1920, 1080] : [1080, 1920];
  const p = await b.newPage({ viewport: { width: w, height: h } });
  p.on('pageerror', (e) => console.log('sidfel:', e.message));
  await p.goto(`http://127.0.0.1:${PORT}/tools/eventbild.html?typ=${typ}&lang=en`);
  await p.waitForFunction(() => window.klar, null, { timeout: 15000 });
  console.log(typ, JSON.stringify(await p.evaluate(() => window.klar)));
  await p.locator('#c').screenshot({ path: `${UT}/${typ}.jpg`, type: 'jpeg', quality: 92 });
  await p.close();
}
await b.close(); srv.close();
console.log('klart:', UT);
