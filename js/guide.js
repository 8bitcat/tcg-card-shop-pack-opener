// TCG Card Shop – guiden (grundregel 1c): spelaren gör för att komma framåt. Pekar ett steg på en knapp går guiden
// vidare först när spelaren trycker på just den; resten av skärmen är nedtonad och knappen lyser. Guiden kan hoppas
// över och startas om från inställningarna (Så spelar man). Sex steg (rapporten m2): gratispaketet, öppna det,
// beställ en låda, hyllans pris, vitrinen och duellerna. Ett steg kan ha flera tryck (delar); en del med egen
// text beskriver just den knapp som lyser, och arg hämtar knappens egen text så att de aldrig skiljer sig åt.
// Samlarens bud efter första paketet förklarar sig själv i sin ruta och är inget eget steg.
import { g, V, PAL, rect, panel, stycke, knapp, nyaZonerMed, baraZon, wrap, LINE } from './skarm.js';
import { S, spara, ladaPris } from './lager.js';
import { T, tal } from './sprak.js';
import { PRISNIVA } from './data.js';

// delar: [{ var: 'butik' | 'oppna' | rutans namn, zon: id-prefix som ska tryckas, till: händelse i stället för trycket }]
const STEG = [
  { id: 'gratis', delar: [{ var: 'butik', zon: ['gratispaket'] }], text: ['Welcome to your own card shop in Wickport! A free pack of Glimmerbeasts is waiting on the counter. Tap it.', 'Välkommen till din egen kortbutik i Wickport! Ett gratispaket Glimmerbeasts väntar på disken. Tryck på det.'] },
  { id: 'oppna', topp: true, delar: [{ var: 'oppna', zon: ['paket', 'hog'], till: 'oppnat' }], text: ['Tap the pack to tear it open, then tap to flip the cards one by one. The last card is the special one!', 'Tryck på paketet för att riva upp det och tryck sedan för att vända korten ett i taget. Det sista kortet är det speciella!'] },
  { id: 'lager', delar: [
    { var: 'butik', zon: ['nav_lager'], text: ['Customers buy packs from your shelves. Tap {0} to buy a box.', 'Kunderna köper paket från dina hyllor. Tryck på {0} för att köpa en låda.'], arg: () => [T(['Order', 'Beställ'])] },
    { var: 'lager', zon: ['lada_0'], text: ['Tap the price {0} to buy a box of the Ember Series.', 'Tryck på priset {0} för att köpa en låda av Glödserien.'], arg: () => [tal(ladaPris(0))] },
  ] },
  { id: 'hylla', delar: [
    { var: 'butik', zon: ['hylla0'], text: ['Your packs are on the shelf. Tap it to choose their price.', 'Dina paket står på hyllan. Tryck på den för att välja pris.'] },
    { var: 'hylla', zon: ['pris_'], text: ['Choose a price per pack. {0} sells fastest, {1} earns more per pack.', 'Välj ett pris per paket. {0} säljer snabbast, {1} ger mer per paket.'], arg: () => [T(PRISNIVA[0].namn), T(PRISNIVA[2].namn)] },
  ] },
  { id: 'vitrin', delar: [{ var: 'butik', zon: ['vitrin'] }, { var: 'vitrin', zon: ['vl_'] }, { var: 'valjKort', zon: ['nat_'] }], text: ['Put your best card in the display case. Collectors come in and pay extra for it!', 'Ställ ditt bästa kort i vitrinen. Samlare kommer in och betalar extra för det!'] },
  { id: 'duell', delar: [{ var: 'butik', zon: ['nav_duell'] }], text: ['Regulars wait at the game table. Tap Duel to challenge one and win packs and coins!', 'Stamkunder väntar vid spelbordet. Tryck på Duell för att utmana en och vinna paket och mynt!'] },
];

let H = {};
export const guideHandlingar = (h) => { H = h; };
export const guideAktiv = () => !S.guide.klar && S.guide.steg < STEG.length;
const nu = () => STEG[S.guide.steg];
const del = () => nu().delar[Math.min(S.guide.del | 0, nu().delar.length - 1)];
export const guideSteg = () => (guideAktiv() ? nu().id : null);

