// TCG Card Shop – att öppna ett paket: tryck på paketet så rivs det upp, tryck på högen så vänds korten ett i taget.
// Det femte kortet (den sällsynta platsen) bygger upp spänning och glänser om det är Glans eller Legendariskt.
// Det stora paketet (64×88) ritas här i samma pixelstorlek som allt annat; varelsen i fönstret är seriens legend.
import { trabalk, g, V, PAL, rect, px, bild, skriv, stycke, knapp, zon, textW, pek } from './skarm.js';
import * as GR from './grafik.js';
import { KORT, ELEMENT, SALLSYNT, GLANSER, ODDS, oppnaPaket, TEMAN, TEMA_START, TEMA_ODDS, EXP, maskot } from './kort.js';
import { S, laggTillKort, geXp, spara, ryggNu } from './lager.js';
import { XP } from './data.js';
import { T, tal } from './sprak.js';
import { spelmatta } from './mobler.js';

export const O = { aktiv: false, e: 0, kort: [], fas: 'paket', rivT: 0, vandT: 0, i: 0, nya: [], t0: 0, gnistor: [], upp: 0 };
let H = {};
export const oppnaHandelser = (h) => { H = h; };

const hexi = (c) => parseInt(c.slice(1), 16);
const storCache = new Map();
// det stora paketet; rivet 0 = helt, 1 = toppen avriven
function storPaket(e, rivet, kanter = true) {
  // glanspaketet (rapporten s2) har temats färger och temats legendariska varelse i fönstret
  const tm = O.tema != null ? TEMAN[O.tema] : null;
  const steg = Math.round(rivet * 4), k = (tm ? 't' + O.tema : e) + ':' + steg + (kanter ? '' : 'u');
  if (storCache.has(k)) return storCache.get(k);
  const P = window.ARK.Pix(64, 92), r = (tm ? tm.ramp : ELEMENT[e].ramp).map(hexi);
  const topp = 7 + steg * 3, H = hexi, { mix } = window.ARK;   // var toppen slutar (rivs av uppifrån)
  GR.folie(P, 2, topp, 60, 86 - topp, r); GR.fog(P, 2, 84, 60, 6, r, false);
  if (steg === 0) GR.fog(P, 2, 3, 60, 6, r, true); else for (let x = 2; x < 62; x++) if ((x * 7) % 3) P.px(x, topp - 1, r[(x & 1) ? 0 : 2]);
  // hängöglan i toppfogen
  if (steg === 0) { P.rect(28, 4, 8, 3, r[4]); P.rect(27, 5, 10, 1, r[4]); }
  // fönstret: guldram, landskapet och seriens legend i en strålkrans
  P.rect(8, 16, 48, 40, r[4]); P.rect(9, 17, 46, 38, H('#dca434')); P.rect(9, 17, 46, 1, H('#fff8c8')); P.rect(9, 17, 1, 38, H('#fadc68')); P.rect(54, 18, 1, 37, H('#a06a20')); P.rect(9, 54, 46, 1, H('#a06a20')); P.rect(11, 19, 42, 34, H('#5c3c14'));
  for (let y = 0; y < 32; y++) for (let x = 0; x < 40; x++) { const a = Math.atan2(y - 17, x - 20), d = Math.hypot(x - 20, y - 17); P.px(12 + x, 20 + y, d < 9 ? H('#fffbe0') : Math.floor((a + Math.PI) / (Math.PI / 9)) % 2 ? (d < 16 ? H('#fff0c4') : r[0]) : (d < 16 ? r[0] : mix(r[0], r[1], 0.6))); }
  for (const [x, y, sx, sy] of [[9, 17, 1, 1], [54, 17, -1, 1], [9, 54, 1, -1], [54, 54, -1, -1]]) for (let i = 0; i < 6; i++) { P.px(x + sx * i, y + sy, H('#fff0a0')); P.px(x + sx, y + sy * i, H('#fff0a0')); if (i < 4) P.px(x + sx * (i + 1), y + sy * (4 - i), H('#fadc68')); }
  // namnbandet med fem stjärnor och flikar i sidorna
  P.rect(1, 59, 62, 15, H('#2a1642')); P.rect(2, 60, 60, 13, H('#52307c')); P.rect(2, 60, 60, 1, H('#b890dc')); P.rect(2, 72, 60, 1, H('#3a2058')); P.rect(4, 62, 56, 1, H('#dca434')); P.rect(4, 70, 56, 1, H('#dca434'));
  for (let i = 0; i < 5; i++) { const x = 10 + i * 8; P.px(x + 2, 64, H('#fff8dc')); P.rect(x, 65, 5, 1, H('#fff0a0')); P.rect(x + 1, 66, 3, 1, H('#fadc68')); P.rect(x + 1, 67, 1, 1, H('#dca434')); P.rect(x + 3, 67, 1, 1, H('#dca434')); }
  P.rect(12, 77, 40, 1, r[3]); P.rect(12, 78, 40, 1, r[0]); P.rect(20, 80, 24, 1, r[3]);
  if (steg > 0 && kanter) for (let i = 0; i < 4; i++) { P.rect(8 + i * 12, topp - 4 + (i % 2), 12, 4, H('#fff8ec')); P.rect(8 + i * 12, topp - 4 + (i % 2), 12, 1, H('#dca434')); }   // kortkanter sticker upp
  P.kontur();
  const c = P.canvas(), cg = c.getContext('2d');
  const v = GR.varelse(tm ? TEMA_START + O.tema * 15 + tm.e * 3 + 2 : maskot(e) + 2);
  if (v) { cg.save(); cg.beginPath(); cg.rect(11, 19, 42, 34); cg.clip(); cg.drawImage(v, Math.round(32 - v.width / 2), 52 - v.height); cg.restore(); }
  if (!tm) cg.drawImage(GR.elementIkon(e), 50, 63);
  storCache.set(k, c);
  return c;
}

