// Provar iPhonens fall: Capacitors filserver svarar ljudfiler med status 0 (ok = false). Ljuden ska ändå laddas.
//   node tools/status0prov.mjs
import * as pw from 'playwright';
import { startServer } from './serve.mjs';
const PORT = 9600 + Math.floor(Math.random() * 200);
const srv = await startServer(PORT);
const br = await pw.chromium.launch({ channel: 'chrome' });
const pg = await br.newPage();
await pg.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await pg.addInitScript(() => {
  const f0 = window.fetch.bind(window);
  window.fetch = async (u, o) => {
    const r = await f0(u, o);
    if (!/\.m4a/.test(String(u))) return r;
    const buf = await r.arrayBuffer();
    return { ok: false, status: 0, arrayBuffer: async () => buf };
  };
});
await pg.goto(`http://127.0.0.1:${PORT}/index.html`);
await pg.waitForTimeout(1000);
const res = await pg.evaluate(async () => {
  const s = await import('./js/sound.js');
  s.preload();
  await new Promise((r) => setTimeout(r, 4000));
  return { laddade: s._sound.laddade(), saknas: s._sound.saknas(), av: s._sound.SFX.length };
});
const ok = res.saknas === 0 && res.laddade === res.av;
console.log(`${ok ? "✓" : "✗"} status 0: ${res.laddade}/${res.av} ljud laddade, ${res.saknas} kastade`);
process.exit(ok ? 0 : 1);
await br.close(); srv.close();
