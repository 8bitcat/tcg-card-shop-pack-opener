// TCG Card Shop – duellskärmen (Carl 19 dec: en riktig match, tur för tur, med liv och energi).
//   Överst motståndaren (liv, energi, kort på handen), sedan bordet med motståndarens kort och dina, under det din
//   rad (liv, energi, «Avsluta tur»), en rad som förklarar och sist handen.
//   · Tryck på ett kort på handen och sedan på din sida av bordet för att lägga ut det (eller tryck två gånger).
//   · Tryck på ett av dina kort på bordet och sedan på det du vill anfalla: ett kort eller motståndarens hjälte.
//   · Motståndaren spelar sin tur ett drag i taget, så att man ser vad som händer.
import { g, V, PAL, rect, px, bild, skriv, stycke, knapp, zon, textW, platta, wrap, LINE } from './skarm.js';
import * as GR from './grafik.js';
import { KORT, ELEMENT, FORMER, statsAv, stilAv, slar } from './kort.js';
import { kanSpela, spela, kanAnfalla, malFor, anfallMed, slutaTur, motSteg, anfall, MAX_ENERGI, MAX_BORD } from './duell.js';
import { figur } from './figurer.js';
import { T } from './sprak.js';

export const DV = { D: null, mot: null, vald: null, anf: null, info: null, t: 0, fx: [], pos: {}, sist: {}, nasta: 0 };
let H = {};
export const duellHandelser = (h) => { H = h; };
export function visaDuell(D, mot, o = {}) {
  Object.assign(DV, { D, mot, vald: null, anf: null, info: null, coach: !!o.coach, fx: [], pos: {}, sist: {}, nasta: 0, banner: null, visas: null, medd: null, slutT: 0, slutKallad: false, hjalte: {} });
  DV.banner = { text: T(['Your turn', 'Din tur']), t0: -1 };
}

const KB = 48, KH = 64, TW = 42, TH = 50, SIDOR = Object.keys({ mot: 1, jag: 1 });
const skakar = (key, t) => { const f = DV.fx.find((x) => x.typ === 'skak' && x.key === key && t - x.t0 < 0.3 && t >= x.t0); return f ? Math.round(Math.sin((t - f.t0) * 60) * 2) : 0; };
const medd = (text) => { DV.medd = { text, t0: DV.t }; };

// ---------- händelserna från reglerna blir rörelser och siffror ----------
function spelaUpp(ev) {
  if (!ev) return;
  const t = DV.t, D = DV.D;
  for (const e of ev) {
    if (e.typ === 'spela') {
      DV.fx.push({ typ: 'in', uid: e.uid, t0: t });
      if (e.s === 'mot') DV.visas = { id: e.id, t0: t };
      H.ljud?.('place');
    } else if (e.typ === 'anfall') {
      const fran = DV.pos[e.uid], till = e.mal === 'hjalte' ? DV.hjalte[e.s === 'jag' ? 'mot' : 'jag'] : DV.pos[e.mal];
      if (fran && till) DV.fx.push({ typ: 'lunge', uid: e.uid, dx: (till.x - fran.x) * 0.6, dy: (till.y - fran.y) * 0.6, t0: t });
      H.ljud?.('flip');
    } else if (e.typ === 'skada') {
      const p = DV.pos[e.uid];
      if (p) DV.fx.push({ typ: 'tal', x: p.x, y: p.y - 6, s: e.n > 0 ? '-' + e.n : T(['Blocked', 'Stopp']), farg: e.n > 0 ? PAL.rod0 : PAL.bla0, t0: t + 0.15 });
      DV.fx.push({ typ: 'skak', key: e.uid, t0: t + 0.15 });
    } else if (e.typ === 'hjalteskada') {
      const p = DV.hjalte[e.s];
      if (p) DV.fx.push({ typ: 'tal', x: p.x, y: p.y, s: '-' + e.n, farg: PAL.rod0, t0: t + 0.15, stor: true });
      DV.fx.push({ typ: 'skak', key: 'h_' + e.s, t0: t + 0.15 });
      setTimeout(() => H.ljud?.('close'), 150);
    } else if (e.typ === 'dor') {
      const p = DV.pos[e.uid], k = DV.sist[e.uid];
      if (p && k) DV.fx.push({ typ: 'spok', k, s: e.s, x: p.x - TW / 2, y: p.y - TH / 2, t0: t + 0.15 });
    } else if (e.typ === 'buff') {
      const p = DV.pos[e.uid];
      if (p) DV.fx.push({ typ: 'tal', x: p.x, y: p.y - 6, s: '+1', farg: PAL.filt0, t0: t + 0.1 });
    } else if (e.typ === 'trott') {
      const p = DV.hjalte[e.s];
      if (p) DV.fx.push({ typ: 'tal', x: p.x, y: p.y, s: T(['Tired -{0}', 'Trött -{0}'], e.n), farg: PAL.rod0, t0: t, stor: true });
      DV.fx.push({ typ: 'skak', key: 'h_' + e.s, t0: t });
    } else if (e.typ === 'tur') {
      DV.banner = { text: T(['Your turn', 'Din tur']), t0: t };
      H.ljud?.('shine');
    }
  }
  if (D.laget === 'slut' && !DV.slutT) DV.slutT = t + 0.5;
}

