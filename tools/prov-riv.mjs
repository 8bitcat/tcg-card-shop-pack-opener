// Prov (rapporten a1): bildremsa av rivningen, med tryck och med drag. Falsk klocka, en bild per 1/30 s.
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
import { execFileSync } from 'node:child_process';
const PORT = 9400 + Math.floor(Math.random() * 300), srv = await startServer(PORT);
const br = await chromium.launch({ args: ['--use-angle=d3d11'] }); const pg = await br.newPage({ viewport: { width: 390, height: 844 } });
const fel = []; pg.on('pageerror', (e) => fel.push(e.message));
await pg.route('**/*.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await pg.addInitScript(() => { if (sessionStorage.getItem('x')) return; sessionStorage.setItem('x', 1);
  localStorage.setItem('tcgcardshop.spar', JSON.stringify({ v: 1, mynt: 500, xp: 300, lager: [30, 0, 0, 0, 0], hyllor: [0, -1, -1, -1], bygg: {}, kort: { 0: 1 }, album: [0], lek: [0, 3, 6, 9, 12, 1, 4, 5], guide: { steg: 6, klar: true }, sessioner: 5, erbj: { ladaSedd: true, pase: true, hylla: true, parm: true, agare: true }, sett: { notisFragad: true } })); });
await pg.clock.install();
await pg.goto(`http://127.0.0.1:${PORT}/?lang=sv`);
await pg.clock.runFor(1500);
await pg.waitForFunction(() => window.__S);
await pg.evaluate(() => { while (window.__R.namn) window.__stang(); window.__oppna(0); });
await pg.clock.runFor(300);
const S = await pg.evaluate(() => window.__S0 || 2);
const z = await pg.evaluate(() => { const z = window.__zon('paket'); return z && { x: z.x + z.w / 2, y: z.y + 20 }; });
const sk = 844 / await pg.evaluate(() => window.__V.H);
const ram = [];
// drag över toppen
await pg.mouse.move(z.x * sk - 50, z.y * sk); await pg.mouse.down();
for (let i = 0; i <= 10; i++) { await pg.mouse.move(z.x * sk - 50 + i * 14, z.y * sk); await pg.clock.runFor(33.334); }
await pg.mouse.up();
for (let i = 0; i < 36; i++) { await pg.clock.runFor(33.334); if (i % 3 === 0) { const f = `shots/riv-${String(i).padStart(2, '0')}.png`; await pg.screenshot({ path: f, clip: { x: 60, y: 160, width: 270, height: 420 } }); ram.push(f); } }
const fas = await pg.evaluate(async () => (await import('/js/oppna.js')).O.fas);
execFileSync('python', ['-c', `import sys\nfrom PIL import Image\nfs=sys.argv[1:]\nim=[Image.open(f) for f in fs]\nw=sum(i.width for i in im)\nout=Image.new('RGB',(w,im[0].height))\nx=0\nfor i in im:\n  out.paste(i,(x,0)); x+=i.width\nout.save('shots/riv-remsa.png')`, ...ram]);
console.log('fas efter:', fas, fas === 'vand' && !fel.length ? 'GODKÄNT' : 'UNDERKÄNT', fel);
await br.close(); srv.close();
