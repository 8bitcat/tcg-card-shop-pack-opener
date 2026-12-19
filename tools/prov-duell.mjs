// Prov (rapporten a3/a4): bildremsa av vändningen efter Klar och av slutet. Falsk klocka.
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
import { execFileSync } from 'node:child_process';
const PORT = 9400 + Math.floor(Math.random() * 300), srv = await startServer(PORT);
const br = await chromium.launch({ args: ['--use-angle=d3d11'] }); const pg = await br.newPage({ viewport: { width: 390, height: 844 } });
const fel = []; pg.on('pageerror', (e) => fel.push(e.message));
await pg.route('**/*.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await pg.addInitScript(() => { if (sessionStorage.getItem('x')) return; sessionStorage.setItem('x', 1);
  localStorage.setItem('tcgcardshop.spar', JSON.stringify({ v: 1, mynt: 500, xp: 300, lager: [5, 0, 0, 0, 0], hyllor: [0, -1, -1, -1], bygg: {}, kort: { 0: 1, 1: 1, 3: 1, 4: 1, 5: 1, 6: 1, 9: 1, 12: 1 }, album: [0], lek: [0, 3, 6, 9, 12, 1, 4, 5], guide: { steg: 6, klar: true }, duell: { vinster: 3, forluster: 1 }, sessioner: 5, erbj: { ladaSedd: true, pase: true, hylla: true, parm: true, agare: true }, sett: { notisFragad: true, regler: true, coach: true } })); });
await pg.clock.install();
await pg.goto(`http://127.0.0.1:${PORT}/?lang=sv`);
await pg.clock.runFor(1500);
await pg.waitForFunction(() => window.__S);
await pg.evaluate(() => { while (window.__R.namn) window.__stang(); window.__duell('stamkund'); while (window.__R.namn) window.__stang(); });
await pg.clock.runFor(300);
const ram = [];
const sk = 844 / await pg.evaluate(() => window.__V.H);
const tryck = async (id) => { const z = await pg.evaluate((id) => { const z = window.__zon(id); return z && { x: z.x + z.w / 2, y: z.y + z.h / 2 }; }, id); if (z) { await pg.mouse.click(z.x * sk, z.y * sk); await pg.clock.runFor(50); } return !!z; };
const spela = async () => { const D = await import('node:process'); await pg.evaluate(async () => { const m = await import('/js/duell.js'); const D = window.__DV.D; for (let k = 0; k < 3; k++) { const id = D.jag.hand.find((id) => [0, 1, 2].some((b) => m.kanLagga(D, id, b))); if (id == null) break; const b = [0, 1, 2].find((b) => m.kanLagga(D, id, b)); m.lagg(D, id, b); } }); };
const film = async (namn, n, steg) => { for (let i = 0; i < n; i++) { await pg.clock.runFor(33.334); if (i % steg === 0) { const f = `shots/${namn}-${String(i).padStart(2, '0')}.png`; await pg.screenshot({ path: f, clip: { x: 0, y: 100, width: 390, height: 560 } }); ram.push(f); } } };
for (let r = 0; r < 2; r++) { await spela(); await tryck('duell_klar'); await pg.clock.runFor(1500); }
await spela(); await tryck('duell_klar');
await film('duell', 96, 6);
execFileSync('python', ['-c', `import sys\nfrom PIL import Image\nfs=sys.argv[1:]\nim=[Image.open(f).resize((195,280)) for f in fs]\nout=Image.new('RGB',(195*len(im),280))\nfor i,m in enumerate(im): out.paste(m,(195*i,0))\nout.save('shots/duell-remsa.png')`, ...ram]);
const ruta = await pg.evaluate(() => window.__R.namn);
console.log('ruta', ruta, !fel.length ? 'GODKÄNT' : 'UNDERKÄNT', fel);
await br.close(); srv.close();