// ---------- ritningen ----------
export function ritaDuell(t, dt) {
  const D = DV.D; if (!D) return;
  DV.t = t;
  DV.fx = DV.fx.filter((f) => t - f.t0 < 1.2);
  const W = V.W, top = V.top, bot = V.H - V.bot;
  const hy = bot - KH - 4, iy = hy - 44, by = iy - 24, fy0 = top + 32, fy1 = by - 4;
  const minTur = D.vem === 'jag' && D.laget === 'spel';
  if (D.vem === 'mot' && D.laget === 'spel' && t >= DV.nasta) {          // motståndaren spelar ett drag i taget
    if (!DV.nasta) DV.nasta = t + 0.7;
    else { const ev = motSteg(D); spelaUpp(ev); const typ = ev?.[0]?.typ; DV.nasta = t + (typ === 'spela' ? 1.1 : typ === 'anfall' ? 0.8 : typ === 'vila' ? 0.3 : 0); if (typ === 'tur') DV.nasta = 0; }
  }
  if (D.laget === 'slut' && !DV.slutT) DV.slutT = t + 0.3;

  // bordet
  rect(0, 0, W, V.H, PAL.tra3);
  for (let y = 0; y < V.H; y += 6) rect(0, y, W, 1, PAL.tra4);
  rect(3, fy0 - 3, W - 6, fy1 - fy0 + 6, PAL.kontur); rect(4, fy0 - 2, W - 8, fy1 - fy0 + 4, PAL.tra1);
  rect(6, fy0, W - 12, fy1 - fy0, PAL.filt2);
  for (let y = fy0; y < fy1; y += 3) for (let x = 6 + (y % 2) * 2; x < W - 6; x += 5) px(x, y, PAL.filt1);
  const mitt = Math.round((fy0 + fy1) / 2);
  rect(10, mitt, W - 20, 1, PAL.filt3);

  // motståndarens rad överst
  const mal = DV.anf != null ? malFor(D, 'jag', DV.anf) : [];
  {
    const sk = skakar('h_mot', t), y = top + 2;
    const kanMal = mal.includes('hjalte');
    if (kanMal) { const f = Math.floor(t * 4) % 2 ? PAL.rod1 : PAL.gul0; rect(2, y - 1, W - 4, 28, f); }
    rect(3 + sk, y, W - 6, 26, PAL.kontur); rect(4 + sk, y + 1, W - 8, 24, PAL.plo3);
    bild(figur(DV.mot.look, 0, 0), 2 + sk, y - 4);   // Drömgårdens figur (folk.js) har luft runt sig
    skriv(DV.mot.namn, 30 + sk, y + 3, { color: PAL.vit, shadow: PAL.kontur });
    skriv(T(ELEMENT[DV.mot.e].namn), 30 + sk, y + 14, { color: ELEMENT[DV.mot.e].ramp[0] });
    hjarta(W - 44 + sk, y + 5, D.mot.liv, D.mot.max);
    // energi och kort på handen
    const hx = W - 74;
    for (let i = 0; i < Math.min(5, D.mot.hand.length); i++) { rect(hx - i * 4, y + 6, 6, 9, PAL.kontur); rect(hx - i * 4 + 1, y + 7, 4, 7, PAL.plo1); }
    skriv(String(D.mot.hand.length), hx + 9, y + 7, { color: PAL.vit1 });
    DV.hjalte.mot = { x: W - 34, y: y + 12 };
    zon('mal_hjalte', 3, y, W - 6, 26, () => {
      if (DV.anf != null && kanMal) { spelaUpp(anfallMed(D, 'jag', DV.anf, 'hjalte')); DV.anf = null; H.guide?.('anfall'); }
      else if (DV.anf != null) { medd(T(['A Guard is in the way. Attack the Guard first.', 'En vakt står i vägen. Anfall vakten först.'])); H.ljud?.('close'); }
      else medd(T(['{0} has {1} life. Bring it to 0 to win!', '{0} har {1} liv. Få ner det till 0 så vinner du!'], DV.mot.namn, Math.max(0, D.mot.liv)));
    }, { ljud: DV.anf != null && kanMal ? null : 'tap' });
  }

  // korten på bordet
  const radY = { mot: fy0 + Math.max(4, Math.floor((mitt - fy0 - TH) / 2) - 2), jag: mitt + Math.max(4, Math.floor((fy1 - mitt - TH) / 2) + 2) };
  for (const s of SIDOR) {
    const bord = D[s].bord, n = bord.length;
    const steg = TW + 4, x0 = Math.round((W - (n * steg - 4)) / 2);
    // spöken (kort som just slogs ut) bleknar där de stod
    for (const f of DV.fx) if (f.typ === 'spok' && f.s === s && t >= f.t0) { g.globalAlpha = Math.max(0, 1 - (t - f.t0) / 0.5); token(f.k, f.x, f.y, s, t, { spok: true }); g.globalAlpha = 1; }
    bord.forEach((k, i) => {
      let x = x0 + i * steg, y = radY[s];
      const ln = DV.fx.find((f) => f.typ === 'lunge' && f.uid === k.uid && t >= f.t0 && t - f.t0 < 0.3);
      if (ln) { const a = (t - ln.t0) / 0.3, u = a < 0.5 ? a * 2 : (1 - a) * 2; x += Math.round(ln.dx * u); y += Math.round(ln.dy * u); }
      const inn = DV.fx.find((f) => f.typ === 'in' && f.uid === k.uid && t - f.t0 < 0.25);
      if (inn) y += Math.round((1 - (t - inn.t0) / 0.25) * (s === 'jag' ? 10 : -10));
      x += skakar(k.uid, t);
      DV.pos[k.uid] = { x: x0 + i * steg + TW / 2, y: radY[s] + TH / 2 };
      DV.sist[k.uid] = { ...k };
      const valbar = s === 'jag' && minTur && kanAnfalla(D, 'jag', k.uid);
      const arMal = s === 'mot' && mal.includes(k.uid);
      token(k, x, y, s, t, { valbar, vald: DV.anf === k.uid, mal: arMal });
      zon(`kort_${s}_${i}`, x0 + i * steg, radY[s], TW, TH, () => {
        DV.info = { id: k.id, uid: k.uid, s };
        if (s === 'jag') {
          if (!minTur) return;
          if (valbar) { DV.anf = DV.anf === k.uid ? null : k.uid; DV.vald = null; H.guide?.('valt'); }
          else medd(k.redo ? T(['This card has 0 attack.', 'Kortet har 0 i anfall.']) : T(['A new card can attack next turn.', 'Ett nytt kort kan anfalla nästa tur.']));
        } else if (DV.anf != null) {
          if (arMal) { spelaUpp(anfallMed(D, 'jag', DV.anf, k.uid)); DV.anf = null; H.guide?.('anfall'); }
          else { medd(k.smyg ? T(['A Prowler cannot be attacked until it attacks.', 'En smygare kan inte anfallas förrän den har anfallit.']) : T(['A Guard is in the way. Attack the Guard first.', 'En vakt står i vägen. Anfall vakten först.'])); H.ljud?.('close'); }
        }
      }, { ljud: arMal ? null : 'tap' });
    });
    if (s === 'jag' && DV.vald != null && minTur) {
      // platsen där det valda kortet hamnar
      const ok = kanSpela(D, 'jag', DV.vald), lx = n ? x0 + n * steg : Math.round((W - TW) / 2), y = radY.jag;
      if (ok) { const f = Math.floor(t * 4) % 2 ? PAL.gul0 : PAL.gul2; rect(lx, y, TW, 1, f); rect(lx, y + TH - 1, TW, 1, f); rect(lx, y, 1, TH, f); rect(lx + TW - 1, y, 1, TH, f); skriv('+', lx + TW / 2, y + TH / 2 - 4, { align: 'c', color: f }); }
      zon('bord_jag', 6, mitt + 2, W - 12, fy1 - mitt - 2, () => lagg(DV.vald), { ljud: null });
    }
  }
  if (D.mot.bord.length === 0 && D.jag.bord.length === 0 && D.tur <= 2) skriv(T(['The board is empty', 'Bordet är tomt']), W / 2, mitt - 12, { align: 'c', color: PAL.filt0 });

  // din rad: liv, energi och Avsluta tur
  {
    const sk = skakar('h_jag', t);
    rect(3 + sk, by, W - 6, 22, PAL.kontur); rect(4 + sk, by + 1, W - 8, 20, PAL.plo3);
    hjarta(8 + sk, by + 3, D.jag.liv, D.jag.max);
    DV.hjalte.jag = { x: 22, y: by + 10 };
    const ex = 42;
    for (let i = 0; i < MAX_ENERGI; i++) {
      const x = ex + i * 8, finns = i < D.jag.maxEnergi, full = i < D.jag.energi;
      rect(x, by + 6, 7, 9, PAL.kontur); rect(x + 1, by + 7, 5, 7, !finns ? PAL.plo4 : full ? PAL.bla1 : PAL.plo2);
      if (full) px(x + 2, by + 8, PAL.bla0);
    }
    skriv(`${D.jag.energi}/${D.jag.maxEnergi}`, ex + MAX_ENERGI * 8 + 2, by + 7, { color: PAL.bla0 });
  }
  const kw = Math.max(56, textW(T(['End turn', 'Avsluta tur'])) + 10), inget = minTur && !D.jag.hand.some((id) => kanSpela(D, 'jag', id)) && !D.jag.bord.some((k) => kanAnfalla(D, 'jag', k.uid));
  if (minTur) {
    knapp('duell_klar', W - kw - 5, by + 1, kw, 20, T(['End turn', 'Avsluta tur']), () => {
      DV.vald = null; DV.anf = null; const ev = slutaTur(D); DV.nasta = 0; spelaUpp(ev);
      DV.banner = { text: T(['{0}\'s turn', '{0}s tur'], DV.mot.namn), t0: t }; H.ljud?.('flip'); H.guide?.('klar');
    }, { farg: inget ? 'gul' : 'papp', ljud: null });
    if (inget && !DV.coach) { const f = Math.floor(t * 3) % 2 ? PAL.gul0 : PAL.gul2; rect(W - kw - 7, by - 1, kw + 4, 1, f); rect(W - kw - 7, by + 22, kw + 4, 1, f); }
    knapp('duell_regler', W - kw - 27, by + 1, 20, 20, '?', () => H.regler?.(), { farg: 'plo' });
  }

  // handen
  rect(0, hy - 4, W, bot - hy + 4 + V.bot, PAL.plo4); rect(0, hy - 4, W, 1, PAL.plo1);
  const hand = D.jag.hand, n = hand.length, handPos = {};
  const hsteg = Math.min(KB + 3, Math.floor((W - 12 - KB) / Math.max(1, n - 1)));
  const hx0 = Math.round((W - ((n - 1) * hsteg + KB)) / 2);
  hand.forEach((id, i) => {
    const x = hx0 + i * hsteg, vald = DV.vald === id, kan = minTur && kanSpela(D, 'jag', id);
    const y = hy - (vald ? 8 : kan ? 2 : 0);
    bild(GR.kortBild(id), x, y);
    handPos[id] = { x, y };
    if (!kan) { g.globalAlpha = 0.4; rect(x, y, KB, KH, PAL.plo4); g.globalAlpha = 1; }
    if (vald) { rect(x - 1, y - 1, KB + 2, 1, PAL.gul0); rect(x - 1, y + KH, KB + 2, 1, PAL.gul0); rect(x - 1, y, 1, KH, PAL.gul0); rect(x + KB, y, 1, KH, PAL.gul0); }
    zon('hand' + i, x, y, i === n - 1 ? KB : Math.min(hsteg, KB), KH, () => {
      if (D.laget !== 'spel') return;
      DV.info = { id }; DV.anf = null;
      if (vald && kan) { lagg(id); return; }
      DV.vald = vald ? null : id; H.guide?.('valt');
      if (!vald && !kan && minTur) medd(D.jag.bord.length >= MAX_BORD ? T(['Your side is full (4 cards).', 'Din sida är full (4 kort).']) : T(['Costs {0} energy. You have {1}.', 'Kostar {0} energi. Du har {1}.'], KORT[id].kost, D.jag.energi));
    }, { ljud: 'tap' });
  });

  // raden som förklarar: lärduellens steg, ett meddelande, det valda kortet eller vad man kan göra nu
  const coach = DV.coach && minTur ? coachSteg(D) : null;
  const ruta = (text, farg = PAL.vit1, bak = PAL.plo4) => { rect(4, iy, W - 8, 38, PAL.kontur); rect(5, iy + 1, W - 10, 36, bak); stycke(text, 8, iy + 3, W - 16, { color: farg }); };
  if (coach) {
    rect(4, iy, W - 8, 38, PAL.kontur); rect(5, iy + 1, W - 10, 36, PAL.vit1); rect(5, iy + 1, W - 10, 1, PAL.gul1);
    stycke(coach.text, 8, iy + 3, W - 16, { color: PAL.ink });
    const puls = Math.floor(t * 4) % 2 ? PAL.gul0 : PAL.gul2;
    const m = coach.mal === 'kort' ? { ...handPos[coach.id], w: KB, h: KH } : coach.mal === 'klar' ? { x: W - kw - 5, y: by + 1, w: kw, h: 20 }
      : coach.mal === 'bord' ? { x: 6, y: radY.jag, w: W - 12, h: TH } : coach.mal === 'token' ? { x: DV.pos[coach.uid].x - TW / 2, y: radY.jag, w: TW, h: TH }
        : coach.mal === 'hjalte' ? { x: 3, y: top + 2, w: W - 6, h: 26 } : null;
    if (m && m.x != null) { const { w, h } = m; rect(m.x - 3, m.y - 3, w + 6, 2, puls); rect(m.x - 3, m.y + h + 1, w + 6, 2, puls); rect(m.x - 3, m.y - 1, 2, h + 2, puls); rect(m.x + w + 1, m.y - 1, 2, h + 2, puls); }
  } else if (DV.medd && t - DV.medd.t0 < 2.2) ruta(DV.medd.text, PAL.gul0);
  else if (DV.info != null || DV.vald != null) {
    const inf = DV.vald != null ? { id: DV.vald } : DV.info, c = KORT[inf.id], f = FORMER[c.form];
    const k = inf.uid != null ? D[inf.s]?.bord.find((x) => x.uid === inf.uid) : null, st = statsAv(c.id);
    rect(4, iy, W - 8, 38, PAL.kontur); rect(5, iy + 1, W - 10, 36, PAL.plo4);
    skriv(c.namn, 8, iy + 3, { color: PAL.gul0 });
    const a = k ? anfall(D, inf.s, k) : st.atk, l = k ? k.liv : st.liv;
    skriv(T(['{0} atk · {1} life', '{0} anf · {1} liv'], a, l) + (k ? '' : ' · ' + T(['cost {0}', 'kostar {0}'], c.kost)), W - 8, iy + 3, { align: 'r', color: PAL.vit1 });
    stycke(T(f.namn) + ': ' + T(f.text), 8, iy + 13, W - 16, { color: PAL.vit1 });
  } else if (minTur) {
    ruta(D.jag.hand.some((id) => kanSpela(D, 'jag', id)) ? T(['Your turn. Tap a card in your hand to play it.', 'Din tur. Tryck på ett kort på handen för att lägga ut det.'])
      : D.jag.bord.some((k) => kanAnfalla(D, 'jag', k.uid)) ? T(['Tap one of your cards, then what it should attack.', 'Tryck på ett av dina kort och sedan på det som ska anfallas.'])
        : T(['Nothing more to do. Tap End turn.', 'Inget mer att göra. Tryck på Avsluta tur.']));
  } else if (D.laget === 'spel') ruta(T(['{0} is playing …', '{0} spelar …'], DV.mot.namn), PAL.vit1);

  // motståndarens nya kort visas stort en stund
  if (DV.visas && t - DV.visas.t0 < 1.0) {
    const x = Math.round(W / 2 - KB / 2), y = Math.round(mitt - KH / 2);
    rect(x - 3, y - 3, KB + 6, KH + 6, PAL.kontur); bild(GR.kortBild(DV.visas.id), x, y);
  }
  // siffror som flyger upp
  for (const f of DV.fx) {
    if (f.typ !== 'tal' || t < f.t0) continue;
    const a = (t - f.t0) / 0.9; if (a > 1) continue;
    skriv(f.s, f.x, f.y - Math.round(a * 12), { align: 'c', color: f.farg, outline: PAL.kontur, scale: f.stor ? 2 : 1 });
  }
  // banderollen: vems tur det är, och slutet
  if (DV.banner && (DV.banner.t0 < 0 ? (DV.banner.t0 = t, true) : t - DV.banner.t0 < 1.1)) {
    const w = textW(DV.banner.text, 2) + 20, x = Math.round(W / 2 - w / 2), y = mitt - 12;
    platta(x, y, w, 24, 'gul'); skriv(DV.banner.text, W / 2, y + 4, { align: 'c', color: PAL.ink, scale: 2 });
  }
  if (D.laget === 'slut' && DV.slutT && t >= DV.slutT) {
    const vann = D.resultat?.vann, txt = vann ? T(['You won!', 'Du vann!']) : D.resultat?.oavgjort ? T(['A draw', 'Oavgjort']) : T(['You lost', 'Du förlorade']);
    const w = textW(txt, 2) + 20, x = Math.round(W / 2 - w / 2), y = mitt - 12;
    platta(x, y, w, 24, vann ? 'gul' : 'plo'); skriv(txt, W / 2, y + 4, { align: 'c', color: vann ? PAL.ink : PAL.vit, scale: 2 });
    if (!DV.slutKallad && t - DV.slutT > 1.6) { DV.slutKallad = true; H.slut?.(); }
  }
}