// toppen som rivs av: översta 18 raderna av det hela paketet
const toppCache = new Map();
function paketTopp(e) {
  const tk = O.tema != null ? 't' + O.tema : e;
  if (toppCache.has(tk)) return toppCache.get(tk);
  const c = document.createElement('canvas'); c.width = 64; c.height = 19;
  c.getContext('2d').drawImage(storPaket(e, 0), 0, 0);
  toppCache.set(tk, c); return c;
}
const lugn = (a) => 1 - (1 - Math.max(0, Math.min(1, a))) ** 3;
// rivningen (rapporten a1): toppen rivs av och flyger iväg, korten glider upp ur paketet och folien faller.
// d = sekunder sedan rivningen började. Svarar true när animationen är klar.
function rivAnimation(d, cx, cy) {
  const px0 = cx - 32, py0 = cy - 46, holo = ryggNu();
  const n = Math.min(5, O.kort.length);
  // korten: upp ur paketet (0,15–0,55 s), sedan ner till högen (0,65–0,95 s)
  const upp = lugn((d - 0.15) / 0.4), ner = lugn((d - 0.65) / 0.3);
  const hogY = cy - 40, hoj = py0 + 22 - upp * 62;
  const ky = Math.round(hoj + (hogY - hoj) * ner);
  // folien: faller ner och bleknar efter 0,55 s
  const fall = Math.max(0, d - 0.55), fy = Math.round(py0 + fall * fall * 900), fa = Math.max(0, 1 - fall * 2.2);
  if (d < 0.12) {
    // rivan: paketet skakar ett ögonblick
    const sk = Math.round(Math.sin(d * 120));
    bild(storPaket(O.e, 0), px0 + sk, py0);
    return false;
  }
  for (let i = n - 1; i >= 0; i--) bild(GR.baksida(holo), cx - 24 + i * 2, ky - i * 2);
  if (fa > 0) { g.globalAlpha = fa; bild(storPaket(O.e, 1, false), px0 + Math.round(fall * 18), fy); g.globalAlpha = 1; }
  // toppen flyger upp åt höger och ut ur bild
  const f = d - 0.12;
  if (f < 0.9) bild(paketTopp(O.e), Math.round(px0 + f * 150), Math.round(py0 - f * 210 + f * f * 260));
  return d >= 1.0;
}

