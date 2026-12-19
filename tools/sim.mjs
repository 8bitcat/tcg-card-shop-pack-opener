// Balanssimulering: node tools/sim.mjs [startlager] [sekunder] [kok-nivå 0–5]
// En enkel bot spelar dykningen i snabbspolning (går i cirkel bort från krypen, väljer första kortet) och skriver ut
// nivå, hälsa, kryp och glimmer var 15:e sekund, när vakten kommer och om Pim klarar sig.
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const [lager = 1, sek = 400, kok = 0, forsta = 1] = process.argv.slice(2).map(Number);
const PORT = 9100 + Math.floor(Math.random() * 400);
const srv = await startServer(PORT);
const br = await chromium.launch();
const pg = await br.newPage({ viewport: { width: 393, height: 852 } });
pg.on('pageerror', (e) => console.log('FEL', e.message));
await pg.goto(`http://127.0.0.1:${PORT}/?lang=en`);
await pg.waitForFunction(() => !!window.__G);
const ut = await pg.evaluate(async ([lager, sek, kok, forsta]) => {
  const dyk = await import('./js/dyk.js');
  const S = window.__S; S.guide.klar = true;
  for (const k of Object.keys(S.kok)) S.kok[k] = kok;
  if (!forsta) S.dyk = 5;
  window.__G.var = 'sim';
  dyk.startaDyk({ lager, forsta: !!forsta && lager === 1 });
  const D = dyk.D, rad = [];
  let t = 0, vinkel = 0, nastaRapport = 0, lager0 = lager;
  while (t < sek) {
    const dt = 1 / 30; t += dt;
    if (D.laget === 'val') dyk.valj(0);
    if (D.laget === 'besegrad') { rad.push(`${t.toFixed(0)}s vakt ${D.lager} besegrad, nivå ${D.niva}, hp ${Math.round(D.pim.hp)}/${D.pim.max}`); if (D.lager >= lager0 + 2) { dyk.slut(true); break; } dyk.djupare(); }
    if (D.laget === 'slut') break;
    // bot: rör sig i en stor cirkel, väjer för närmaste kryp
    vinkel += dt * 0.5;
    let mx = Math.cos(vinkel), my = Math.sin(vinkel);
    let nf = null, nd = 1e9;
    for (const f of D.fiender) { const d = Math.hypot(f.x - D.pim.x, f.y - D.pim.y); if (d < nd) { nd = d; nf = f; } }
    if (nf && nd < 30) { mx = (D.pim.x - nf.x) / nd; my = (D.pim.y - nf.y) / nd; }
    const v = D.vakt; if (v && !v.under) { const d = Math.hypot(v.x - D.pim.x, v.y - D.pim.y); if (d < v.r + 34) { mx = (D.pim.x - v.x) / d; my = (D.pim.y - v.y) / d; } }
    dyk.styr(mx, my);
    dyk.uppdatera(dt);
    if (t >= nastaRapport) { nastaRapport += 15; rad.push(`${t.toFixed(0)}s lager ${D.lager} nivå ${D.niva} hp ${Math.round(D.pim.hp)}/${D.pim.max} kryp ${D.kryp} fiender ${D.fiender.length} fynd ${Math.round(D.fynd)} vakt ${D.vakt ? Math.round(D.vakt.hp) + '/' + Math.round(D.vakt.max) : '-'}`); }
  }
  rad.push('SLUT: ' + JSON.stringify(D.resultat || { laget: D.laget, t }));
  rad.push('vapen ' + JSON.stringify(Object.fromEntries(Object.entries(D.vapen).map(([k, v]) => [k, v.n]))) + ' egen ' + JSON.stringify(D.egen));
  return rad.join('\n');
}, [lager, sek, kok, forsta]);
console.log(ut);
await br.close(); srv.close();