function lagg(id) {
  const D = DV.D;
  if (!kanSpela(D, 'jag', id)) { H.ljud?.('close'); return; }
  spelaUpp(spela(D, 'jag', id)); DV.vald = null; DV.info = null; H.guide?.('lagt');
}

// lärduellen: vad spelaren ska göra just nu
function coachSteg(D) {
  if (DV.anf != null) return { text: T(['Now tap what to attack. Hit the opponent\'s hero to bring its life down!', 'Tryck nu på det som ska anfallas. Träffa motståndarens hjälte så sjunker livet!']), mal: 'hjalte' };
  if (DV.vald != null && kanSpela(D, 'jag', DV.vald)) return { text: T(['Tap your side of the board to play the card.', 'Tryck på din sida av bordet för att lägga ut kortet.']), mal: 'bord' };
  const kan = D.jag.hand.filter((id) => kanSpela(D, 'jag', id));
  if (kan.length) {
    const id = kan.sort((a, b) => KORT[b].kost - KORT[a].kost || statsAv(b).atk - statsAv(a).atk)[0];
    return { text: D.tur <= 1 ? T(['You have 1 energy. Tap a card that costs 1.', 'Du har 1 energi. Tryck på ett kort som kostar 1.']) : T(['You get 1 more energy every turn. Tap a card to play.', 'Du får 1 energi till varje tur. Tryck på ett kort att lägga ut.']), mal: 'kort', id };
  }
  const redo = D.jag.bord.find((k) => kanAnfalla(D, 'jag', k.uid));
  if (redo && DV.pos[redo.uid]) return { text: T(['Your card is ready. Tap it to attack.', 'Ditt kort är redo. Tryck på det för att anfalla.']), mal: 'token', uid: redo.uid };
  return { text: D.jag.bord.length ? T(['Tap End turn. Cards you played can attack next turn.', 'Tryck på Avsluta tur. Korten du lade ut kan anfalla nästa tur.']) : T(['Tap End turn.', 'Tryck på Avsluta tur.']), mal: 'klar' };
}