// starta: e = serie, kort = fasta kort (guidens första paket) eller null
export function startaOppning(e, kort = null, o = {}) {
  Object.assign(O, { aktiv: true, e, tema: o.tema ?? null, kort: kort || oppnaPaket(e), fas: 'paket', rivT: 0, vandT: 0, i: 0, nya: [], t0: performance.now() / 1000, gnistor: [], upp: 0 });
  S.oppnade++; spara();
  H.st8?.('paket_oppnat');
}
const sist = () => O.kort[O.kort.length - 1];

function tryck(t) {
  if (O.fas === 'paket') { O.fas = 'riv'; O.rivT = t; H.ljud?.('rip'); return; }
  if (O.fas === 'vand' && O.i < O.kort.length && t - O.vandT > 0.22) {
    if (O.i === O.kort.length - 1 && !O.laddar) { O.laddar = t; H.ljud?.('shuffle'); return; }   // sista kortet: spänningen
    vand(t);
  }
}
function vand(t) {
  const id = O.kort[O.i];
  O.i++; O.vandT = t; O.laddar = 0;
  const nya = laggTillKort([id]);
  if (nya.length) { O.nya.push(id); const upp = geXp(XP.nyttKort); if (upp) O.upp = upp; }
  const s = KORT[id].sallsynt;
  H.ljud?.(s === 'legend' ? 'holo' : s === 'glans' ? 'shine' : 'flip');
  if (GLANSER(s)) for (let i = 0; i < 40; i++) O.gnistor.push({ x: 0, y: 0, vx: (Math.random() - 0.5) * 140, vy: -Math.random() * 120 - 20, t: 0, f: [PAL.gul0, PAL.gul2, PAL.vit, PAL.plo0][i % 4] });
  if (O.i >= O.kort.length) { O.fas = 'klar'; H.klar?.(O); }
}

