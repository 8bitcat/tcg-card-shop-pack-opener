// TCG Card Shop – guiden (grundregel 1c): spelaren gör för att komma framåt. Pekar ett steg på en knapp går guiden
// vidare först när spelaren trycker på just den; resten av skärmen är nedtonad och knappen lyser. Guiden kan hoppas
// över och startas om från inställningarna (Så spelar man). Sex steg: gratispaketet, öppna det, samlarens bud,
// grossisten, en låda och duellerna.
import { g, V, PAL, rect, panel, stycke, knapp, nyaZonerMed, baraZon, wrap, LINE } from './skarm.js';
import { S, spara } from './lager.js';
import { T } from './sprak.js';

// var: var steget gäller ('butik' | 'oppna' | rutans namn) · zon: id-prefix som ska tryckas · till: händelse som
// för guiden vidare (i stället för trycket)
const STEG = [
  { id: 'gratis', var: 'butik', zon: ['gratispaket'], text: ['Welcome to your own card shop in Wickport! A free pack of Glimmerbeasts is waiting on the counter. Tap it.', 'Välkommen till din egen kortbutik i Wickport! Ett gratispaket Glimmerbeasts väntar på disken. Tryck på det.'] },
  { id: 'oppna', var: 'oppna', zon: ['paket', 'hog'], till: 'oppnat', topp: true, text: ['Tap the pack to tear it open, then tap to flip the cards one by one. The last card is the special one!', 'Tryck på paketet för att riva upp det och tryck sedan för att vända korten ett i taget. Det sista kortet är det speciella!'] },
  { id: 'bud', var: 'bud', zon: ['bud_salj', 'bud_nej'], topp: true, text: ['A collector wants your shiny card! Sell it for coins, or keep it for your album and your deck. You choose.', 'En samlare vill ha ditt glänsande kort! Sälj det för mynt, eller behåll det till albumet och leken. Du väljer.'] },
  { id: 'lager', var: 'butik', zon: ['nav_lager'], text: ['Customers buy packs from your shelves. Tap Order to visit the wholesaler.', 'Kunderna köper paket från dina hyllor. Tryck på Beställ för att gå till grossisten.'] },
  { id: 'lada', var: 'lager', zon: ['lada_0'], text: ['Order a box of the Ember Series. It goes straight onto your shelf, and customers start buying.', 'Beställ en låda av Glödserien. Den hamnar direkt på hyllan, och kunderna börjar köpa.'] },
  { id: 'duell', var: 'butik', zon: ['nav_duell'], text: ['Regulars wait at the game table. Tap Duel to challenge one and win packs and coins!', 'Stamkunder väntar vid spelbordet. Tryck på Duell för att utmana en och vinna paket och mynt!'] },
];

let H = {};
export const guideHandlingar = (h) => { H = h; };
export const guideAktiv = () => !S.guide.klar && S.guide.steg < STEG.length;
const nu = () => STEG[S.guide.steg];
export const guideSteg = () => (guideAktiv() ? nu().id : null);

function nasta() {
  S.guide.steg++;
  if (S.guide.steg >= STEG.length) { S.guide.klar = true; H.st8?.('guide_klar'); H.klar?.(); }
  else H.st8?.('guide_' + nu().id);
  spara();
}
export function hoppaOver() { S.guide.klar = true; spara(); H.st8?.('guide_hoppad'); H.hoppad?.(); }
export function startaOm() { S.guide = { steg: 0, klar: false }; spara(); }
// hoppa fram till ett steg (när spelaren redan gjort det som stegen före bad om)
export function guideTill(id) { const i = STEG.findIndex((x) => x.id === id); if (guideAktiv() && i > S.guide.steg) { S.guide.steg = i; spara(); H.st8?.('guide_' + id); } }

// spelaren tryckte på en yta (main.js anropar för varje träff)
export function guideTryck(id) {
  if (!guideAktiv()) return;
  const s = nu();
  if (s.zon && !s.till && s.zon.some((p) => id.startsWith(p))) nasta();
}
// händelser från spelet
export function guideHandelse(h) {
  if (!guideAktiv()) return;
  if (nu().till === h) nasta();
}

// ritas sist i varje bildruta. ctx = { var: 'butik'|'oppna'|'duell', ruta: namn eller null }
export function ritaGuide(ctx, t) {
  if (!guideAktiv()) return;
  const s = nu();
  const plats = ctx.ruta || ctx.var;
  if (s.var !== plats) return;
  const lista = s.zon ? s.zon.flatMap((p) => nyaZonerMed(p)) : [];
  const z = lista.length ? lista.reduce((a, b) => { const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y); return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y }; }) : null;
  if (s.zon && !z) return;      // knappen syns inte just nu (t.ex. mellan två faser)
  const text = T(s.text);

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
