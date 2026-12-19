// TCG Card Shop – duellskärmen: spelbordet med grön filt och tre banor, motståndarens kort överst, dina nederst och
// handen längst ner. Tryck på ett kort på handen och sedan på en bana (eller dra kortet dit). «Klar» vänder rundan.
import { g, V, PAL, rect, px, bild, skriv, stycke, knapp, zon, textW, pek, platta, wrap, LINE } from './skarm.js';
import * as GR from './grafik.js';
import { KORT, ELEMENT, FORMER, slar } from './kort.js';
import { RUNDOR, kanLagga, lagg, angra, klar, banKraft, kvarEnergi, energi, BONUSAR } from './duell.js';
import { figur } from './figurer.js';
import { T } from './sprak.js';

export const DV = { D: null, mot: null, vald: null, vand: null, vandT: 0, info: null, drag: null, t: 0 };
let H = {};
export const duellHandelser = (h) => { H = h; };
export function visaDuell(D, mot, o = {}) { Object.assign(DV, { D, mot, vald: null, vand: null, vandT: 0, info: null, drag: null, coach: !!o.coach, ljus: null, fore: null }); }

const KB = 48, KH = 64, LAP = 14;   // kortet och hur mycket kort nummer två i en bana sticker fram
function banX(b) { const W = V.W, bw = Math.floor((W - 12) / 3); return 6 + b * bw; }
function banW() { return Math.floor((V.W - 12) / 3); }