export function ritaOppning(t, dt) {
  const W = V.W, top = V.top, bot = V.H - V.bot;
  // bakgrund: disken i mörkt trä med en grön spelmatta (Drömgården-stilen: platta ytor, ljus kant uppe till vänster, inga gradienter)
  trabalk(0, 0, W, V.H, true);
  const my0 = top + 22, my1 = bot - 44;
  g.globalAlpha = 0.35; rect(7, my1, W - 12, 3, PAL.kontur); g.globalAlpha = 1;
  rect(5, my0 - 1, W - 10, my1 - my0 + 2, PAL.kontur);
  bild(spelmatta(W - 12, my1 - my0, 'gron', false), 6, my0);
  skriv(O.tema != null ? T(TEMAN[O.tema].namn) : T(ELEMENT[O.e].serie), W / 2, top + 10, { align: 'c', color: PAL.gul1, shadow: PAL.kontur });
  const cx = Math.round(W / 2), cy = Math.round(V.H * 0.42);

  if (O.fas === 'paket') {
    const studs = Math.round(Math.sin(t * 4) * 1.5);
    // dra fingret över paketet för att riva (rapporten a1): rivan växer med draget
    const drar = pek.ner && pek.drag && Math.abs(pek.y0 - (cy - 46)) < 60 && Math.abs(pek.x0 - cx) < 44;
    const dragRiv = drar ? Math.max(0, Math.min(1, Math.abs(pek.x - pek.x0) / 60)) : 0;
    bild(storPaket(O.e, 0), cx - 32, cy - 46 + studs);
    if (dragRiv > 0) {
      const x0 = pek.x >= pek.x0 ? cx - 30 : cx + 30 - Math.round(60 * dragRiv);
      for (let x = 0; x < Math.round(60 * dragRiv); x++) px(x0 + x, cy - 46 + studs + 7 + (x % 3 === 0 ? 1 : 0), PAL.vit);
      if (dragRiv >= 1) { O.fas = 'riv'; O.rivT = t; H.ljud?.('rip'); return; }
    }
    {
      stycke(T(['Tap or swipe the pack to tear it open', 'Tryck eller dra över paketet för att riva upp det']), 10, cy + 54, W - 20, { align: 'c', color: PAL.vit1 });
      // oddsen syns på paketet (3.1.1)
      if (O.tema != null) stycke(T(['Last card: Shiny {0}% · Legendary {1}%', 'Sista kortet: Glans {0} % · Legendarisk {1} %'], Math.round((1 - TEMA_ODDS.legend) * 100), Math.round(TEMA_ODDS.legend * 100)), 10, bot - 36, W - 20, { align: 'c', color: PAL.plo0 });
      else stycke(T(['Last card: Rare {0}% · Shiny {1}% · Legendary {2}%', 'Sista kortet: Sällsynt {0} % · Glans {1} % · Legendarisk {2} %'], Math.round(ODDS.sallsynt * 100), Math.round(ODDS.glans * 100), Math.round(ODDS.legend * 100)), 10, bot - 36, W - 20, { align: 'c', color: PAL.plo0 });
      zon('paket', cx - 40, cy - 54, 80, 108, () => tryck(t), { ljud: null });
    }
    return;
  }
  if (O.fas === 'riv') { if (rivAnimation(t - O.rivT, cx, cy)) { O.fas = 'vand'; O.vandT = t; } else return; }

  // de vända korten i en solfjäder nedtill, det senaste stort i mitten
  const n = O.kort.length, rad = bot - 114, steg = Math.min(40, Math.floor((W - 56) / Math.max(1, n - 1)));
  const x0 = Math.round(cx - ((n - 1) * steg + 48) / 2);
  for (let i = 0; i < O.i - (O.fas === 'vand' && !O.laddar ? 1 : 0); i++) {
    const id = O.kort[i];
    bild(GR.kortBild(id), x0 + i * steg, rad);
    if (GLANSER(KORT[id].sallsynt)) GR.svep(g, x0 + i * steg, rad, t + i * 0.3);
    if (O.nya.includes(id)) nyMarke(x0 + i * steg + 24, rad - 4);
  }
  if (O.fas === 'vand') {
    // högen med kortryggar
    const kvar = n - O.i;
    for (let i = kvar - 1; i >= 0; i--) bild(GR.baksida(ryggNu()), cx - 24 + i * 2, cy - 40 - i * 2);
    // senast vända kortet ovanpå, i mitten
    // senast vända kortet ovanpå. Medan sista kortet laddas syns bara högen (rapporten u5/a7: förra namnet döljs)
    if (O.i > 0 && !O.laddar) {
      const id = O.kort[O.i - 1], s = KORT[id].sallsynt, a = Math.min(1, (t - O.vandT) / 0.2);
      if (GLANSER(s) && a >= 0.5) glod(cx, cy - 8, t, s);
      vandBild(id, cx, cy - 40, a);
      if (a >= 1 && GLANSER(s)) GR.svep(g, cx - 24, cy - 40, t);
      if (a >= 1) kortText(id, cx, cy + 30);
    }
    // sista kortet: högen skakar och lyser innan det vänds
    if (O.laddar) {
      const d = t - O.laddar, s = KORT[sist()].sallsynt;
      const skak = Math.round(Math.sin(t * 40) * Math.min(2, d * 3));
      g.globalAlpha = Math.min(0.7, d * 0.8); rect(cx - 27 + skak, cy - 43, 54, 70, GLANSER(s) ? PAL.gul1 : PAL.bla1); g.globalAlpha = 1;
      bild(GR.baksida(ryggNu()), cx - 24 + skak, cy - 40);
      if (d > (GLANSER(s) ? 1.1 : 0.5)) vand(t);
    } else skriv(O.i === n - 1 ? T(['The last card… tap!', 'Sista kortet … tryck!']) : T(['Tap to flip', 'Tryck för att vända']), cx, cy + 56 + (O.i > 0 ? 18 : 0), { align: 'c', color: PAL.vit1 });
    zon('hog', cx - 40, cy - 50, 80, 90, () => tryck(t), { ljud: null });
  }
  if (O.fas === 'klar') {
    const id = sist(), s = KORT[id].sallsynt;
    if (GLANSER(s)) glod(cx, cy - 8, t, s);
    bild(GR.kortBild(id), cx - 24, cy - 40);
    if (GLANSER(s)) GR.svep(g, cx - 24, cy - 40, t);
    kortText(id, cx, cy + 30);
    // dela ditt drag (rapporten s9): efter ett glans- eller legendariskt kort
    if (GLANSER(s) && H.delaDrag) {
      const dt0 = T(['Share', 'Dela']), dw = textW(dt0) + 22;
      knapp('dela_drag', Math.round(cx - dw / 2), cy + 54, dw, 18, dt0, () => H.delaDrag(id), { farg: 'bla', ikon: GR.ikon('dela') });
    }
    const kvar = O.tema != null ? (S.handelse.paket | 0) : S.lager[O.e];
    const by = bot - 34;
    if (H.baraTillbaka?.()) knapp('oppna_klar', 30, by, W - 60, 26, T(['Back to the shop', 'Till butiken']), () => H.tillbaka?.(), { farg: 'gul' });
    else if (!H.lasta?.()) {
      if (kvar > 0) knapp('oppna_igen', 10, by, Math.floor(W / 2) - 14, 26, T(['Open another ({0})', 'Öppna ett till ({0})'], kvar), () => H.igen?.(), { farg: 'gul', ljud: null });
      knapp('oppna_klar', kvar > 0 ? Math.floor(W / 2) + 4 : 10, by, kvar > 0 ? Math.floor(W / 2) - 14 : W - 20, 26, T(['Back to the shop', 'Till butiken']), () => H.tillbaka?.(), { farg: kvar > 0 ? 'papp' : 'gul' });
    }
  }
  // gnistor
  for (const p of O.gnistor) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt; if (p.t < 1.4) rect(cx + p.x, cy - 10 + p.y, 1, 1, p.f); }
  O.gnistor = O.gnistor.filter((p) => p.t < 1.4);
}
// vändningen i hela bildpunkter (rapporten a7): först krymper baksidan, sedan växer framsidan, bredden i jämna steg
function vandBild(id, cx, y, a) {
  const fram = a >= 0.5, del = fram ? (a - 0.5) * 2 : 1 - a * 2;
  const bredd = Math.max(2, Math.round(24 * del) * 2);
  const k = fram ? GR.kortBild(id) : GR.baksida(ryggNu());
  g.imageSmoothingEnabled = false;
  g.drawImage(k, 0, 0, 48, 64, cx - bredd / 2, y, bredd, 64);
}
function glod(cx, cy, t, s) {
  const f = s === 'legend' ? PAL.gul1 : PAL.plo0;
  // strålarna: kilar som vidgas utåt och vrider sig sakta, i två toner
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2 + t * 0.35, r2 = (i % 2 ? 52 : 62) + Math.round(Math.sin(t * 3 + i) * 3);
    for (let r = 30; r < r2; r += 2) { if (Math.sin(a) * r > 38) break; const b = 1 + Math.floor((r - 30) / 7); g.globalAlpha = r < r2 - 12 ? 0.75 : 0.35; rect(cx + Math.cos(a) * r - b / 2, cy + Math.sin(a) * r - b / 2, b + 1, b + 1, r < 44 ? PAL.gul0 : f); }
  }
  g.globalAlpha = 1;
}
function nyMarke(x, y) {
  const s = T(['NEW', 'NY']), w = textW(s) + 6;
  rect(x - w / 2, y - 3, w, 10, PAL.kontur); rect(x - w / 2 + 1, y - 2, w - 2, 8, PAL.ora2);
  skriv(s, x, y - 2, { align: 'c', color: PAL.vit });
}
// sällsynthetens färg, ljusad så att den går att läsa på den gröna mattan
const ljusare = (f) => '#' + window.ARK.mix(hexi(f), 0xffffff, 0.5).toString(16).padStart(6, '0');
function kortText(id, cx, y) {
  const c = KORT[id], sa = SALLSYNT[c.sallsynt];
  skriv(c.namn, cx, y + 4, { align: 'c', color: PAL.vit, shadow: PAL.kontur });
  skriv(T(sa.namn) + ' · ' + T(ELEMENT[c.e].namn), cx, y + 15, { align: 'c', color: ljusare(sa.farg), shadow: PAL.kontur });
  if (O.nya.includes(id)) nyMarke(cx, y - 8);
}