// ett hjärta med livet
function hjarta(x, y, liv, max) {
  bild(GR.ikon('hjarta'), x, y);
  skriv(String(Math.max(0, liv)), x + 14, y + 2, { color: liv <= max / 3 ? PAL.rod0 : PAL.vit, shadow: PAL.kontur });
}

// ett kort på bordet: varelsen i en ram med anfall och liv
function token(k, x, y, s, t, o = {}) {
  const c = KORT[k.id], st = statsAv(k.id), ramp = (stilAv(c) || ELEMENT[c.e]).ramp, f = c.form;
  const vakt = f === 'bjorn' && !k.smyg;
  if (k.smyg && !o.spok) g.globalAlpha = 0.6;
  if (o.vald) rect(x - 3, y - 3, TW + 6, TH + 6, PAL.gul0);
  else if (o.mal) rect(x - 3, y - 3, TW + 6, TH + 6, Math.floor(t * 4) % 2 ? PAL.rod1 : PAL.gul0);
  else if (o.valbar) rect(x - 2, y - 2, TW + 4, TH + 4, Math.floor(t * 3) % 2 ? PAL.filt0 : PAL.filt4);
  rect(x, y, TW, TH, PAL.kontur);
  rect(x + 1, y + 1, TW - 2, TH - 2, vakt ? PAL.gul2 : ramp[2]);
  rect(x + 1, y + 1, TW - 2, 1, vakt ? PAL.gul0 : ramp[1]);
  const wx = x + (vakt ? 3 : 2), wy = y + (vakt ? 3 : 2), ww = TW - (vakt ? 6 : 4), wh = 34 - (vakt ? 1 : 0);
  rect(wx, wy, ww, wh, ramp[4]);
  const v = GR.varelse(k.id);
  g.save(); g.beginPath(); g.rect(wx, wy, ww, wh); g.clip();
  bild(v, Math.round(wx + ww / 2 - v.width / 2), wy + wh - v.height);
  g.restore();
  if (k.skold) { rect(x - 1, y - 1, TW + 2, 1, PAL.bla0); rect(x - 1, y + TH, TW + 2, 1, PAL.bla0); rect(x - 1, y, 1, TH, PAL.bla0); rect(x + TW, y, 1, TH, PAL.bla0); }
  bild(GR.elementIkon(c.e), x + TW / 2 - 4, y + 38);
  // anfall och liv
  const a = DV.D ? anfall(DV.D, s, k) : k.atk;
  ruta(x + 1, y + 37, a, PAL.ora2, a > st.atk ? PAL.filt0 : PAL.vit);
  ruta(x + TW - 14, y + 37, Math.max(0, k.liv), PAL.rod2, k.liv < k.max ? PAL.rod0 : PAL.vit);
  if (!k.redo && s === 'jag' && DV.D?.vem === 'jag' && !o.spok) skriv('z', x + TW - 6, y + 3, { color: PAL.vit1, shadow: PAL.kontur });
  g.globalAlpha = 1;
}
function ruta(x, y, n, bak, farg) {
  rect(x, y, 13, 12, PAL.kontur); rect(x + 1, y + 1, 11, 10, bak);
  skriv(String(n), x + 7, y + 2, { align: 'c', color: farg, shadow: PAL.kontur });
}