export function ritaDuell(t, dt) {
  const D = DV.D; if (!D) return;
  DV.t = t;
  const W = V.W, top = V.top, bot = V.H - V.bot;
  // bordet
  rect(0, 0, W, V.H, PAL.tra3);
  for (let y = 0; y < V.H; y += 6) rect(0, y, W, 1, PAL.tra4);
  const fy0 = top + 30, fy1 = bot - 96;
  rect(3, fy0 - 3, W - 6, fy1 - fy0 + 6, PAL.kontur); rect(4, fy0 - 2, W - 8, fy1 - fy0 + 4, PAL.tra1);
  rect(6, fy0, W - 12, fy1 - fy0, PAL.filt2);
  for (let y = fy0; y < fy1; y += 3) for (let x = 6 + (y % 2) * 2; x < W - 6; x += 5) px(x, y, PAL.filt1);
  // motståndaren överst
  const mf = figur(DV.mot.look, 0, 0);
  bild(mf, 8, top + 2);
  skriv(DV.mot.namn, 28, top + 6, { color: PAL.vit, shadow: PAL.kontur });
  skriv(T(['Round {0}/{1}', 'Runda {0}/{1}'], D.runda, RUNDOR), W - 8, top + 6, { align: 'r', color: PAL.gul1, shadow: PAL.kontur });
  skriv(T(ELEMENT[DV.mot.e].namn), 28, top + 17, { color: ELEMENT[DV.mot.e].ramp[0] });
  // banorna
  const mitt = Math.round((fy0 + fy1) / 2), bw = banW();
  const vis = D.laget === 'slut' ? null : D.lagda;
  for (let b = 0; b < 3; b++) {
    const x = banX(b), bx = x + Math.floor((bw - KB) / 2);
    // banans linje och bonus
    rect(x + 2, mitt - 8, bw - 4, 16, PAL.filt3);
    rect(x + 2, mitt - 8, bw - 4, 1, PAL.filt4); rect(x + 2, mitt + 7, bw - 4, 1, PAL.filt1);
    const bon = D.bonusar[b];
    const bt = bon.typ === 'element' ? T(BONUSAR.element.text, T(ELEMENT[bon.e].namn)) : T(BONUSAR[bon.typ].text);
    if (bon.typ === 'element') bild(GR.elementIkon(bon.e), x + 4, mitt - 4);
    skriv(bt, x + bw / 2 + (bon.typ === 'element' ? 4 : 0), mitt - 3, { align: 'c', color: bon.typ === 'ingen' ? PAL.filt0 : PAL.gul0 });
    // kraften per sida
    const extra = { jag: (vis || []).filter((l) => l.b === b).map((l) => l.id) };
    const k = banKraft(D, b, extra);
    const ledJ = k.sj > k.sm, ledM = k.sm > k.sj;
    // efter Klar räknar bansiffrorna upp från förra värdet medan korten vänds (rapporten a3)
    const ra = DV.fore && DV.vand ? Math.max(0, Math.min(1, (t - DV.vandT - 0.45) / 0.45)) : 1;
    const visM = ra < 1 ? Math.round(DV.fore[b].sm + (k.sm - DV.fore[b].sm) * ra) : k.sm, visJ = ra < 1 ? Math.round(DV.fore[b].sj + (k.sj - DV.fore[b].sj) * ra) : k.sj;
    bricka(x + bw / 2, mitt - 20, visM, ledM && ra >= 1 ? 'ora' : 'plo');
    bricka(x + bw / 2, mitt + 10, visJ, ledJ && ra >= 1 ? 'gul' : 'plo');
    // vem som leder: en krona och ett ord vid den ledande siffran (rapporten u3/m4)
    if (ledJ && ra >= 1) krona(x + bw / 2 - Math.max(16, textW(String(k.sj)) + 8) / 2 - 13, mitt + 13);
    if (ledM && ra >= 1) krona(x + bw / 2 - Math.max(16, textW(String(k.sm)) + 8) / 2 - 13, mitt - 17);
    // banvinnaren lyser bana för bana efter sista vändningen (rapporten a4): fast sken först, sedan blink
    const slut = D.laget === 'slut', lt = slut ? t - (DV.vandT || 0) - 1.0 - b * 0.45 : -1;
    const lys = slut && lt >= 0 && (lt < 0.3 || Math.floor(t * 5) % 2 === 0);
    if (slut && lt >= 0 && (ledJ || ledM) && !DV.ljus?.[b]) { (DV.ljus ||= [])[b] = true; H.ljud?.(ledJ ? 'shine' : 'tap'); }
    // motståndarens kort (ovanför linjen, från linjen och uppåt)
    D.mot.banor[b].forEach((id, i) => {
      const y = mitt - 24 - KH - i * LAP;
      // motståndarens nya kort vänds med samma rörelse som i paketet (rapporten a3): rygg 0,2 s, vändning 0,25 s
      const va = DV.vand && DV.vand.mot.some((l) => l.id === id) ? (t - DV.vandT - 0.2) / 0.25 : 1, nyss = va < 1;
      if (nyss) vandKort(id, bx + KB / 2, y, Math.max(0, va)); else kortMed(id, bx, y, k.mot[i], t);
      if (slut && ledM && lys) ram(bx, y, PAL.ora0);
      if (!nyss && DV.vald == null) zon(`info_m${b}_${i}`, bx, y, KB, KH, () => { DV.info = id; }, { ljud: 'tap' });
    });
    // dina kort (under linjen)
    const mina = [...D.jag.banor[b], ...extra.jag];
    mina.forEach((id, i) => {
      const y = mitt + 24 + i * LAP;
      const ny = extra.jag.includes(id);
      kortMed(id, bx, y, k.jag[i], t, ny);
      if (slut && ledJ && lys) ram(bx, y, PAL.gul0);
      if (!ny && DV.vald == null) zon(`info_j${b}_${i}`, bx, y, KB, KH, () => { DV.info = id; }, { ljud: 'tap' });
      if (ny && D.laget === 'spel') zon('angra_' + id, bx, y, KB, KH, () => { const sistLagd = D.lagda[D.lagda.length - 1]; if (sistLagd?.id === id) { angra(D); H.ljud?.('tap'); } });
    });
    // tryckyta för att lägga det valda kortet i banan
    if (DV.vald != null && D.laget === 'spel') {
      const ok = kanLagga(D, DV.vald, b);
      if (ok) {
        const lys = Math.floor(t * 4) % 2 ? PAL.gul0 : PAL.gul2;
        rect(x + 2, mitt + 22, bw - 4, 1, lys); rect(x + 2, fy1 - 2, bw - 4, 1, lys); rect(x + 2, mitt + 22, 1, fy1 - mitt - 24, lys); rect(x + bw - 3, mitt + 22, 1, fy1 - mitt - 24, lys);
      }
      zon('bana' + b, x, mitt - 8, bw, fy1 - mitt + 8, () => { if (ok) { lagg(D, DV.vald, b); DV.vald = null; H.ljud?.('place'); H.guide?.('lagt'); } else H.ljud?.('close'); }, { ljud: null });
    }
  }
  // handen och energin
  const hy = bot - 90;
  rect(0, hy - 4, W, bot - hy + 4 + V.bot, PAL.plo4); rect(0, hy - 4, W, 1, PAL.plo1);
  const e = energi(D), kvar = kvarEnergi(D);
  for (let i = 0; i < 3; i++) {
    const ex = 10 + i * 12, full = i < kvar, finns = i < e;
    rect(ex, hy + 2, 9, 9, PAL.kontur); rect(ex + 1, hy + 3, 7, 7, !finns ? PAL.plo3 : full ? PAL.bla1 : PAL.plo2);
    if (full) px(ex + 2, hy + 4, PAL.bla0);
  }
  skriv(T(['Energy', 'Energi']), 48, hy + 3, { color: PAL.bla0 });
  const hand = D.jag.hand, n = hand.length, handPos = {};
  const steg = Math.min(KB + 4, Math.floor((W - 16 - KB) / Math.max(1, n - 1)));
  const hx0 = Math.round((W - ((n - 1) * steg + KB)) / 2);
  hand.forEach((id, i) => {
    const x = hx0 + i * steg, vald = DV.vald === id, kan = KORT[id].kost <= kvar && D.laget === 'spel';
    const y = hy + 18 - (vald ? 6 : 0);
    bild(GR.kortBild(id), x, y);
    handPos[id] = { x, y };
    if (!kan) { g.globalAlpha = 0.45; rect(x, y, KB, KH, PAL.plo4); g.globalAlpha = 1; }
    if (vald) { rect(x - 1, y - 1, KB + 2, 1, PAL.gul0); rect(x - 1, y + KH, KB + 2, 1, PAL.gul0); rect(x - 1, y, 1, KH, PAL.gul0); rect(x + KB, y, 1, KH, PAL.gul0); }
    zon('hand' + i, x, y, Math.min(steg, KB), KH, () => { if (D.laget !== 'spel') return; DV.vald = vald ? null : id; DV.info = id; H.guide?.('valt'); }, { ljud: 'tap' });
  });
  // info om det valda kortet
  // alltid ett kort med läsbar text: det valda, det senast tryckta, annars första kortet på handen
  const infoId = DV.vald ?? (DV.info != null ? DV.info : D.laget === 'spel' ? hand[0] : null);
  const kw = 64, coach = DV.coach && D.laget === 'spel' ? coachSteg(D, kvar) : null;
  if (coach) {
    // lärduellen: infofältet säger vad spelaren ska göra just nu, och målet lyser (rapporten m3)
    const ph = Math.max(2, wrap(coach.text, W - 18).length) * LINE + 6, iy = hy - 6 - ph, puls = Math.floor(t * 4) % 2 ? PAL.gul0 : PAL.gul2;
    rect(4, iy, W - 8, ph, PAL.kontur); rect(5, iy + 1, W - 10, ph - 2, PAL.vit1); rect(5, iy + 1, W - 10, 1, PAL.gul1);
    stycke(coach.text, 9, iy + 3, W - 18, { color: PAL.ink });
    const m = coach.mal === 'kort' ? handPos[coach.id] : coach.mal === 'klar' ? { x: W - kw - 6, y: hy - 5, w: kw, h: 22 } : null;
    if (m) { const w = m.w || KB, h = m.h || KH; rect(m.x - 3, m.y - 3, w + 6, 2, puls); rect(m.x - 3, m.y + h + 1, w + 6, 2, puls); rect(m.x - 3, m.y - 1, 2, h + 2, puls); rect(m.x + w + 1, m.y - 1, 2, h + 2, puls); }
  } else if (infoId != null) {
    const c = KORT[infoId], f = FORMER[c.form];
    const iy = hy - 28;
    rect(4, iy, W - 8, 22, PAL.plo4); rect(4, iy, W - 8, 1, PAL.plo1);
    skriv(c.namn + ' · ' + T(['Cost {0}, power {1}', 'Kostnad {0}, kraft {1}'], c.kost, c.kraft), 8, iy + 3, { color: PAL.gul0 });
    skriv(T(f.text), 8, iy + 12, { color: PAL.vit1 });
  }
  // Klar-knappen
  if (D.laget === 'spel') {
    knapp('duell_klar', W - kw - 6, hy - 5, kw, 22, D.runda === RUNDOR ? T(['Finish', 'Avsluta']) : T(['Done', 'Klar']), () => { DV.vald = null; DV.fore = [0, 1, 2].map((b) => banKraft(D, b, { jag: D.lagda.filter((l) => l.b === b).map((l) => l.id) })); DV.vand = klar(D); DV.vandT = t; H.ljud?.('flip'); H.runda?.(DV.vand); }, { farg: 'gul', ljud: null });
    knapp('duell_regler', W - kw - 36, hy - 5, 26, 22, '?', () => H.regler?.(), { farg: 'plo' });
  }
}
// vad lärduellen ber spelaren göra just nu
function coachSteg(D, kvar) {
  if (DV.vand && DV.t - DV.vandT < 0.6) return null;
  if (DV.vald != null && [0, 1, 2].some((b) => kanLagga(D, DV.vald, b))) return { text: T(['Now tap a lane. The most power in a lane wins it.', 'Tryck nu på en bana. Mest kraft i banan vinner den.']), mal: 'bana' };
  const kan = D.jag.hand.filter((id) => KORT[id].kost <= kvar && [0, 1, 2].some((b) => kanLagga(D, id, b)));
  if (kan.length) {
    const id = kan.sort((a, b) => KORT[b].kraft - KORT[a].kraft || KORT[b].kost - KORT[a].kost)[0];
    const text = D.runda === 1 ? T(['Tap this card. It costs 1 energy, and you have 1.', 'Tryck på det här kortet. Det kostar 1 energi, och du har 1.'])
      : D.runda === 2 ? T(['Round 2: you have 2 energy. Tap a card to play.', 'Runda 2: du har 2 energi. Tryck på ett kort att lägga.'])
        : T(['Last round: 3 energy. Win two of the three lanes!', 'Sista rundan: 3 energi. Vinn två av de tre banorna!']);
    return { text, mal: 'kort', id };
  }
  return { text: D.runda === RUNDOR ? T(['Tap Finish. Win two lanes to win the duel!', 'Tryck på Avsluta. Vinn två banor så vinner du duellen!']) : T(['Tap Done. You both reveal your cards at the same time.', 'Tryck på Klar. Ni visar era kort samtidigt.']), mal: 'klar' };
}
// kortet vänds: rygg → smalt → framsida, i jämna bredder (samma som paketet)
function vandKort(id, cx, y, a) {
  const fram = a >= 0.5, del = fram ? (a - 0.5) * 2 : 1 - a * 2;
  const bredd = Math.max(2, Math.round(KB / 2 * del) * 2);
  g.imageSmoothingEnabled = false;
  g.drawImage(fram ? GR.kortBild(id) : GR.baksida(false), 0, 0, KB, KH, Math.round(cx - bredd / 2), y, bredd, KH);
}
function krona(x, y) {
  // 11×8: tre spetsar och ett band, guld med mörk kontur
  y -= 2;
  rect(x, y + 4, 11, 5, PAL.kontur);
  for (const dx of [0, 5, 10]) rect(x + dx - (dx === 5 ? 1 : 0), y, dx === 5 ? 3 : 1, 5, PAL.kontur);
  rect(x + 1, y + 5, 9, 3, PAL.gul2); rect(x + 1, y + 5, 9, 1, PAL.gul0);
  px(x + 5, y + 1, PAL.gul0); px(x + 5, y + 2, PAL.gul0); px(x + 5, y + 3, PAL.gul2);
  px(x + 1, y + 4, PAL.gul2); px(x + 9, y + 4, PAL.gul2); px(x + 3, y + 6, PAL.ora2); px(x + 7, y + 6, PAL.ora2);
}
function ram(x, y, f) { rect(x - 2, y - 2, KB + 4, 2, f); rect(x - 2, y + KH, KB + 4, 2, f); rect(x - 2, y, 2, KH, f); rect(x + KB, y, 2, KH, f); }
function bricka(cx, y, n, farg) {
  const s = String(n), w = Math.max(16, textW(s) + 8);
  platta(cx - w / 2, y, w, 12, farg);
  skriv(s, cx, y + 2, { align: 'c', color: farg === 'gul' ? PAL.ink : PAL.vit });
}
// ett kort i en bana, med den verkliga kraften (grön = högre än tryckt, röd = lägre)
function kortMed(id, x, y, kraft, t, ny = false) {
  bild(GR.kortBild(id), x, y);
  const c = KORT[id];
  if (c.sallsynt === 'glans' || c.sallsynt === 'legend') GR.svep(g, x, y, t);
  if (ny) { g.globalAlpha = 0.25 + 0.15 * Math.sin(t * 6); rect(x, y, KB, KH, PAL.gul0); g.globalAlpha = 1; }
  if (kraft !== c.kraft) {
    const s = String(kraft), w = textW(s) + 6, bx = x + KB - w - 1, by = y + KH - 12;
    rect(bx, by, w, 10, PAL.kontur); rect(bx + 1, by + 1, w - 2, 8, kraft > c.kraft ? PAL.filt1 : PAL.rod2);
    skriv(s, bx + w / 2, by + 1, { align: 'c', color: PAL.vit });
  }
}
