// Prov (rapporten a2): mynten flyger från disken till räknaren, som räknar upp och studsar. Bildremsa med falsk klocka.
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
import { execFileSync } from 'node:child_process';
const PORT = 9400 + Math.floor(Math.random() * 300), srv = await startServer(PORT);
const br = await chromium.launch({ args: ['--use-angle=d3d11'] }); const pg = await br.newPage({ viewport: { width: 390, height: 844 } });
const fel = []; pg.on('pageerror', (e) => fel.push(e.message));
await pg.route('**/*.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await pg.addInitScript(() => { if (sessionStorage.getItem('x')) return; sessionStorage.setItem('x', 1);
  localStorage.setItem('tcgcardshop.spar', JSON.stringify({ v: 1, mynt: 500, xp: 300, lager: [0, 0, 0, 0, 0], hyllor: [0, -1, -1, -1], bygg: {}, kort: { 0: 1 }, album: [0], lek: [0, 3, 6, 9, 12, 1, 4, 5], guide: { steg: 6, klar: true }, sessioner: 5, erbj: { ladaSedd: true, pase: true, hylla: true, parm: true, agare: true }, sett: { notisFragad: true } })); });
await pg.clock.install();
await pg.goto(`http://127.0.0.1:${PORT}/?lang=sv`);
await pg.clock.runFor(1500);
await pg.waitForFunction(() => window.__S);
await pg.evaluate(async () => { while (window.__R.namn) window.__stang(); const m = await import('/js/butik.js'); const L = (await import('/js/scen.js')).L; m.B.paus = true; window.__S.mynt += 240; m.flyttext(L.disk.x + 20, L.disk.y - 4, '+240', '#f6d050'); });
const ram = [], siffror = [];
for (let i = 0; i < 30; i++) { await pg.clock.runFor(33.334); siffror.push(await pg.evaluate(() => window.__G?.visMynt)); if (i === 18) await pg.screenshot({ path: 'shots/mynt-hud.png', clip: { x: 0, y: 50, width: 200, height: 50 } }); if (i % 3 === 0) { const f = `shots/mynt-${String(i).padStart(2, '0')}.png`; await pg.screenshot({ path: f, clip: { x: 0, y: 30, width: 390, height: 520 } }); ram.push(f); } }
const slut = await pg.evaluate(() => window.__S.mynt);
execFileSync('python', ['-c', `import sys\nfrom PIL import Image\nfs=sys.argv[1:]\nim=[Image.open(f).resize((195,260)) for f in fs]\nout=Image.new('RGB',(195*len(im),260))\nfor i,m in enumerate(im): out.paste(m,(195*i,0))\nout.save('shots/mynt-remsa.png')`, ...ram]);
console.log('räknaren', siffror.join(' ')); console.log('saldo', slut, !fel.length ? 'GODKÄNT' : 'UNDERKÄNT', fel);
await br.close(); srv.close();
