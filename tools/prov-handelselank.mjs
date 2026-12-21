// Prov (s2, App Store-händelsen): ?open=handelse öppnar månadens glansserie för den som klarat guiden,
// men inte för en ny spelare (guiden går först).
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const PORT = 9700 + Math.floor(Math.random() * 200), srv = await startServer(PORT);
const br = await chromium.launch();
const fel = [];
async function kor(klar) {
  const pg = await br.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  pg.on('pageerror', (e) => fel.push(e.message));
  await pg.route('**/*.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  if (klar) await pg.addInitScript(() => {
    localStorage.setItem('tcgcardshop.spar', JSON.stringify({ v: 1, mynt: 2000, xp: 300, lager: [12, 0, 0, 0, 0], hyllor: [0, -1, -1, -1], bygg: {}, kort: { 0: 1 }, album: [0], lek: [0, 3, 6, 9, 12, 1, 4, 5], guide: { steg: 6, klar: true }, sessioner: 5, erbj: { ladaSedd: true, pase: true, hylla: true, parm: true, agare: true }, sett: { notisFragad: true } })); });
  await pg.goto(`http://127.0.0.1:${PORT}/?lang=sv&open=handelse`);
  await pg.waitForFunction(() => window.__S);
  // stäng startens egna rutor tills händelsen visas (eller 6 s gått)
  let namn = null;
  for (let i = 0; i < 12; i++) {
    await pg.waitForTimeout(500);
    namn = await pg.evaluate(() => window.__R.namn);
    if (namn === 'handelse') break;
    if (namn && klar) await pg.evaluate(() => window.__stang());
  }
  await pg.waitForTimeout(700);
  await pg.screenshot({ path: `shots/handelselank-${klar ? 'klar' : 'ny'}.png` });
  await pg.close();
  return namn;
}
const a = await kor(true), b = await kor(false);
console.log('klar spelare:', a, '· ny spelare:', b);
const ok = a === 'handelse' && b !== 'handelse' && !fel.length;
console.log(ok ? 'GODKÄNT' : 'UNDERKÄNT', fel);
await br.close(); srv.close(); process.exit(ok ? 0 : 1);