function nasta() {
  const s = nu();
  if ((S.guide.del | 0) < s.delar.length - 1) { S.guide.del = (S.guide.del | 0) + 1; spara(); return; }
  S.guide.steg++; S.guide.del = 0;
  if (S.guide.steg >= STEG.length) { S.guide.klar = true; H.st8?.('guide_klar'); H.klar?.(); }
  else H.st8?.('guide_' + nu().id);
  spara();
}
export function hoppaOver() { S.guide.klar = true; spara(); H.st8?.('guide_hoppad'); H.hoppad?.(); }
export function startaOm(steg = 0) { S.guide = { steg, del: 0, klar: false }; spara(); }

// spelaren tryckte på en yta (main.js anropar för varje träff)
export function guideTryck(id) {
  if (!guideAktiv()) return;
  const d = del();
  if (d.zon && !d.till && d.zon.some((p) => id.startsWith(p))) nasta();
}
// händelser från spelet
export function guideHandelse(h) {
  if (!guideAktiv()) return;
  if (del().till === h) nasta();
}

// ritas sist i varje bildruta. ctx = { var: 'butik'|'oppna'|'duell', ruta: namn eller null }
export function ritaGuide(ctx, t) {
  if (!guideAktiv()) return;
  const st = nu();
  const plats = ctx.ruta || ctx.var;
  // har spelaren stängt en ruta mitt i steget: backa till delen som hör till platsen
  if (del().var !== plats) { const i = st.delar.findIndex((d) => d.var === plats); if (i >= 0 && i < (S.guide.del | 0)) S.guide.del = i; }
  const s = { ...del(), topp: st.topp, text: del().text || st.text };
  if (s.var !== plats) return;
  const lista = s.zon ? s.zon.flatMap((p) => nyaZonerMed(p)) : [];
  const z = lista.length ? lista.reduce((a, b) => { const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y); return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y }; }) : null;
  if (s.zon && !z) return;      // knappen syns inte just nu (t.ex. mellan två faser)
  const text = T(s.text, ...(s.arg?.() || []));

  // nedtonat runt den utpekade knappen
  const p = 3, x0 = Math.round(z.x - p), y0 = Math.round(z.y - p), x1 = Math.round(z.x + z.w + p), y1 = Math.round(z.y + z.h + p);
  g.globalAlpha = 0.6;
  rect(0, 0, V.W, y0, PAL.plo4); rect(0, y1, V.W, V.H - y1, PAL.plo4); rect(0, y0, x0, y1 - y0, PAL.plo4); rect(x1, y0, V.W - x1, y1 - y0, PAL.plo4);
  g.globalAlpha = 1;
  const lys = Math.floor(t * 4) % 2 ? PAL.gul0 : PAL.gul2;
  rect(x0 - 1, y0 - 1, x1 - x0 + 2, 1, lys); rect(x0 - 1, y1, x1 - x0 + 2, 1, lys); rect(x0 - 1, y0, 1, y1 - y0, lys); rect(x1, y0, 1, y1 - y0, lys);

  // textrutan: ovanför knappen om den sitter långt ner, annars nedanför
  const bw = Math.min(V.W - 16, 224), rader = wrap(text, bw - 20).length, bh = rader * LINE + 26;
  let by = s.topp ? V.top + 4 : z.y + z.h / 2 > V.H / 2 ? Math.round(z.y - bh - 12) : Math.round(z.y + z.h + 12);
  by = Math.max(V.top + 4, Math.min(V.H - V.bot - bh - 4, by));
  // täcker rutan knappen? Lägg den på andra sidan.
  if (!s.topp && by < y1 && by + bh > y0) by = y0 > V.H / 2 ? Math.max(V.top + 4, y0 - bh - 8) : Math.min(V.H - V.bot - bh - 4, y1 + 8);
  const bx = Math.round((V.W - bw) / 2);
  panel(bx, by, bw, bh, 'papp');
  stycke(text, bx + 10, by + 9, bw - 20, { color: PAL.ink });
  // pil mot knappen
  const ax = Math.round(Math.max(bx + 12, Math.min(bx + bw - 12, z.x + z.w / 2))), studs = Math.floor(t * 3) % 2;
  if (by < z.y) for (let i = 0; i < 4; i++) rect(ax - 3 + i, by + bh + 1 + i + studs, 7 - i * 2, 1, PAL.gul1);
  else for (let i = 0; i < 4; i++) rect(ax - 3 + i, by - 2 - i - studs, 7 - i * 2, 1, PAL.gul1);

  baraZon(lista, null);
  knapp('guide_hoppa', bx + bw - 66, by + bh - 6, 60, 14, T(['Skip guide', 'Hoppa över']), () => hoppaOver(), { farg: 'papp', nyp: 6 });
}
