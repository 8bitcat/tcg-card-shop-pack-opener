// TCG Card Shop – kortgrafiken i Drömgården-stilen, allt ritat i kod med window.ARK (kit.js).
// Platta ytor, ramp med 3–4 toner, ljus uppifrån vänster, sel-out-kontur (ARK.Pix.kontur), varma färger.
// En bildpunkt = en canvaspixel. Inget skalas här; allt cachas första gången det ritas.
//
//   kortBild(id)        48×64 kortets framsida          svep(g, x, y, t)  skimmersvep över ett kort på x,y
//   baksida(holo)       48×64 kortets baksida           silhuett(id)      48×64 kort man inte har
//   varelse(id)         varelsen ensam (≤ 40×30)        paket(e, rivet)   32×44 boosterpaket
//   lada(e)             36×24 grossistens kartong       ikon(namn)        12×12   elementIkon(e) 8×8
import { KORT, ELEMENT, KROPP, SALLSYNT, GLANSER, TEMAN, EXP, maskot, stilAv, statsAv, FORMER } from './kort.js';
import { text, textW } from './font.js';
import { T } from './sprak.js';

const A = () => window.ARK;
const H = (s) => (typeof s === 'number' ? s : parseInt(String(s).slice(1), 16));
const R = (a) => a.map(H);
const cache = new Map();
const minns = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
const duk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; };

// konceptets palett
// kortens rygg och natthimmel i Drömgårdens lila ramp (Carl 2026-12-19: Drömgården-grafiken), inte konceptets plommon
const PLOMMON = '#3a2058', MALVA = '#7a4ca8', GRADDE = '#f6e6cf', GULD = '#f2b33d', ORANGE = '#d9643a', VIT = '#fff8ec';

// ---------- skissen: material per pixel, skuggning efter siluetten, sedan sel-out ----------
// M(ramp, {flat, z}) ger ett material. Ramp = [ljus, bas, skugga, mörk]. Platta material (ögon, mönster) får ramp[0].
// Ljust på siluettens över- och vänsterkant, skugga på under- och högerkant, och skugga där en del som ligger
// framför (högre z) möter en del bakom – så att huvud och ben lossnar från kroppen.
function Skiss(w, h) {
  const mat = new Int16Array(w * h), mats = [null];
  const S = {
    w, h,
    M(ramp, o = {}) { mats.push({ r: R(ramp), flat: !!o.flat, z: o.z ?? mats.length }); return mats.length - 1; },
    z: (m) => mats[m].z,
    px(x, y, m) { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= w || y >= h) return; mat[y * w + x] = m; },
    get(x, y) { return x < 0 || y < 0 || x >= w || y >= h ? 0 : mat[y * w + x]; },
    rect(x, y, rw, rh, m) { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) S.px(x + i, y + j, m); },
    ell(cx, cy, rx, ry, m) {
      for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1.0) S.px(x, y, m);
      }
    },
    line(x0, y0, x1, y1, m, th = 1) {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1, o = Math.floor((th - 1) / 2);
      for (let i = 0; i <= n; i++) S.rect(Math.round(x0 + (x1 - x0) * i / n) - o, Math.round(y0 + (y1 - y0) * i / n) - o, th, th, m);
    },
    poly(pts, m) {
      let y0 = Infinity, y1 = -Infinity;
      for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
      for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
        const yc = y + 0.5, xs = [];
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i], b = pts[(i + 1) % pts.length];
          if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
        }
        xs.sort((p, q) => p - q);
        for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) S.px(x, y, m);
      }
    },
    // en tjock linje som smalnar av: pts = [[x, y, radie], …]
    taper(pts, m) {
      for (let i = 0; i + 1 < pts.length; i++) {
        const [ax, ay, ar] = pts[i], [bx, by, br] = pts[i + 1], n = Math.max(2, Math.ceil(Math.hypot(bx - ax, by - ay) * 2));
        for (let k = 0; k <= n; k++) { const t = k / n, r = ar + (br - ar) * t; S.ell(ax + (bx - ax) * t, ay + (by - ay) * t, Math.max(0.6, r), Math.max(0.6, r), m); }
      }
    },
    render(kontur = true) {
      const P = A().Pix(w, h), fast = (x, y) => S.get(x, y) !== 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const m = mat[y * w + x];
        if (!m) continue;
        const M = mats[m];
        if (M.flat) { P.px(x, y, M.r[0]); continue; }
        const up = fast(x, y - 1), lf = fast(x - 1, y), dn = fast(x, y + 1), rt = fast(x + 1, y);
        let t = 1;
        if (!dn || !rt) t = 2;
        if (!dn && !rt && M.r.length > 3) t = 3;
        if (!up || (!lf && dn)) t = 0;
        if (t === 1) {
          for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
            const n = S.get(x + dx, y + dy);
            if (n && n !== m && !mats[n].flat && mats[n].z > M.z) { t = 2; break; }
          }
        }
        P.px(x, y, M.r[Math.min(t, M.r.length - 1)]);
      }
      if (kontur) P.kontur();
      return P;
    },
  };
  return S;
}

// ---------- varelsernas färger per element ----------
const VF = [
  { kropp: ['#ffb070', '#f07c42', '#c8522c', '#8a3426'], mage: ['#fff2c4', '#fcd890', '#e0a85c', '#a87038'], dek: ['#fff4a8', '#f8c848', '#f08a38', '#c0502a'], ram: ['#e8a070', '#c8603a', '#94402c', '#6a2c22'] },
  { kropp: ['#b8e8c0', '#74c08a', '#4a9068', '#30644c'], mage: ['#f4e4b0', '#e2c888', '#c09c60', '#8a6c40'], dek: ['#d6ec8a', '#9ccc5a', '#5c963e', '#2e5a28'], ram: ['#80b494', '#548a6c', '#3c6a52', '#2a4c3c'] },
  { kropp: ['#dce4f2', '#a4b4d4', '#7286ac', '#4c5a80'], mage: ['#fff8ec', '#f0e4cc', '#d0c4ac', '#a09480'], dek: ['#fff4a8', '#f6d050', '#d8a030', '#a87020'], ram: ['#a8b4cc', '#7c8aa8', '#58668a', '#3e4864'] },
  { kropp: ['#c8f6f4', '#7cdcdc', '#48aab8', '#2e7488'], mage: ['#fff8ec', '#e0f8f4', '#a8dcd8', '#6aa8b0'], dek: ['#e0fcff', '#a8ecf0', '#5cc0d0', '#2e7a9e'], ram: ['#6cbcc8', '#4092a8', '#2c6a84', '#1e4860'] },
  { kropp: ['#c0a8dc', '#8868ac', '#5e4684', '#3c2c58'], mage: ['#e8d8f2', '#c4acdc', '#9a7cbc', '#6c5090'], dek: ['#eed4fa', '#b892dc', '#8460aa', '#54356e'], ram: ['#9c80bc', '#6c5090', '#4c3870', '#32244c'] },
];
const ORANGEN = ['#ffd890', '#f6a848', '#d0782a', '#9a5420'];   // näbbar och klor
const MORK = '#2a1a26';

// ett varelseritverk: en skiss 40×30 med materialen klara
function verk(e, vf = null) {
  const S = Skiss(40, 30), F = vf || VF[e];
  const m = {
    fjarr: S.M(F.ram.slice(1).concat([F.ram[3]]), { z: 1 }),       // ben och vingar längst bort
    bak: S.M(F.dek, { z: 2 }),                                      // fenor och vingar bakom kroppen
    svans: S.M(F.kropp, { z: 2 }),                                  // rävens svansar (tre lager så att de lossnar)
    svans2: S.M(F.kropp, { z: 3 }),
    svans3: S.M(F.kropp, { z: 4 }),
    bakFjarr: S.M([F.dek[1], F.dek[2], F.dek[3], F.dek[3]], { z: 1 }),
    kropp: S.M(F.kropp, { z: 5 }),
    mage: S.M(F.mage, { z: 5 }),
    fram: S.M(F.kropp, { z: 8 }),                                   // huvud och närmaste ben
    framMage: S.M(F.mage, { z: 8 }),
    dek: S.M(F.dek, { z: 9 }),
    dekPlatt: S.M([F.dek[1]], { flat: true }),
    dekLjus: S.M([F.dek[0]], { flat: true }),
    dekMork: S.M([F.dek[3]], { flat: true }),
    orange: S.M(ORANGEN, { z: 9 }),
    orangePlatt: S.M([ORANGEN[1]], { flat: true }),
    oga: S.M([e === 4 ? '#fff0a0' : MORK], { flat: true }),
    glimt: S.M([e === 4 ? '#ffffff' : '#ffffff'], { flat: true }),
    mun: S.M([F.kropp[3]], { flat: true }),
    morkPlatt: S.M([F.kropp[2]], { flat: true }),
    ljusPlatt: S.M([F.mage[0]], { flat: true }),
    kind: S.M(['#f592a0'], { flat: true }),
    gem: S.M(['#fff0a0'], { flat: true }),
    gemMork: S.M([GULD], { flat: true }),
    tra: S.M(['#c98e52', '#a46a3a', '#7c4a2a', '#56321e'], { z: 3 }),
    rosa: S.M(['#f592b8'], { flat: true }),
    vit: S.M([VIT], { flat: true }),
  };
  return { S, m, e };
}
// ögat: 2×2 mörkt med vit glimt (skuggan: lysande gult). arg = en mörk ögonbrynslinje över (steg 3)
function oga({ S, m, e }, x, y, arg = 0) {
  S.rect(x, y, 2, 2, m.oga);
  S.px(x, y, m.glimt);
  if (e === 4) S.px(x + 1, y + 1, m.dekMork);
  if (arg) S.line(x - 1 + (arg < 0 ? 1 : 0), y - 1 - (arg < 0 ? 0 : 1), x + 2, y - 1 + (arg < 0 ? -1 : 0), m.mun);
}

// ---------- elementets drag: eld, blad, blixt, fenor, dimma ----------
function flamma({ S, m }, x, y, s = 1) {
  if (s <= 1) { S.ell(x, y, 1.6, 2, m.dek); S.px(x, y - 2, m.dek); S.px(x - 1, y - 3, m.dek); S.px(x, y, m.dekLjus); return; }
  S.ell(x, y, 2.4, 2.8, m.dek); S.poly([[x - 2, y - 1], [x - 1, y - 6], [x + 1, y - 3], [x + 2, y - 5], [x + 2.5, y]], m.dek);
  S.px(x, y, m.dekLjus); S.px(x, y - 1, m.dekLjus); S.px(x - 1, y, m.dekLjus);
}
function blad({ S, m }, x, y, vand = 1) {
  S.ell(x, y, 2.2, 1.3, m.dek); S.px(x + 2 * vand, y - 1, m.dek); S.px(x - 1 * vand, y, m.dekMork); S.px(x - 2 * vand, y + 1, m.dekMork);
}
function tuss({ S, m }, x, y) { S.ell(x, y, 2, 1.4, m.dek); S.px(x - 1, y - 1, m.dekLjus); }
function blixt({ S, m }, x, y, l = 5) {   // liten blixt nedåt
  S.line(x, y, x - 1, y + Math.floor(l / 2), m.dekPlatt); S.line(x - 1, y + Math.floor(l / 2), x + 1, y + Math.floor(l / 2), m.dekPlatt); S.line(x + 1, y + Math.floor(l / 2), x, y + l, m.dekPlatt);
}
function tofs({ S, m }, x, y) { S.poly([[x - 2, y + 2], [x - 1, y - 3], [x, y], [x + 1, y - 4], [x + 2, y + 2]], m.dek); }
function fena({ S, m }, x, y, s = 3) { S.poly([[x - s, y + 1], [x - 1, y - s - 1], [x + s, y + 1]], m.dek); S.px(x - 1, y - s, m.dekLjus); }
function bubbla({ S, m }, x, y, r = 1) {
  if (r <= 1) { S.px(x, y, m.dekLjus); S.px(x + 1, y - 1, m.vit); return; }
  S.px(x - 1, y, m.dekLjus); S.px(x + 1, y, m.dekLjus); S.px(x, y - 1, m.dekLjus); S.px(x, y + 1, m.dekLjus); S.px(x - 1, y - 1, m.vit);
}
function dimma({ S, m }, x, y, l = 5, dir = -1) {
  for (let i = 0; i < l; i++) { const yy = y + Math.round(Math.sin(i * 1.3) * 1.2); S.px(x + i * dir, yy, i % 2 ? m.dekPlatt : m.dekLjus); if (i < 2) S.px(x + i * dir, yy + 1, m.dekPlatt); }
}
function mane({ S, m }, x, y) { S.poly([[x - 2, y + 1], [x - 1, y - 2], [x + 1, y - 2], [x + 2, y + 1]], m.dekPlatt); S.px(x - 1, y - 2, m.dekLjus); S.px(x + 1, y - 1, m.dekLjus); }

// varje element: vad som sätts på svans, rygg, huvud och kropp
function element(v, a, steg) {
  const { S, m, e } = v;
  if (e === 0) {          // eld: flamma på svansen, små lågor längs ryggen i steg 2–3
    if (a.svans) flamma(v, a.svans[0], a.svans[1], steg >= 2 ? 2 : 1);
    for (const extra of a.svansar || []) flamma(v, extra[0], extra[1], 2);
    if (steg >= 2) for (const [x, y] of a.rygg || []) { S.px(x, y - 1, m.dek); S.px(x, y - 2, m.dekLjus); S.px(x + 1, y - 1, m.dek); }
    if (steg === 3 && a.top) flamma(v, a.top[0], a.top[1], 1);
  } else if (e === 1) {   // mossa: mosstussar på ryggen, blad på svansen, en blomma på huvudet
    for (const [x, y] of a.rygg || []) tuss(v, x, y);
    if (a.svans) blad(v, a.svans[0], a.svans[1], -1);
    for (const extra of a.svansar || []) blad(v, extra[0], extra[1], -1);
    if (a.top && steg >= 2) { const [x, y] = a.top; S.px(x, y, m.rosa); S.px(x - 1, y + 1, m.rosa); S.px(x + 1, y + 1, m.rosa); S.px(x, y + 2, m.rosa); S.px(x, y + 1, m.gem); }
    else if (a.top) blad(v, a.top[0], a.top[1] + 1, 1);
  } else if (e === 2) {   // storm: fjädertofs på huvudet och blixtmönster på kroppen
    if (a.top) tofs(v, a.top[0], a.top[1] + 1);
    if (a.mitt) blixt(v, a.mitt[0], a.mitt[1] - 2, steg >= 2 ? 5 : 3);
    if (a.svans && steg >= 2) { const [x, y] = a.svans; S.px(x, y, m.dekPlatt); S.px(x - 1, y - 1, m.dekPlatt); S.px(x - 2, y - 1, m.dekLjus); }
    for (const extra of a.svansar || []) { S.px(extra[0], extra[1], m.dekPlatt); S.px(extra[0] - 1, extra[1] + 1, m.dekLjus); }
  } else if (e === 3) {   // tidvatten: fenor på ryggen och bubblor
    const r = a.rygg || [];
    r.forEach(([x, y], i) => { if (i % 2 === 0 || r.length < 3) fena(v, x, y, steg >= 2 ? 3 : 2); });
    if (a.top) { bubbla(v, a.top[0] + 4, a.top[1] - 1, 2); bubbla(v, a.top[0] + 7, a.top[1] + 3, 1); }
    if (a.svans) fena(v, a.svans[0] + 1, a.svans[1] + 1, 2);
  } else {                // skugga: dimslingor från svansen och en månskära på pannan
    if (a.svans) dimma(v, a.svans[0], a.svans[1], steg + 3, -1);
    for (const extra of a.svansar || []) dimma(v, extra[0], extra[1], 4, -1);
    if (a.panna) { const [x, y] = a.panna; S.px(x, y, m.dekLjus); S.px(x + 1, y + 1, m.dekLjus); S.px(x, y + 2, m.dekLjus); }
    if (steg >= 2) for (const [x, y] of (a.rygg || []).slice(0, 2)) { S.px(x, y - 1, m.dekPlatt); S.px(x + 1, y - 2, m.dekLjus); }
  }
}

// ---------- kropparna: ödla, björn, uggla, mal, räv – steg 1 till 3, vända åt höger ----------
const KROPPAR = {
  odla: [
    (v) => { // salamander
      const { S, m } = v;
      S.taper([[6, 22, 1], [9, 24, 1.4], [13, 25, 2]], m.kropp);
      S.rect(13, 26, 2, 2, m.fjarr); S.rect(21, 26, 2, 2, m.fjarr);
      S.ell(18, 24, 6.5, 3.2, m.kropp);
      S.rect(15, 26, 2, 2, m.fram); S.rect(23, 26, 2, 2, m.fram);
      S.ell(18, 26, 4, 0.9, m.mage);
      S.ell(26, 20.5, 5, 4.2, m.fram);
      S.ell(27, 23, 3, 1, m.framMage);
      oga(v, 27, 19); S.px(30, 21, m.kind);
      S.line(29, 23, 30, 23, m.mun);
      for (const x of [14, 17, 20]) S.px(x, 23, m.morkPlatt);
      return { svans: [5, 21], rygg: [[16, 21], [19, 21]], top: [26, 16], mitt: [18, 24], panna: [25, 17] };
    },
    (v) => { // ödla
      const { S, m } = v;
      S.taper([[3, 14, 0.8], [3, 18, 1.2], [6, 22, 1.7], [11, 23, 2.4]], m.kropp);
      S.rect(13, 24, 2, 4, m.fjarr); S.rect(22, 24, 2, 4, m.fjarr);
      S.ell(18, 21.5, 8, 4, m.kropp);
      S.ell(18, 24, 6, 1.4, m.mage);
      S.line(16, 23, 15, 27, m.fram, 2); S.line(24, 23, 25, 27, m.fram, 2);
      S.rect(14, 27, 3, 1, m.fram); S.rect(25, 27, 3, 1, m.fram);
      S.taper([[24, 20, 3], [27, 17, 2.8]], m.kropp);
      S.ell(30, 15.5, 5, 3.8, m.fram);
      S.ell(34, 16.5, 3, 2.4, m.fram);
      S.ell(32, 18.5, 4, 1, m.framMage);
      oga(v, 30, 13); S.line(33, 18, 36, 18, m.mun);
      for (const x of [13, 16, 19, 22]) S.px(x, 19, m.morkPlatt);
      return { svans: [3, 13], rygg: [[13, 18], [17, 17], [21, 17]], top: [29, 11], mitt: [18, 21], panna: [29, 12] };
    },
    (v) => { // drake
      const { S, m } = v;
      S.poly([[19, 15], [18, 5], [21, 7], [24, 2], [26, 6], [25, 13]], m.bakFjarr);        // bortre vingen
      S.taper([[2, 20, 0.8], [3, 24, 1.3], [7, 26, 2], [12, 25, 3]], m.kropp);
      S.rect(14, 23, 3, 5, m.fjarr); S.rect(24, 23, 3, 5, m.fjarr);
      S.ell(19, 20.5, 8, 5.5, m.kropp);
      S.ell(20, 23.5, 6, 2, m.mage);
      S.rect(16, 23, 4, 5, m.fram); S.rect(26, 22, 3, 6, m.fram);
      S.rect(15, 27, 5, 1, m.fram); S.rect(26, 27, 4, 1, m.fram);
      S.taper([[25, 17, 3.2], [28, 12, 2.6], [30, 9, 2.4]], m.kropp);
      S.line(27, 15, 29, 11, m.mage, 2);
      S.ell(32, 8, 4.6, 3.4, m.fram);
      S.ell(36, 9.5, 2.8, 2, m.fram);
      S.line(29, 5, 27, 1, m.framMage); S.line(32, 5, 32, 1, m.framMage);
      S.ell(34, 11, 3, 0.9, m.framMage);
      oga(v, 32, 7, 1); S.px(38, 9, m.mun); S.line(34, 11, 37, 11, m.mun);
      S.poly([[13, 16], [3, 4], [8, 6], [10, 1], [15, 7], [19, 3], [21, 15]], m.bak);    // närmaste vingen
      S.line(13, 15, 4, 5, m.morkPlatt); S.line(15, 13, 10, 2, m.morkPlatt); S.line(18, 13, 19, 4, m.morkPlatt);
      return { svans: [2, 19], rygg: [[22, 15], [25, 14]], top: [31, 4], mitt: [19, 21], panna: [31, 5] };
    },
  ],
  bjorn: [
    (v) => { // unge, framifrån
      const { S, m } = v;
      S.ell(14, 22, 2, 3, m.fjarr); S.ell(26, 22, 2, 3, m.fjarr);
      S.ell(20, 23, 6, 5, m.kropp);
      S.ell(20, 24.5, 3.5, 3, m.mage);
      S.ell(16, 27, 2.6, 1.4, m.fram); S.ell(24, 27, 2.6, 1.4, m.fram);
      S.ell(14, 9.5, 2.6, 2.6, m.fram); S.ell(26, 9.5, 2.6, 2.6, m.fram);
      S.px(14, 9, m.ljusPlatt); S.px(26, 9, m.ljusPlatt);
      S.ell(20, 14.5, 7, 5.5, m.fram);
      S.ell(20, 17, 3.2, 2.2, m.framMage);
      S.rect(19, 15, 2, 1, m.mun); S.px(20, 16, m.mun); S.line(19, 18, 21, 18, m.mun);
      oga(v, 16, 13); oga(v, 23, 13); S.px(15, 16, m.kind); S.px(25, 16, m.kind);
      return { svans: null, rygg: [[14, 19], [26, 19]], top: [20, 8], mitt: [20, 22], panna: [19, 10] };
    },
    (v) => { // björn på fyra ben
      const { S, m } = v;
      S.rect(11, 22, 3, 6, m.fjarr); S.rect(24, 22, 3, 6, m.fjarr);
      S.ell(8, 17, 1.6, 1.6, m.kropp);
      S.ell(17, 19.5, 9.5, 6, m.kropp);
      S.ell(23, 16.5, 5, 4, m.kropp);
      S.ell(17, 23.5, 6, 1.6, m.mage);
      S.rect(13, 22, 4, 6, m.fram); S.rect(26, 21, 4, 7, m.fram);
      S.ell(29, 12.8, 2, 2, m.fram);
      S.ell(31, 17.5, 5, 4.5, m.fram);
      S.ell(35, 19.5, 3, 2.2, m.framMage);
      S.rect(37, 18, 2, 1, m.mun); S.line(35, 21, 37, 21, m.mun);
      oga(v, 31, 15);
      return { svans: [7, 16], rygg: [[13, 14], [18, 13], [23, 12]], top: [29, 11], mitt: [17, 19], panna: [30, 13] };
    },
    (v) => { // ursa, stående framifrån
      const { S, m } = v;
      S.rect(13, 24, 5, 5, m.fjarr); S.rect(22, 24, 5, 5, m.fjarr);
      S.ell(20, 18.5, 10, 9, m.kropp);
      S.ell(20, 21, 6, 5.5, m.mage);
      for (const [x, y] of [[18, 18], [22, 20], [19, 23]]) S.px(x, y, m.morkPlatt);
      S.taper([[11, 13, 3], [8, 18, 3], [7, 23, 2.6]], m.fram);
      S.taper([[29, 13, 3], [32, 18, 3], [33, 23, 2.6]], m.fram);
      for (const x of [5, 7, 9]) S.px(x, 26, m.vit);
      for (const x of [31, 33, 35]) S.px(x, 26, m.vit);
      S.rect(12, 27, 6, 2, m.fram); S.rect(22, 27, 6, 2, m.fram);
      S.ell(15, 3.5, 2.2, 2.2, m.fram); S.ell(25, 3.5, 2.2, 2.2, m.fram);
      S.ell(20, 8, 6, 5, m.fram);
      S.ell(20, 10.5, 3, 2, m.framMage);
      S.rect(19, 9, 2, 1, m.mun); S.line(19, 12, 21, 12, m.mun);
      oga(v, 16, 6, 1); oga(v, 23, 6, -1);
      return { svans: null, rygg: [[11, 11], [15, 10], [25, 10], [29, 11]], top: [20, 1], mitt: [20, 19], panna: [19, 4] };
    },
  ],
  uggla: [
    (v) => { // ugglunge, en rund boll
      const { S, m } = v;
      S.poly([[14, 14], [13, 9], [17, 13]], m.kropp); S.poly([[26, 14], [27, 9], [23, 13]], m.kropp);
      S.ell(20, 20.5, 7.5, 7, m.kropp);
      S.ell(13.5, 22, 2, 3.4, m.fram); S.ell(26.5, 22, 2, 3.4, m.fram);
      S.ell(17, 19, 3, 3, m.mage); S.ell(23, 19, 3, 3, m.mage);
      oga(v, 16, 18); oga(v, 22, 18);
      S.px(20, 21, m.orangePlatt); S.px(20, 22, m.orangePlatt);
      for (const [x, y] of [[18, 25], [21, 25], [20, 24], [19, 26], [22, 26]]) S.px(x, y, m.ljusPlatt);
      S.rect(16, 27, 2, 1, m.orangePlatt); S.rect(22, 27, 2, 1, m.orangePlatt);
      return { svans: null, rygg: [[14, 15], [26, 15]], top: [20, 13], mitt: [20, 22], panna: [19, 14] };
    },
    (v) => { // uggla på en gren
      const { S, m } = v;
      S.rect(6, 27, 28, 2, m.tra); S.px(31, 26, m.tra); S.px(32, 25, m.tra);
      S.ell(20, 17.5, 7.5, 10, m.kropp);
      S.poly([[14, 8], [12, 2], [17, 6]], m.kropp); S.poly([[26, 8], [28, 2], [23, 6]], m.kropp);
      S.ell(13.5, 19, 3, 7, m.fram); S.ell(26.5, 19, 3, 7, m.fram);
      S.ell(20, 22, 4.5, 4.5, m.mage);
      for (const [x, y] of [[18, 21], [21, 21], [19, 23], [22, 23], [20, 25]]) S.px(x, y, m.morkPlatt);
      S.ell(17, 12.5, 3.5, 3.5, m.mage); S.ell(23, 12.5, 3.5, 3.5, m.mage);
      oga(v, 16, 12); oga(v, 22, 12);
      S.poly([[19, 15], [21, 15], [20, 18]], m.orange);
      S.rect(16, 26, 3, 1, m.orangePlatt); S.rect(21, 26, 3, 1, m.orangePlatt);
      return { svans: null, rygg: [[13, 12], [27, 12]], top: [20, 7], mitt: [20, 22], panna: [19, 8] };
    },
    (v) => { // roc med utbredda vingar
      const { S, m } = v;
      const vinge = (s) => [[20 + s * 4, 12], [20 + s * 18, 5], [20 + s * 19, 9], [20 + s * 17, 11], [20 + s * 18, 14], [20 + s * 15, 15], [20 + s * 14, 18], [20 + s * 11, 17], [20 + s * 9, 20], [20 + s * 5, 20]];
      S.poly(vinge(-1), m.bak); S.poly(vinge(1), m.bak);
      for (const s of [-1, 1]) { S.line(20 + s * 6, 13, 20 + s * 17, 7, m.dekMork); S.line(20 + s * 7, 16, 20 + s * 15, 13, m.dekMork); }
      S.poly([[17, 24], [14, 29], [20, 28], [26, 29], [23, 24]], m.kropp);
      S.ell(20, 17, 5.5, 8.5, m.kropp);
      S.ell(20, 20, 3.5, 5, m.mage);
      for (const [x, y] of [[19, 19], [21, 21], [19, 23]]) S.px(x, y, m.morkPlatt);
      S.poly([[18, 4], [16, 0], [20, 3]], m.fram); S.poly([[22, 4], [24, 0], [20, 3]], m.fram);
      S.ell(20, 8, 5, 4.5, m.fram);
      oga(v, 17, 7, 1); oga(v, 22, 7, -1);
      S.poly([[19, 10], [22, 10], [20, 13]], m.orange);
      S.rect(17, 25, 2, 2, m.orangePlatt); S.rect(22, 25, 2, 2, m.orangePlatt);
      return { svans: null, svansar: [[3, 8], [37, 8]], rygg: [[9, 10], [31, 10]], top: [20, 1], mitt: [20, 18], panna: [19, 4] };
    },
  ],
  mal: [
    (v) => { // yngel
      const { S, m } = v;
      S.poly([[13, 20], [7, 15], [8.5, 20], [7, 25]], m.bak);
      S.poly([[16, 17], [20, 11], [22, 17]], m.bak);
      S.ell(19, 20, 7, 4.6, m.kropp);
      S.ell(24, 19.5, 4, 4.2, m.fram);
      S.ell(20, 22.5, 5, 1.6, m.mage);
      S.poly([[19, 22], [16, 26], [21, 23]], m.dek);
      oga(v, 24, 17); S.px(28, 21, m.mun); S.px(26, 21, m.kind);
      for (const x of [14, 17]) S.px(x, 18, m.morkPlatt);
      return { svans: [7, 19], rygg: [[17, 15], [21, 15]], top: [22, 13], mitt: [19, 20], panna: [23, 16] };
    },
    (v) => { // mal med morrhår
      const { S, m } = v;
      S.poly([[9, 19], [2, 13], [4.5, 19], [2, 25]], m.bak);
      S.poly([[14, 16], [18, 10], [22, 15]], m.bak);
      S.ell(18, 20, 10.5, 5, m.kropp);
      S.ell(28, 20.5, 6, 5, m.fram);
      S.ell(19, 23, 8.5, 1.6, m.mage); S.ell(29, 23.5, 4, 1.4, m.framMage);
      S.poly([[22, 22], [19, 27], [25, 23]], m.dek);
      oga(v, 30, 17);
      S.line(31, 22, 34, 22, m.mun);
      S.line(33, 21, 37, 25, m.mun); S.line(33, 22, 35, 27, m.mun); S.line(32, 19, 37, 17, m.mun);
      for (const [x, y] of [[12, 18], [16, 17], [20, 18], [24, 17]]) S.px(x, y, m.morkPlatt);
      return { svans: [2, 18], rygg: [[13, 15], [18, 14], [23, 15]], top: [27, 15], mitt: [19, 20], panna: [27, 16] };
    },
    (v) => { // leviathan, slingrande sjöorm
      const { S, m } = v;
      const bana = [[3, 25, 0.9], [7, 27, 1.7], [12, 26.5, 2.5], [16, 24, 3.1], [18, 20, 3.5], [17, 16, 3.7], [19, 12, 3.9], [23, 9.5, 4]];
      S.taper(bana, m.kropp);
      S.taper(bana.slice(2).map(([x, y, r]) => [x + r * 0.55, y + r * 0.25, r * 0.45]), m.mage);
      S.ell(28.5, 8, 5.5, 4.4, m.fram);
      S.ell(33, 10, 3.6, 2.4, m.fram);
      S.ell(31, 11.6, 4, 0.9, m.framMage);
      S.poly([[24, 5], [26, 0], [29, 4]], m.dek); S.poly([[27, 4], [30, 0], [31, 4]], m.dek);
      oga(v, 29, 6, 1);
      S.line(32, 12, 36, 12, m.mun);
      S.line(35, 10, 38, 13, m.mun); S.line(35, 11, 37, 15, m.mun);
      for (const [x, y] of [[15, 24], [16, 18], [19, 12]]) { S.px(x, y, m.morkPlatt); S.px(x + 1, y + 1, m.morkPlatt); }
      return { svans: [2, 24], rygg: [[11, 23], [14, 19], [14, 14], [17, 9]], top: [27, 3], mitt: [17, 18], panna: [27, 5] };
    },
  ],
  rav: [
    (v) => { // valp som sitter
      const { S, m } = v;
      S.taper([[13, 27, 1.8], [9, 25, 2.4], [8, 21, 2.6], [10, 17.5, 2]], m.svans);
      S.ell(10, 17, 2, 2, m.ljusPlatt);
      S.ell(20, 23, 5.2, 5, m.kropp);
      S.ell(21, 23.5, 2.6, 3.4, m.mage);
      S.rect(17, 25, 2, 3, m.fram); S.rect(22, 25, 2, 3, m.fram);
      S.poly([[15, 13], [15, 5], [20, 11]], m.fram); S.poly([[27, 13], [27, 5], [22, 11]], m.fram);
      S.poly([[16, 11], [16, 7], [18, 10]], m.framMage); S.poly([[26, 11], [26, 7], [24, 10]], m.framMage);
      S.ell(21, 15.5, 6.5, 4.6, m.fram);
      S.ell(21, 17.6, 3, 1.8, m.framMage);
      S.px(21, 16, m.mun); S.px(20, 18, m.mun); S.px(22, 18, m.mun);
      oga(v, 17, 14); oga(v, 23, 14); S.px(16, 17, m.kind); S.px(26, 17, m.kind);
      return { svans: [9, 15], rygg: [[17, 19], [24, 19]], top: [21, 10], mitt: [20, 23], panna: [20, 12] };
    },
    (v) => { // räv som står
      const { S, m } = v;
      S.taper([[12, 18, 2.2], [8, 15, 3.4], [5, 11, 3.4], [5, 7, 2.4]], m.svans);
      S.ell(5, 6, 2.4, 2.4, m.ljusPlatt);
      S.rect(13, 21, 2, 7, m.fjarr); S.rect(24, 21, 2, 7, m.fjarr);
      S.ell(19, 18.5, 8, 4, m.kropp);
      S.rect(15, 21, 2, 7, m.fram); S.rect(26, 21, 2, 7, m.fram);
      S.rect(15, 27, 2, 1, m.mun); S.rect(26, 27, 2, 1, m.mun);
      S.ell(26.5, 17.5, 3.4, 4, m.framMage);
      S.poly([[27, 11], [28, 4], [31, 10]], m.fram); S.px(28, 8, m.ljusPlatt);
      S.ell(30, 13.5, 4.4, 3.4, m.fram);
      S.poly([[32, 12], [38.5, 15], [32, 17]], m.fram);
      S.poly([[32, 15], [38, 15.5], [32, 17]], m.framMage);
      S.px(38, 15, m.mun);
      oga(v, 31, 12);
      return { svans: [5, 4], rygg: [[15, 15], [21, 15]], top: [28, 4], mitt: [19, 18], panna: [29, 10] };
    },
    (v) => { // vulpex med tre svansar
      const { S, m } = v;
      S.taper([[16, 25, 1.8], [11, 26, 2.4], [6, 25, 2.8], [3, 22, 2.6], [2, 18, 1.9], [4, 16, 1.3]], m.svans);
      S.taper([[16, 24, 1.8], [12, 20, 2.4], [8, 16, 2.8], [6, 11, 2.6], [7, 7, 1.9], [9, 5, 1.3]], m.svans2);
      S.taper([[18, 22, 1.8], [17, 17, 2.3], [17, 12, 2.6], [19, 8, 2.2], [22, 6, 1.4]], m.svans3);
      S.ell(3.5, 16.5, 1.8, 1.8, m.ljusPlatt); S.ell(8.5, 5.5, 1.8, 1.8, m.ljusPlatt); S.ell(21.5, 6, 1.6, 1.6, m.ljusPlatt);
      S.ell(22, 21, 6, 7, m.kropp);
      S.rect(23, 22, 2, 6, m.fram); S.rect(27, 22, 2, 6, m.fram);
      S.ell(25.5, 14.5, 5, 4, m.framMage);
      S.poly([[20, 14], [21, 19], [23, 15], [25, 19], [27, 15], [29, 19], [30, 14]], m.framMage);
      S.poly([[25, 6], [25, 0], [28.5, 5]], m.fram); S.poly([[28.5, 5], [31, 0], [32, 6]], m.fram);
      S.ell(29, 9, 4.8, 3.8, m.fram);
      S.poly([[31, 7.5], [38.5, 10.5], [31, 12]], m.fram);
      S.poly([[31, 10.5], [38, 11], [31, 12]], m.framMage);
      S.px(38, 10, m.mun);
      oga(v, 30, 7, 1);
      return { svans: null, svansar: [[3, 15], [9, 4], [23, 5]], rygg: [[18, 15]], top: [28, 0], mitt: [22, 22], panna: [28, 5] };
    },
  ],
  // ---------- expansionen Stjärnfallet (rapporten s8): krabba, hjort, groda, orm, katt ----------
  krabba: [
    (v) => { // liten krabba framifrån
      const { S, m } = v;
      for (const [a, b] of [[14, 24], [13, 26], [26, 24], [27, 26]]) S.line(a, b, a < 20 ? a - 3 : a + 3, b + 2, m.fjarr);
      S.ell(20, 23, 6.5, 4.2, m.kropp);
      S.ell(20, 25, 4, 1.4, m.mage);
      S.line(17, 19, 17, 16, m.fram); S.line(23, 19, 23, 16, m.fram);
      oga(v, 16, 14); oga(v, 22, 14);
      S.line(14, 22, 11, 19, m.fram, 2); S.line(26, 22, 29, 19, m.fram, 2);
      S.ell(10, 17, 2.8, 2.4, m.fram); S.ell(30, 17, 2.8, 2.4, m.fram);
      S.px(9, 15, 0); S.px(10, 15, 0); S.px(30, 15, 0); S.px(31, 15, 0);
      S.line(19, 25, 21, 25, m.mun); S.px(15, 24, m.kind); S.px(25, 24, m.kind);
      return { svans: null, rygg: [[16, 20], [24, 20]], top: [20, 18], mitt: [20, 23], panna: [19, 20] };
    },
    (v) => { // krabba med lyfta klor
      const { S, m } = v;
      for (let i = 0; i < 3; i++) { S.line(12 - i, 23 + i, 6 - i, 26 + i, m.fjarr); S.line(28 + i, 23 + i, 34 + i, 26 + i, m.fjarr); }
      S.ell(20, 22, 9, 5, m.kropp);
      S.ell(20, 24.5, 6, 1.8, m.mage);
      for (const x of [15, 20, 25]) S.px(x, 19, m.morkPlatt);
      S.line(17, 17, 16, 13, m.fram); S.line(23, 17, 24, 13, m.fram);
      oga(v, 15, 11); oga(v, 23, 11);
      S.line(13, 20, 9, 14, m.fram, 2); S.line(27, 20, 31, 14, m.fram, 2);
      S.ell(8, 10.5, 3.6, 3.6, m.fram); S.ell(32, 10.5, 3.6, 3.6, m.fram);
      S.poly([[6, 6], [9, 9], [6, 10]], 0); S.poly([[34, 6], [31, 9], [34, 10]], 0);
      S.line(18, 24, 22, 24, m.mun);
      return { svans: null, rygg: [[14, 18], [26, 18]], top: [20, 16], mitt: [20, 22], panna: [19, 18] };
    },
    (v) => { // carcinos: pansarkrabba med taggar
      const { S, m } = v;
      for (let i = 0; i < 3; i++) { S.line(10 - i, 23 + i, 3 - i, 27 + i, m.fjarr); S.line(30 + i, 23 + i, 37 + i, 27 + i, m.fjarr); }
      S.ell(20, 21, 12, 6.5, m.kropp);
      for (const x of [12, 16, 20, 24, 28]) S.poly([[x - 2, 16], [x, 11 + (x === 20 ? -2 : 0)], [x + 2, 16]], m.kropp);
      S.ell(20, 24.5, 8, 2.4, m.mage);
      for (const [x, y] of [[14, 19], [20, 18], [26, 19], [17, 21], [23, 21]]) S.px(x, y, m.morkPlatt);
      S.line(16, 16, 15, 10, m.fram); S.line(24, 16, 25, 10, m.fram);
      oga(v, 14, 8, 1); oga(v, 24, 8, -1);
      S.line(10, 18, 6, 12, m.fram, 3); S.line(30, 18, 34, 12, m.fram, 3);
      S.ell(5, 8, 4.8, 4.6, m.fram); S.ell(35, 8, 4.8, 4.6, m.fram);
      S.poly([[2, 2], [6, 7], [1, 8]], 0); S.poly([[38, 2], [34, 7], [39, 8]], 0);
      S.line(17, 23, 23, 23, m.mun);
      return { svans: null, rygg: [[13, 16], [27, 16]], top: [20, 9], mitt: [20, 21], panna: [19, 17] };
    },
  ],
  hjort: [
    (v) => { // hjortkalv med prickar
      const { S, m } = v;
      S.line(14, 22, 14, 28, m.fjarr); S.line(22, 22, 22, 28, m.fjarr);
      S.ell(10, 18, 1.6, 1.4, m.kropp);
      S.ell(18, 20, 7, 4, m.kropp);
      S.ell(18, 22.5, 5, 1.4, m.mage);
      S.line(16, 22, 16, 28, m.fram); S.line(24, 22, 24, 28, m.fram);
      S.taper([[23, 18, 2.2], [26, 13, 1.8]], m.fram);
      S.poly([[25, 10], [22, 6], [26, 8]], m.fram);
      S.ell(28, 11.5, 3.6, 3, m.fram);
      S.ell(31, 13, 2, 1.5, m.framMage);
      S.px(32, 12, m.mun);
      oga(v, 28, 10);
      for (const [x, y] of [[15, 18], [18, 17], [21, 18], [17, 20]]) S.px(x, y, m.ljusPlatt);
      return { svans: [10, 17], rygg: [[15, 16], [20, 16]], top: [27, 7], mitt: [18, 20], panna: [27, 9] };
    },
    (v) => { // hjort med horn
      const { S, m } = v;
      S.rect(12, 21, 2, 7, m.fjarr); S.rect(22, 21, 2, 7, m.fjarr);
      S.ell(7, 15.5, 1.6, 1.6, m.ljusPlatt);
      S.ell(17, 18, 9, 4.6, m.kropp);
      S.ell(17, 21, 6.5, 1.6, m.mage);
      S.rect(14, 21, 2, 7, m.fram); S.rect(24, 21, 2, 7, m.fram);
      S.rect(14, 27, 2, 1, m.mun); S.rect(24, 27, 2, 1, m.mun);
      S.taper([[24, 16, 3], [28, 10, 2.4]], m.fram);
      S.ell(30.5, 8.5, 3.8, 3, m.fram);
      S.ell(34, 10, 2.2, 1.6, m.framMage);
      S.px(35.5, 9.5, m.mun);
      S.poly([[28, 7], [25, 4], [29, 5]], m.fram);
      S.line(30, 5, 29, 1, m.tra); S.line(29, 3, 26, 1, m.tra); S.line(32, 5, 34, 1, m.tra); S.line(33, 3, 36, 2, m.tra);
      oga(v, 31, 7);
      return { svans: [7, 14], rygg: [[13, 14], [19, 14]], top: [31, 1], mitt: [17, 18], panna: [30, 6] };
    },
    (v) => { // monark: stor hjort med kronhorn och man
      const { S, m } = v;
      S.rect(10, 21, 3, 7, m.fjarr); S.rect(22, 21, 3, 7, m.fjarr);
      S.ell(5, 15, 1.8, 1.8, m.ljusPlatt);
      S.ell(16, 18, 10, 5.4, m.kropp);
      S.ell(16, 21.5, 7, 1.8, m.mage);
      S.rect(12, 21, 3, 7, m.fram); S.rect(24, 21, 3, 7, m.fram);
      S.rect(12, 27, 3, 1, m.mun); S.rect(24, 27, 3, 1, m.mun);
      S.taper([[24, 16, 3.6], [28, 11, 3]], m.fram);
      S.ell(26, 15, 3, 4, m.framMage);
      S.ell(30.5, 9.5, 4, 3.2, m.fram);
      S.ell(34.5, 11, 2.4, 1.8, m.framMage);
      S.px(36, 10.5, m.mun);
      S.poly([[28, 8], [24, 5], [29, 6]], m.fram);
      S.line(29, 6, 26, 0, m.tra); S.line(27, 3, 23, 2, m.tra); S.line(28, 1, 25, -1, m.tra);
      S.line(32, 6, 35, 0, m.tra); S.line(34, 3, 38, 2, m.tra); S.line(35, 1, 38, -1, m.tra);
      oga(v, 31, 8, 1);
      return { svans: [5, 14], rygg: [[12, 13], [18, 13]], top: [30, 3], mitt: [16, 18], panna: [30, 7] };
    },
  ],
  groda: [
    (v) => { // grodyngel som simmar
      const { S, m } = v;
      S.taper([[20, 19, 2.4], [14, 18, 1.8], [9, 20, 1.2], [5, 18, 0.8]], m.svans);
      S.poly([[14, 16], [8, 15], [5, 18], [9, 22], [14, 21]], m.bak);
      S.ell(24, 19, 6, 5, m.fram);
      S.ell(25, 21.5, 4, 2, m.framMage);
      oga(v, 25, 17); oga(v, 28, 17);
      S.line(26, 21, 29, 21, m.mun); S.px(30, 19, m.kind);
      return { svans: [6, 17], rygg: [[20, 15], [23, 14]], top: [24, 14], mitt: [24, 19], panna: [24, 15] };
    },
    (v) => { // groda som sitter
      const { S, m } = v;
      S.ell(13, 24, 4.5, 3.4, m.fjarr);
      S.ell(19, 22, 8, 5, m.kropp);
      S.ell(21, 24, 5, 2.6, m.mage);
      S.ell(14, 25, 4, 2.6, m.fram); S.rect(10, 27, 6, 1, m.fram);
      S.rect(24, 24, 2, 4, m.fram); S.rect(23, 27, 4, 1, m.fram);
      S.ell(26, 16.5, 6, 4, m.fram);
      S.ell(23, 12.5, 2.6, 2.4, m.fram); S.ell(29, 12.5, 2.6, 2.4, m.fram);
      oga(v, 22, 11); oga(v, 28, 11);
      S.line(22, 18, 31, 18, m.mun); S.px(31, 17, m.mun);
      for (const [x, y] of [[15, 20], [18, 19]]) S.px(x, y, m.morkPlatt);
      return { svans: null, rygg: [[14, 19], [18, 18]], top: [26, 10], mitt: [19, 22], panna: [25, 13] };
    },
    (v) => { // paddkung med krona
      const { S, m } = v;
      S.ell(10, 24, 6, 4, m.fjarr);
      S.ell(19, 21, 11, 7, m.kropp);
      S.ell(21, 24.5, 7, 3, m.mage);
      S.ell(10, 25, 5, 3.4, m.fram); S.rect(4, 27, 9, 1, m.fram);
      S.rect(27, 23, 3, 5, m.fram); S.rect(26, 27, 6, 1, m.fram);
      S.ell(27, 14, 7.5, 5, m.fram);
      S.ell(23, 9.5, 3, 2.6, m.fram); S.ell(31, 9.5, 3, 2.6, m.fram);
      oga(v, 22, 8, 1); oga(v, 30, 8, -1);
      S.line(21, 16, 34, 16, m.mun); S.px(34, 15, m.mun); S.px(21, 15, m.mun);
      S.rect(24, 3, 7, 2, m.gemMork); S.px(24, 2, m.gemMork); S.px(27, 1, m.gemMork); S.px(30, 2, m.gemMork); S.px(27, 3, m.gem);
      for (const [x, y] of [[12, 17], [16, 16], [20, 17], [14, 20], [24, 20]]) S.px(x, y, m.morkPlatt);
      return { svans: null, rygg: [[12, 15], [17, 14]], top: [27, 0], mitt: [19, 21], panna: [26, 11] };
    },
  ],
  orm: [
    (v) => { // ormunge i en båge
      const { S, m } = v;
      S.taper([[6, 26, 0.8], [10, 26, 1.6], [15, 25, 2.2], [19, 22, 2.4], [21, 18, 2.4]], m.kropp);
      S.ell(15, 26, 3, 0.8, m.mage);
      S.ell(24, 15.5, 4.2, 3.4, m.fram);
      S.ell(26, 17.5, 2.6, 1, m.framMage);
      oga(v, 24, 14);
      S.line(26, 18, 28, 18, m.mun); S.px(29, 18, m.rosa); S.px(30, 19, m.rosa);
      for (const [x, y] of [[11, 25], [16, 23], [19, 20]]) S.px(x, y, m.morkPlatt);
      return { svans: [6, 25], rygg: [[14, 23], [18, 20]], top: [24, 12], mitt: [16, 24], panna: [23, 13] };
    },
    (v) => { // orm med huva
      const { S, m } = v;
      S.taper([[4, 23, 0.8], [8, 26, 1.6], [14, 27, 2.4], [21, 26, 2.8], [25, 23, 2.8], [24, 18, 2.6], [22, 14, 2.4]], m.kropp);
      S.ell(16, 27.5, 5, 0.8, m.mage);
      S.ell(23, 12, 5.5, 4, m.fram);
      S.ell(24, 13.5, 3, 2.4, m.framMage);
      S.ell(26, 7.5, 3.8, 3, m.fram);
      S.ell(28, 9, 2.4, 1, m.framMage);
      oga(v, 26, 6, 1);
      S.line(28, 9.5, 30, 9.5, m.mun); S.px(31, 10, m.rosa); S.px(32, 9, m.rosa); S.px(32, 11, m.rosa);
      for (const [x, y] of [[10, 25], [15, 25], [20, 24], [23, 20]]) S.px(x, y, m.morkPlatt);
      return { svans: [4, 22], rygg: [[18, 24], [24, 19]], top: [26, 4], mitt: [23, 13], panna: [25, 5] };
    },
    (v) => { // wyrm: hoprullad med fenor och horn
      const { S, m } = v;
      S.ell(17, 25, 12, 3.6, m.kropp);
      S.taper([[6, 24, 1], [9, 21, 2], [16, 20, 3], [23, 21, 3]], m.svans2);
      S.poly([[12, 20], [14, 14], [17, 19]], m.bak); S.poly([[18, 19], [20, 13], [22, 19]], m.bak);
      S.taper([[24, 23, 3.4], [27, 17, 3.2], [27, 11, 3]], m.fram);
      S.ell(27, 16, 2, 4, m.framMage);
      S.ell(30, 7, 4.6, 3.4, m.fram);
      S.ell(34, 8.5, 2.8, 1.6, m.fram);
      S.ell(32, 9.5, 3, 0.9, m.framMage);
      S.line(28, 4, 26, 0, m.framMage); S.line(31, 4, 32, 0, m.framMage);
      oga(v, 30, 5, 1);
      S.line(33, 10, 36, 10, m.mun); S.px(37, 11, m.rosa); S.px(38, 10, m.rosa); S.px(38, 12, m.rosa);
      for (const [x, y] of [[9, 24], [14, 24], [19, 24], [24, 24]]) S.px(x, y, m.morkPlatt);
      return { svans: [6, 23], rygg: [[14, 19], [20, 18]], top: [30, 2], mitt: [17, 25], panna: [29, 4] };
    },
  ],
  katt: [
    (v) => { // kattunge som sitter
      const { S, m } = v;
      S.taper([[24, 27, 1.4], [28, 26, 1.6], [30, 22, 1.4], [29, 19, 1.1]], m.svans);
      S.ell(20, 23, 5.4, 4.8, m.kropp);
      S.ell(20, 24, 2.8, 3.2, m.mage);
      S.rect(16, 26, 2, 2, m.fram); S.rect(22, 26, 2, 2, m.fram);
      S.poly([[14, 13], [14, 7], [18, 11]], m.fram); S.poly([[26, 13], [26, 7], [22, 11]], m.fram);
      S.px(15, 10, m.rosa); S.px(25, 10, m.rosa);
      S.ell(20, 15, 6.4, 4.6, m.fram);
      S.ell(20, 17, 2.4, 1.4, m.framMage);
      S.px(20, 16, m.rosa); S.px(19, 18, m.mun); S.px(21, 18, m.mun);
      oga(v, 16, 14); oga(v, 23, 14); S.px(15, 17, m.kind); S.px(25, 17, m.kind);
      return { svans: [29, 18], rygg: [[17, 19], [23, 19]], top: [20, 10], mitt: [20, 23], panna: [19, 12] };
    },
    (v) => { // lodjur som går
      const { S, m } = v;
      S.taper([[9, 17, 1.6], [6, 15, 1.4], [5, 12, 1.2]], m.svans);
      S.rect(12, 21, 2, 7, m.fjarr); S.rect(23, 21, 2, 7, m.fjarr);
      S.ell(18, 18.5, 9, 4, m.kropp);
      S.ell(18, 21, 6, 1.4, m.mage);
      S.rect(14, 21, 2, 7, m.fram); S.rect(25, 21, 2, 7, m.fram);
      S.rect(14, 27, 3, 1, m.mun); S.rect(25, 27, 3, 1, m.mun);
      S.ell(29.5, 14, 4.6, 4, m.fram);
      S.poly([[27, 11], [27, 5], [30, 10]], m.fram); S.poly([[31, 10], [33, 5], [34, 11]], m.fram);
      S.px(27, 4, m.mun); S.px(33, 4, m.mun);
      S.ell(32, 16, 2.6, 1.6, m.framMage);
      S.px(34, 15, m.rosa); S.px(33, 17, m.mun);
      oga(v, 30, 13);
      for (const [x, y] of [[14, 17], [18, 16], [22, 17]]) S.px(x, y, m.morkPlatt);
      return { svans: [5, 11], rygg: [[14, 15], [20, 15]], top: [30, 5], mitt: [18, 18], panna: [29, 11] };
    },
    (v) => { // panthera: stor katt som smyger
      const { S, m } = v;
      S.taper([[8, 19, 2], [4, 17, 1.8], [2, 12, 1.6], [3, 8, 1.4], [6, 6, 1.1]], m.svans);
      S.rect(10, 21, 3, 7, m.fjarr); S.rect(23, 21, 3, 7, m.fjarr);
      S.ell(17, 18.5, 10.5, 4.8, m.kropp);
      S.ell(17, 21.5, 7.5, 1.6, m.mage);
      S.rect(12, 21, 3, 7, m.fram); S.rect(25, 21, 3, 7, m.fram);
      S.rect(12, 27, 4, 1, m.mun); S.rect(25, 27, 4, 1, m.mun);
      S.taper([[25, 17, 3.4], [29, 14, 3.2]], m.fram);
      S.ell(31, 12.5, 5, 4.2, m.fram);
      S.poly([[28, 9], [28, 4], [31, 8]], m.fram); S.poly([[32, 8], [35, 4], [35, 10]], m.fram);
      S.ell(35, 14.5, 2.8, 1.8, m.framMage);
      S.px(37, 13.5, m.rosa); S.line(35, 16, 37, 16, m.mun);
      oga(v, 32, 11, 1);
      for (const [x, y] of [[11, 16], [15, 15], [19, 15], [23, 16], [13, 19], [21, 19]]) S.px(x, y, m.morkPlatt);
      return { svans: [6, 5], rygg: [[13, 14], [19, 14]], top: [31, 4], mitt: [17, 18], panna: [30, 9] };
    },
  ],
};

// smycke på elementets egen varelse (legend): en guldsten på pannan och små guldklor
function smycke(v, a) {
  const { S, m } = v;
  if (!a.panna) return;
  const [x, y] = a.panna;
  S.px(x, y - 1, m.gemMork); S.px(x - 1, y, m.gemMork); S.px(x + 1, y, m.gemMork); S.px(x, y + 1, m.gemMork); S.px(x, y, m.gem);
}

function skissa(id) {
  const c = KORT[id], v = verk(c.e, stilAv(c)?.vf || null);
  const a = KROPPAR[c.form][c.steg - 1](v);
  element(v, a, c.steg);
  if (c.sallsynt === 'legend') smycke(v, a);
  return v.S;
}
// hela 40×30-ytan med varelsen (för kortet)
const varelseFull = (id) => minns('vf' + id, () => skissa(id).render().canvas());
function beskur(c) {
  const g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data;
  let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  if (x1 < 0) return c;
  const [u, ug] = duk(x1 - x0 + 1, y1 - y0 + 1);
  ug.drawImage(c, -x0, -y0);
  return u;
}
export const varelse = (id) => minns('v' + id, () => beskur(varelseFull(id)));

// ---------- bakgrunder i kortets bildfönster (40×30) ----------
const FLYGER = (c) => c.form === 'mal' || (c.form === 'uggla' && c.steg === 3);
function bakgrund(P, ox, oy, e, c) {
  const hash = A().hash, R4 = (x, y, w, h, f) => P.rect(ox + x, oy + y, w, h, H(f));
  const pxl = (x, y, f) => P.px(ox + x, oy + y, H(f));
  if (c && stilAv(c)) {
    // temakortens och de nya seriernas bakgrund: band i seriens mörkare toner och glitter (rapporten s2)
    const r = stilAv(c).ramp;
    [r[4], r[3], r[3], r[2], r[2], r[3]].forEach((f, i) => R4(0, i * 5, 40, 5, f));
    for (let i = 0; i < 12; i++) { const gx = Math.floor(hash(i + c.id, 7) * 38) + 1, gy = Math.floor(hash(i + c.id, 8) * 24) + 1; pxl(gx, gy, '#ffffff'); if (i % 3 === 0) { pxl(gx - 1, gy, r[0]); pxl(gx + 1, gy, r[0]); pxl(gx, gy - 1, r[0]); pxl(gx, gy + 1, r[0]); } }
    return;
  }
  if (e === 0) {          // solnedgång med glöd
    const band = ['#5a2c4a', '#7a3a58', '#a04c62', '#c86a68', '#e89470'];
    band.forEach((f, i) => R4(0, i * 5, 40, 5, f));
    P.ellips(ox + 30, oy + 22, 5, 5, H('#ffd08a'));
    R4(0, 22, 40, 8, '#5e2a34');
    for (let x = 0; x < 40; x++) { const hh = 2 + Math.round(2 * Math.sin(x * 0.35) + hash(x, 1) * 1.5); R4(x, 22 - hh, 1, hh, '#6e3040'); }
    R4(0, 26, 40, 4, '#4a2230');
    for (let i = 0; i < 7; i++) pxl(Math.floor(hash(i, 3) * 40), Math.floor(hash(i, 4) * 16), i % 2 ? '#fff0a0' : '#ffd08a');
  } else if (e === 1) {   // skog
    R4(0, 0, 40, 30, '#fff0c0');
    R4(0, 0, 40, 6, '#ffe0a0');
    for (let x = 0; x < 40; x += 1) { const hh = 6 + Math.round(4 * Math.abs(Math.sin(x * 0.42)) + hash(x, 5) * 2); R4(x, 22 - hh, 1, hh, '#c8d080'); }
    for (const tx of [5, 34]) { R4(tx, 6, 2, 18, '#7c4a2a'); P.ellips(ox + tx + 1, oy + 7, 4, 4, H('#6aa646')); P.ellips(ox + tx, oy + 6, 2, 2, H('#88c058')); }
    R4(0, 22, 40, 8, '#a8b058'); R4(0, 26, 40, 4, '#86883e');
    for (let i = 0; i < 10; i++) pxl(Math.floor(hash(i, 6) * 40), 23 + Math.floor(hash(i, 7) * 6), i % 3 ? '#88c058' : '#f592b8');
  } else if (e === 2) {   // stormhimmel med moln och blixt
    R4(0, 0, 40, 30, '#5a6890'); R4(0, 0, 40, 8, '#46507a');
    for (const [cx, cy, r] of [[7, 6, 5], [14, 5, 4], [30, 8, 6], [37, 6, 4], [22, 3, 3]]) { P.ellips(ox + cx, oy + cy, r, r * 0.6, H('#8a96b8')); P.ellips(ox + cx - 1, oy + cy - 1, r * 0.6, r * 0.35, H('#a8b2cc')); }
    const b = [[33, 10], [31, 14], [34, 14], [30, 20]];
    for (let i = 0; i + 1 < b.length; i++) P.linje(ox + b[i][0], oy + b[i][1], ox + b[i + 1][0], oy + b[i + 1][1], H('#fff0a0'));
    R4(0, 24, 40, 6, '#5e6a52'); R4(0, 27, 40, 3, '#46503e');
    for (let x = 0; x < 40; x += 3) pxl(x, 23, '#9aa47e');
  } else if (e === 3) {   // under vattnet
    R4(0, 0, 40, 30, '#24548c'); R4(0, 0, 40, 10, '#2e6aa4'); R4(0, 0, 40, 3, '#4a92c4');
    for (let x = 0; x < 40; x += 4) { pxl(x, 3, '#e0fcff'); pxl(x + 1, 3, '#e0fcff'); }
    for (const [x, h] of [[3, 9], [6, 6], [36, 8], [33, 5]]) for (let y = 0; y < h; y++) pxl(x + (y % 3 === 1 ? 1 : 0), 29 - y, '#2e7a5e');
    R4(0, 28, 40, 2, '#d8c088');
    for (let i = 0; i < 6; i++) { const x = Math.floor(hash(i, 8) * 38) + 1, y = 6 + Math.floor(hash(i, 9) * 18); pxl(x, y, '#b8ecf4'); }
  } else {                // natt med stjärnor och måne
    R4(0, 0, 40, 30, PLOMMON); R4(0, 16, 40, 14, '#3e2a4c');
    P.ellips(ox + 32, oy + 6, 4, 4, H('#f6e6cf')); P.ellips(ox + 34, oy + 5, 3.5, 3.5, H(PLOMMON));
    for (let i = 0; i < 14; i++) pxl(Math.floor(hash(i, 10) * 40), Math.floor(hash(i, 11) * 18), i % 4 ? '#e2c4f0' : '#fff8ec');
    R4(0, 25, 40, 5, '#54356e'); for (let x = 0; x < 40; x += 2) pxl(x, 24 + (x % 4 ? 0 : 1), '#54356e');
  }
  if (c && !FLYGER(c)) P.skugga(ox + 20, oy + 28, c.steg === 1 ? 6 : 9, 1.6, 0.32);
  if (c && c.sallsynt === 'legend') for (let i = 0; i < 6; i++) { const x = ox + 2 + Math.floor(hash(c.id, i) * 36), y = oy + 2 + Math.floor(hash(i, c.id) * 14); P.px(x, y, H('#fff0a0')); P.px(x - 1, y, H(GULD)); P.px(x + 1, y, H(GULD)); P.px(x, y - 1, H(GULD)); P.px(x, y + 1, H(GULD)); }
}

// ---------- kortets ram ----------
const RAMP_GLANS = ['#ffffff', '#dfe4ee', '#b0b8cc', '#7a849e', '#4a506a'];
const RAMP_LEGEND = ['#fff4b0', '#f6d050', '#d8a030', '#a87020', '#6e4a18'];
const REGNBAGE = ['#ff9a84', '#ffd08a', '#fff0a0', '#a8d65a', '#8ee0ec', '#a8c0ff', '#e0b8f0'];
function ram(P, ramp, regnbage = false) {
  const r = R(ramp);
  P.rect(1, 0, 46, 64, r[4]); P.rect(0, 1, 48, 62, r[4]);
  P.rect(1, 1, 46, 62, r[1]);
  P.rect(2, 1, 44, 1, r[0]); P.rect(1, 2, 1, 60, r[0]);
  P.rect(2, 62, 44, 1, r[3]); P.rect(46, 2, 1, 60, r[3]);
  P.rect(2, 2, 44, 1, r[0]);
  if (regnbage) for (let i = 0; i < 46 + 62; i += 3) {
    const f = H(REGNBAGE[(i / 3) % REGNBAGE.length]);
    if (i < 46) { P.px(1 + i, 1, f); P.px(46 - i, 62, f); } else { P.px(1, i - 45, f); P.px(46, 62 - (i - 46), f); }
  }
}
function stjarna(P, x, y, f1, f2) {   // 7×7 stjärna med mörk kant
  const pts = [[3, 0], [3, 1], [2, 2], [3, 2], [4, 2], [0, 3], [1, 3], [2, 3], [3, 3], [4, 3], [5, 3], [6, 3], [2, 4], [3, 4], [4, 4], [1, 5], [2, 5], [4, 5], [5, 5], [1, 6], [5, 6]];
  for (const [a, b] of pts) P.px(x + a, y + b, H(f2));
  for (const [a, b] of [[3, 1], [3, 2], [2, 3], [3, 3], [4, 3], [3, 4]]) P.px(x + a, y + b, H(f1));
}

function streck(P, id, x, y, w) {   // textytans «textrader»
  const hash = A().hash;
  const l0 = 12 + Math.floor(hash(id, 1) * 10), l1 = 22 + Math.floor(hash(id, 2) * 12), l2 = 14 + Math.floor(hash(id, 3) * 16);
  P.rect(x, y, Math.min(w, l0), 1, H('#9c7a48'));
  P.rect(x, y + 4, Math.min(w, l1), 1, H('#c8a468'));
  P.rect(x, y + 7, Math.min(w, l2), 1, H('#c8a468'));
}

export function kortBild(id) {
  return minns('k' + id, () => {
    const c = KORT[id], el = ELEMENT[c.e];
    const [cv, g] = duk(48, 64);
    const P = A().Pix(48, 64);
    const rampen = stilAv(c) ? stilAv(c).ramp : c.sallsynt === 'legend' ? RAMP_LEGEND : c.sallsynt === 'glans' ? RAMP_GLANS : el.ramp;
    ram(P, rampen, c.sallsynt === 'glans' || !!stilAv(c));
    const rr = R(rampen);
    // bildfönstret
    P.rect(3, 3, 42, 32, rr[4]);
    bakgrund(P, 4, 4, c.e, c);
    // textytan
    P.rect(3, 36, 42, 16, rr[4]);
    P.rect(4, 37, 40, 14, H(GRADDE)); P.rect(4, 37, 40, 1, H(VIT)); P.rect(4, 50, 40, 1, H('#e0c890'));
    const fn = T(FORMER[c.form].namn), fnOk = textW(fn) <= 39;   // förmågans namn i textytan (duellen, Carl 19 dec)
    if (!fnOk) streck(P, id, 7, 40, 34);
    // nedre raden: elementet och sällsyntheten
    P.rect(13, 55, 5, 5, rr[4]); P.rect(14, 56, 3, 3, H(SALLSYNT[c.sallsynt].farg)); P.px(14, 56, H(VIT));
    if (c.exp) {   // Stjärnfallet (s8): glitter i ramen och en liten stjärna som setmärke
      for (const [x, y] of [[1, 9], [1, 24], [46, 14], [46, 30], [10, 1], [30, 1], [1, 44], [46, 46], [24, 62]]) { P.px(x, y, H('#fff4b0')); }
      P.rect(21, 55, 1, 5, H('#f6d050')); P.rect(19, 57, 5, 1, H('#f6d050')); P.rect(20, 56, 3, 3, H('#f6d050')); P.px(21, 57, H(VIT));
    }
    P.canvas(cv);
    g.drawImage(varelseFull(id), 4, 4);
    g.drawImage(elementIkon(c.e), 4, 54);
    // kostnaden uppe till vänster och kraften nere till höger
    const B = A().Pix(48, 64);
    B.ellips(6, 6, 5, 5, H(PLOMMON)); B.ellips(6, 6, 4, 4, H(GULD)); B.ellips(6, 6, 3, 3, H(MALVA));
    B.px(4, 3, H('#9a6a88'));
    // anfall (orange) och liv (rött) nere till höger
    B.rect(24, 51, 12, 12, H(PLOMMON)); B.rect(25, 52, 10, 10, H(ORANGE)); B.rect(25, 52, 10, 1, H('#f2934a')); B.rect(25, 52, 1, 10, H('#f2934a'));
    B.rect(25, 61, 10, 1, H('#a8402c')); B.rect(34, 53, 1, 9, H('#a8402c'));
    B.rect(35, 51, 12, 12, H(PLOMMON)); B.rect(36, 52, 10, 10, H('#c23e3a')); B.rect(36, 52, 10, 1, H('#e8604c')); B.rect(36, 52, 1, 10, H('#e8604c'));
    B.rect(36, 61, 10, 1, H('#8c2636')); B.rect(45, 53, 1, 9, H('#8c2636'));
    if (c.sallsynt === 'glans') stjarna(B, 40, 1, VIT, '#7a849e');
    if (c.sallsynt === 'legend') stjarna(B, 40, 1, '#fff4b0', '#a87020');
    g.drawImage(B.canvas(), 0, 0);
    text(g, String(c.kost), 7, 3, { align: 'c', color: GRADDE });
    const st = statsAv(id);
    text(g, String(st.atk), 30, 54, { align: 'c', color: VIT, shadow: '#a8402c' });
    text(g, String(st.liv), 41, 54, { align: 'c', color: VIT, shadow: '#8c2636' });
    if (fnOk) text(g, fn, 24, 40, { align: 'c', color: '#6e4a3a' });
    return cv;
  });
}

// skimmersvepet över ett glänsande kort (ritas varje bildruta ovanpå kortBild)
export function svep(g, x, y, t) {
  const per = 1.6, fas = (t % per) / per, vag = 48 + 64 + 24;
  const p = Math.round(fas * vag) - 12;
  x = Math.round(x); y = Math.round(y);
  const a0 = g.globalAlpha;
  for (let yy = 1; yy < 63; yy++) {
    for (let k = 0; k < 5; k++) {
      const xx = p - Math.round(yy * 0.6) + k;
      if (xx < 1 || xx > 46) continue;
      g.globalAlpha = a0 * (k === 0 || k === 4 ? 0.22 : k === 2 ? 0.6 : 0.4);
      g.fillStyle = k === 2 ? '#ffffff' : REGNBAGE[(yy >> 3) % REGNBAGE.length];
      g.fillRect(x + xx, y + yy, 1, 1);
    }
  }
  g.globalAlpha = a0;
}

export function baksida(holo = false) {
  if (holo === 'stjarna') return stjarnRygg();
  return minns('b' + (holo ? 1 : 0), () => {
    const P = A().Pix(48, 64), hash = A().hash;
    ram(P, ['#e0b8f0', '#a874d0', '#7a4ca8', '#52307c', PLOMMON]);
    P.rect(3, 3, 42, 58, H('#a87020'));
    P.rect(4, 4, 40, 56, H(PLOMMON));
    for (let y = 4; y < 60; y++) for (let x = 4; x < 44; x++) {
      if (holo) {
        const b = Math.floor((x + y) / 5) % REGNBAGE.length;
        if ((x + y) % 2 === 0) P.px(x, y, A().mix(H(PLOMMON), H(REGNBAGE[b]), 0.45));
        else if ((x * 3 + y) % 7 === 0) P.px(x, y, A().mix(H(PLOMMON), H(REGNBAGE[b]), 0.75));
      } else if ((x + y) % 6 === 0 || (x - y + 64) % 6 === 0) P.px(x, y, H('#3e2a44'));
    }
    // emblemet: ett öga med stjärnpupill i en ring av strålar
    const cx = 24, cy = 32;
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; P.px(Math.round(cx + Math.cos(a) * 15), Math.round(cy + Math.sin(a) * 15), H(GULD)); P.px(Math.round(cx + Math.cos(a) * 13), Math.round(cy + Math.sin(a) * 13), H('#a87020')); }
    P.ellips(cx, cy, 11, 11, H('#a87020')); P.ellips(cx, cy, 10, 10, H(MALVA));
    P.ellips(cx, cy, 9, 5, H(PLOMMON));
    P.ellips(cx, cy, 8, 4, H(GRADDE));
    P.ellips(cx, cy, 4, 4, H(GULD)); P.ellips(cx, cy, 3, 3, H('#fff0a0'));
    for (const [a, b] of [[0, -2], [0, -1], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [0, 1], [0, 2]]) P.px(cx + a, cy + b, H(PLOMMON));
    P.px(cx - 2, cy - 3, H(VIT));
    for (const [sx, sy] of [[9, 9], [38, 9], [9, 54], [38, 54]]) { P.px(sx, sy, H(GULD)); P.px(sx - 1, sy, H('#a87020')); P.px(sx + 1, sy, H('#a87020')); P.px(sx, sy - 1, H('#a87020')); P.px(sx, sy + 1, H('#a87020')); }
    if (holo) for (let i = 0; i < 10; i++) P.px(5 + Math.floor(hash(i, 21) * 38), 5 + Math.floor(hash(i, 22) * 54), H(VIT));
    return P.canvas();
  });
}

export function silhuett(id) {
  return minns('s' + id, () => {
    const c = KORT[id], el = ELEMENT[c.e], r = el.ramp;
    const [cv, g] = duk(48, 64);
    const P = A().Pix(48, 64);
    ram(P, [r[3], r[3], r[4], r[4], PLOMMON]);
    P.rect(3, 3, 42, 32, H(r[4])); P.rect(4, 4, 40, 30, H(PLOMMON));
    P.rect(3, 36, 42, 16, H(r[4])); P.rect(4, 37, 40, 14, H('#3e2a44'));
    P.canvas(cv);
    const [s, sg] = duk(40, 30);
    sg.drawImage(varelseFull(id), 0, 0);
    sg.globalCompositeOperation = 'source-in'; sg.fillStyle = r[4] === PLOMMON ? '#52307c' : r[4]; sg.fillRect(0, 0, 40, 30);
    g.drawImage(s, 4, 4);
    text(g, '?', 24, 15, { align: 'c', color: r[1], shadow: PLOMMON });
    g.drawImage(elementIkon(c.e), 4, 54);
    return cv;
  });
}

// ---------- boosterpaketet ----------
export function paket(e, rivet = 0) {
  const steg = Math.max(0, Math.min(4, Math.round(rivet * 4)));
  return minns(`p${e}_${steg}`, () => {
    const t = steg / 4, r = R(ELEMENT[e].ramp);
    const [cv, g] = duk(32, 44);
    const P = A().Pix(32, 44);
    // kroppen
    P.rect(3, 6, 26, 33, r[1]);
    P.rect(3, 6, 2, 33, r[0]); P.rect(27, 6, 2, 33, r[2]); P.rect(5, 6, 1, 33, r[0]);
    for (let y = 6; y < 39; y++) { const x = 7 + Math.floor((y - 6) * 0.35); P.px(x, y, r[0]); P.px(x + 1, y, r[0]); P.px(x + 3, y, r[0]); }
    for (const x of [12, 19, 24]) for (let y = 8; y < 37; y += 5) P.px(x, y, r[2]);
    // nedre svetsfogen
    P.rect(3, 39, 26, 4, r[2]);
    for (let x = 3; x < 29; x += 2) { P.rect(x, 39, 1, 3, r[0]); P.px(x, 42, r[3]); }
    // emblemet: en cirkel med seriens unga legendvarelse
    P.rect(5, 8, 22, 20, r[4]); P.rect(6, 9, 20, 18, H(GULD)); P.rect(7, 10, 18, 16, H(GRADDE)); P.rect(7, 22, 18, 4, H('#f2dca0'));
    // etiketten
    P.rect(4, 29, 24, 7, H(PLOMMON)); P.rect(4, 29, 24, 1, H(MALVA));
    for (let x = 6; x < 22; x += 2) P.px(x, 32, H(GULD));
    for (let x = 6; x < 18; x += 2) P.px(x + 1, 34, H('#a87020'));
    // toppen: tandad svetsfog som rivs av
    const dy = -Math.round(t * 12), dx = Math.round(t * 6);
    if (t > 0) {
      for (let x = 4; x < 28; x++) P.rect(x, 4, 1, 3, H(PLOMMON));
      if (t >= 0.5) for (const [x0, w] of [[6, 20], [8, 17]]) { P.rect(x0, 3 + (x0 === 8 ? 1 : 0), w, 3, H(GRADDE)); P.rect(x0, 3 + (x0 === 8 ? 1 : 0), w, 1, H(VIT)); P.rect(x0 + w - 1, 3, 1, 3, H('#c8a468')); }
      for (let x = 3; x < 29; x++) if ((x * 7) % 3 !== 0) P.px(x, 6, r[3]);
    }
    if (t < 1) {
      const y0 = 1 + dy, x0 = 3 + dx;
      P.rect(x0, y0 + 1, 26, 5, r[2]);
      for (let x = 0; x < 26; x += 2) { P.rect(x0 + x, y0 + 1, 1, 4, r[0]); }
      for (let x = 0; x < 26; x += 2) P.px(x0 + x, y0, r[0]);
      if (t > 0) for (let x = 0; x < 26; x++) if ((x * 7) % 3 === 0) P.px(x0 + x, y0 + 6, r[2]);
    }
    P.kontur();
    P.canvas(cv);
    const lv = varelse(maskot(e));   // seriens egen varelse i steg 1
    g.save(); g.beginPath(); g.rect(7, 10, 18, 16); g.clip();
    const vx = lv.width <= 18 ? Math.round(16 - lv.width / 2) : 25 - lv.width;
    g.drawImage(lv, vx, 25 - lv.height); g.restore();
    g.drawImage(elementIkon(e), 22, 29);
    return cv;
  });
}

// ---------- grossistens låda ----------
export function lada(e) {
  return minns('l' + e, () => {
    const r = R(ELEMENT[e].ramp);
    const S = Skiss(36, 24);
    const topp = S.M(['#f2dca0'], { flat: true }), fram = S.M(['#e2c27e', '#c8a062', '#a07c48', '#7c5a34'], { z: 2 }), sida = S.M(['#a07c48'], { flat: true });
    S.poly([[2, 6], [6, 2], [34, 2], [30, 6]], topp);
    S.rect(2, 6, 28, 16, fram);
    S.poly([[30, 6], [34, 2], [34, 18], [30, 22]], sida);
    const ren = S.render(false);
    ren.rect(13, 3, 16, 2, H('#c8a062'));
    ren.rect(5, 9, 15, 10, r[3]); ren.rect(6, 10, 13, 8, r[1]); ren.rect(6, 10, 13, 1, r[0]);
    ren.rect(8, 12, 9, 1, H(GRADDE)); ren.rect(8, 14, 6, 1, H(GRADDE));
    ren.rect(22, 9, 6, 9, r[3]); ren.rect(23, 10, 4, 7, r[1]); ren.px(23, 10, r[0]); ren.rect(23, 9, 4, 1, r[0]);
    ren.rect(2, 20, 28, 2, H('#a07c48'));
    ren.kontur();
    return ren.canvas();
  });
}

// ---------- ikoner 12×12 ----------
const IK = {
  mynt(P) { P.ellips(6, 6, 4.5, 4.5, H('#a87020')); P.ellips(6, 6, 3.5, 3.5, H('#f6d050')); P.rect(6, 4, 1, 5, H('#d8a030')); P.px(4, 3, H('#fff0a0')); P.px(3, 4, H('#fff0a0')); },
  rykte(P) { stjarna(P, 2, 2, '#fff0a0', '#d8a030'); P.px(5, 5, H('#fff8ec')); },
  album(P) { P.rect(2, 2, 8, 9, H('#7c4a2a')); P.rect(3, 2, 6, 8, H('#c8503e')); P.rect(3, 2, 6, 1, H('#e8705a')); P.rect(5, 4, 3, 3, H('#f2b33d')); P.px(5, 4, H('#fff0a0')); P.rect(2, 10, 8, 1, H('#f6e6cf')); },
  lager(P) { P.rect(2, 4, 8, 6, H('#c8a062')); P.rect(2, 4, 8, 1, H('#e2c27e')); P.rect(2, 2, 8, 2, H('#f2dca0')); P.rect(5, 2, 2, 8, H('#a07c48')); },
  oppna(P) { P.rect(3, 2, 6, 9, H('#d9643a')); P.rect(3, 2, 2, 9, H('#f2934a')); P.rect(3, 2, 6, 1, H('#ffd08a')); P.rect(4, 5, 4, 3, H('#f6e6cf')); P.px(5, 6, H('#f2b33d')); },
  duell(P) { P.rect(2, 3, 5, 7, H('#f6e6cf')); P.rect(3, 4, 3, 3, H('#d9643a')); P.rect(5, 2, 5, 7, H('#c8d4e8')); P.rect(6, 3, 3, 3, H('#3e92c8')); P.rect(5, 2, 5, 1, H('#fff8ec')); },
  butik(P) { P.rect(2, 4, 8, 7, H('#d9643a')); P.rect(2, 4, 8, 1, H('#f2934a')); P.rect(4, 1, 1, 3, H('#7a4f6a')); P.rect(7, 1, 1, 3, H('#7a4f6a')); P.rect(4, 1, 4, 1, H('#7a4f6a')); P.px(5, 7, H('#f2b33d')); P.px(6, 7, H('#f2b33d')); },
  install(P) { P.ellips(6, 6, 4, 4, H('#8a8278')); for (const [a, b] of [[6, 1], [6, 10], [1, 6], [10, 6], [2, 2], [9, 2], [2, 9], [9, 9]]) P.px(a, b, H('#8a8278')); P.ellips(6, 6, 3, 3, H('#b0a898')); P.ellips(6, 6, 1.2, 1.2, H('#443e3c')); P.px(4, 4, H('#d8d0c0')); },
  gava(P) { P.rect(2, 5, 8, 6, H('#c23e3a')); P.rect(2, 4, 8, 2, H('#e8604c')); P.rect(5, 4, 2, 7, H('#f6d050')); P.px(4, 2, H('#f6d050')); P.px(3, 3, H('#f6d050')); P.px(7, 2, H('#f6d050')); P.px(8, 3, H('#f6d050')); },
  vanner(P) { P.ellips(4, 4, 2, 2, H('#f4c098')); P.rect(2, 7, 5, 4, H('#5a90dc')); P.ellips(8, 5, 2, 2, H('#d8986e')); P.rect(6, 8, 5, 3, H('#6aa646')); },
  fler(P) { for (const [x, y, f] of [[2, 2, '#e8604c'], [7, 2, '#5a90dc'], [2, 7, '#67a63e'], [7, 7, '#f6d050']]) { P.rect(x, y, 3, 3, H(f)); P.px(x, y, H('#fff8ec')); } },
  las(P) { P.rect(4, 2, 4, 1, H('#8a8278')); P.rect(3, 3, 1, 3, H('#8a8278')); P.rect(8, 3, 1, 3, H('#8a8278')); P.rect(2, 5, 8, 6, H('#d8a030')); P.rect(2, 5, 8, 1, H('#f6d050')); P.rect(5, 7, 2, 2, H('#6e4a18')); },
  bock(P) { P.linje(2, 6, 4, 8, H('#67a63e')); P.linje(4, 8, 9, 3, H('#67a63e')); P.linje(2, 7, 4, 9, H('#4c8a36')); P.linje(4, 9, 9, 4, H('#4c8a36')); },
  dela(P) { P.ellips(3, 6, 1.5, 1.5, H('#5a90dc')); P.ellips(8, 3, 1.5, 1.5, H('#5a90dc')); P.ellips(8, 9, 1.5, 1.5, H('#5a90dc')); P.linje(3, 6, 8, 3, H('#3d6cb8')); P.linje(3, 6, 8, 9, H('#3d6cb8')); },
  kalender(P) { P.rect(2, 3, 8, 8, H('#fff8ec')); P.rect(2, 3, 8, 2, H('#c23e3a')); P.px(4, 2, H('#7a4f6a')); P.px(7, 2, H('#7a4f6a')); for (const [a, b] of [[3, 6], [5, 6], [7, 6], [3, 8], [5, 8]]) P.px(a, b, H('#8a8278')); P.px(7, 8, H('#d9643a')); },
  kassa(P) { P.rect(2, 5, 8, 6, H('#a46a3a')); P.rect(2, 5, 8, 1, H('#c98e52')); P.rect(3, 2, 5, 3, H('#d8d0c0')); P.rect(4, 3, 3, 1, H('#67a63e')); P.rect(3, 7, 6, 1, H('#f6d050')); },
  topp(P) { P.rect(3, 2, 6, 4, H('#f6d050')); P.rect(3, 2, 2, 4, H('#fff0a0')); P.rect(4, 6, 4, 1, H('#d8a030')); P.rect(5, 7, 2, 2, H('#d8a030')); P.rect(3, 9, 6, 2, H('#a87020')); P.px(2, 3, H('#d8a030')); P.px(9, 3, H('#d8a030')); },
  lek(P) { P.rect(4, 2, 6, 8, H('#7a4f6a')); P.rect(3, 3, 6, 8, H('#9a6a88')); P.rect(2, 4, 6, 7, H('#f6e6cf')); P.rect(3, 5, 4, 3, H('#d9643a')); P.rect(3, 9, 4, 1, H('#c8a468')); },
  paus(P) { P.rect(3, 2, 2, 8, H('#f6e6cf')); P.rect(7, 2, 2, 8, H('#f6e6cf')); P.px(3, 2, H('#fff8ec')); P.px(7, 2, H('#fff8ec')); },
  hjarta(P) { P.ellips(4, 4.5, 2.5, 2.5, H('#e8604c')); P.ellips(8, 4.5, 2.5, 2.5, H('#e8604c')); for (let y = 5; y < 10; y++) P.rect(2 + (y - 5), y, 9 - 2 * (y - 5), 1, H('#e8604c')); P.px(3, 3, H('#ff9a84')); },
  pil(P) { P.rect(2, 5, 5, 2, H('#f6e6cf')); for (let i = 0; i < 4; i++) P.rect(6 + i, 2 + i, 1, 8 - 2 * i, H('#f6e6cf')); },
  diamant(P) { P.rect(4, 2, 4, 1, H('#9ae0f0')); P.rect(3, 3, 6, 1, H('#5ab8e0')); P.rect(2, 4, 8, 2, H('#5ab8e0')); for (let y = 6; y < 10; y++) P.rect(3 + (y - 6), y, 6 - 2 * (y - 6), 1, H('#3a8ac8')); P.px(4, 3, H('#e0f8ff')); P.px(3, 4, H('#e0f8ff')); P.px(6, 6, H('#9ae0f0')); },
  okand(P) { P.rect(4, 2, 4, 1, H('#f6e6cf')); P.rect(8, 3, 1, 2, H('#f6e6cf')); P.rect(6, 5, 2, 1, H('#f6e6cf')); P.rect(6, 6, 1, 2, H('#f6e6cf')); P.rect(6, 9, 1, 1, H('#f6e6cf')); P.px(3, 3, H('#f6e6cf')); },
};
export function ikon(namn) {
  return minns('i' + namn, () => {
    const P = A().Pix(12, 12);
    (IK[namn] || IK.okand)(P);
    P.kontur();
    return P.canvas();
  });
}

// ---------- elementtecknen 8×8 ----------
const EI = [
  (P) => { P.ellips(4, 5, 2, 2, H('#f08a38')); P.rect(3, 2, 2, 3, H('#f08a38')); P.px(4, 1, H('#f8c848')); P.px(5, 3, H('#f08a38')); P.px(4, 5, H('#fff4a8')); P.px(4, 4, H('#f8c848')); },
  (P) => { P.ellips(4, 4, 2.5, 1.6, H('#67a63e')); P.linje(2, 6, 6, 2, H('#2e5a28')); P.px(2, 3, H('#b8e070')); P.px(3, 2, H('#b8e070')); },
  (P) => { P.linje(5, 1, 3, 4, H('#f6d050')); P.linje(3, 4, 5, 4, H('#f6d050')); P.linje(5, 4, 3, 6, H('#f6d050')); P.px(4, 1, H('#fff4a8')); },
  (P) => { P.ellips(4, 5, 2, 2, H('#4cb0cc')); P.px(4, 2, H('#4cb0cc')); P.rect(3, 3, 3, 1, H('#4cb0cc')); P.px(3, 4, H('#e0fcff')); },
  (P) => { P.ellips(4, 4, 2.5, 2.5, H('#e2c4f0')); P.ellips(5, 3.5, 2, 2, -1); for (const [a, b] of [[5, 2], [6, 3], [5, 3], [6, 4], [5, 4]]) P.px(a, b, -1); },
  // expansionen: en fallande stjärna
  (P) => { P.rect(3, 1, 1, 5, H('#f6d050')); P.rect(1, 3, 5, 1, H('#f6d050')); P.rect(2, 2, 3, 3, H('#f6d050')); P.px(3, 3, H('#fff8ec')); P.px(5, 5, H('#c8a8f0')); P.px(6, 6, H('#c8a8f0')); P.px(7, 7, H('#7a5cc8')); },
  // Kristall: en slipad kristall
  (P) => { P.rect(3, 1, 2, 1, H('#c4c8f8')); P.rect(2, 2, 4, 3, H('#9090e0')); P.rect(3, 5, 2, 1, H('#6458b0')); P.px(4, 6, H('#6458b0')); P.px(3, 2, H('#f0f4ff')); P.px(3, 3, H('#f0f4ff')); P.px(5, 3, H('#6458b0')); },
  // Korall: en grenig korall
  (P) => { P.rect(3, 3, 1, 4, H('#e8706c')); P.rect(1, 2, 1, 3, H('#e8706c')); P.rect(5, 1, 1, 4, H('#e8706c')); P.rect(1, 4, 3, 1, H('#e8706c')); P.rect(3, 4, 3, 1, H('#e8706c')); P.px(1, 2, H('#ffa894')); P.px(5, 1, H('#ffa894')); P.px(3, 3, H('#ffa894')); P.rect(2, 7, 4, 1, H('#a8485a')); },
];
export function elementIkon(e) {
  return minns('e' + e, () => {
    const P = A().Pix(8, 8);
    EI[e](P);
    // månen: skär ut en bit
    if (e === 4) { const d = P.d; for (const [a, b] of [[5, 2], [6, 3], [5, 3], [6, 4], [5, 4], [4, 2], [6, 2]]) d[b * 8 + a] = -1; }
    P.kontur();
    return P.canvas();
  });
}

export const _test = { KROPPAR, VF, GLANSER, KROPP };

// Stjärnryggarna (rapporten p6, eget köp): natthimmel med stjärnor och en månskära i en guldring
function stjarnRygg() {
  return minns('b_stjarna', () => {
    const P = A().Pix(48, 64), hash = A().hash;
    ram(P, ['#8ca8f8', '#4a5cd0', '#2e3490', '#1e2470', '#14143e']);
    P.rect(3, 3, 42, 58, H('#c8a040'));
    P.rect(4, 4, 40, 56, H('#161a4a'));
    for (let y = 4; y < 60; y++) P.rect(4, y, 40, 1, H(y < 22 ? '#161a4a' : y < 42 ? '#1c2258' : '#222a66'));
    for (let i = 0; i < 46; i++) {
      const x = 5 + Math.floor(hash(i, 31) * 38), y = 5 + Math.floor(hash(i, 32) * 54), s = hash(i, 33);
      P.px(x, y, H(s < 0.15 ? '#fff4b0' : s < 0.5 ? '#c8d4ff' : '#6a78c8'));
      if (s < 0.08) { P.px(x - 1, y, H('#8a98e0')); P.px(x + 1, y, H('#8a98e0')); P.px(x, y - 1, H('#8a98e0')); P.px(x, y + 1, H('#8a98e0')); }
    }
    const cx = 24, cy = 32;
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; P.px(Math.round(cx + Math.cos(a) * 14), Math.round(cy + Math.sin(a) * 14), H(i % 2 ? '#c8a040' : GULD)); }
    P.ellips(cx, cy, 11, 11, H('#c8a040')); P.ellips(cx, cy, 10, 10, H('#1e2470'));
    P.ellips(cx - 1, cy, 7, 7, H('#fff4b0')); P.ellips(cx - 2, cy - 1, 5, 5, H('#fffbe0')); P.ellips(cx + 3, cy - 2, 6, 6, H('#1e2470'));
    for (const [a, b] of [[6, -6], [7, 4], [-6, 7]]) { P.px(cx + a, cy + b, H(VIT)); }
    for (const [sx, sy] of [[9, 9], [38, 9], [9, 54], [38, 54]]) { P.px(sx, sy, H('#fff4b0')); P.px(sx - 1, sy, H('#c8a040')); P.px(sx + 1, sy, H('#c8a040')); P.px(sx, sy - 1, H('#c8a040')); P.px(sx, sy + 1, H('#c8a040')); }
    return P.canvas();
  });
}

// ---------- inredningen (rapporten s6): sex saker som ställs på butiksgolvet ----------
// Ljuset från vänster ovanifrån, platta toner, sel-out-kontur. Mattan ligger på golvet och har ingen kontur.
export const INRED_STORLEK = { matta: [64, 18], mattaIkon: [32, 14], vaxt: [16, 28], soffa: [36, 22], lampa: [12, 34], akvarium: [32, 30], staty: [20, 32] };
export function inred(k) {
  return minns('inred_' + k, () => {
    const [w, h] = INRED_STORLEK[k], P = A().Pix(w, h);
    if (k === 'matta') {
      P.ellips(32, 9, 31, 8, 0x2e5a86); P.ellips(32, 9, 29, 7, 0x3e7eb4); P.ellips(32, 9, 25, 5, 0xf2b33d); P.ellips(32, 9, 24, 4, 0x5a9ac8);
      P.ellips(32, 9, 14, 2, 0x3e7eb4); P.rect(30, 8, 5, 2, 0xf2b33d);
      for (const x of [3, 61]) P.px(x, 9, 0xfff8ec);
      return P.canvas();
    }
    if (k === 'mattaIkon') {
      P.ellips(16, 7, 15, 6, 0x2e5a86); P.ellips(16, 7, 13, 5, 0x3e7eb4); P.ellips(16, 7, 10, 3, 0xf2b33d); P.ellips(16, 7, 9, 2, 0x5a9ac8); P.rect(15, 7, 3, 1, 0xf2b33d);
      return P.canvas();
    }
    if (k === 'vaxt') {
      P.rect(3, 18, 10, 9, 0xa8442c); P.rect(2, 17, 12, 3, 0xd9643a); P.rect(2, 17, 12, 1, 0xf28a5a); P.rect(4, 20, 2, 6, 0xc2573a);
      P.ellips(8, 10, 6, 7, 0x448a4a); P.ellips(6, 8, 4, 4, 0x62ac5e); P.ellips(11, 5, 3, 3, 0x62ac5e); P.ellips(4, 13, 3, 2, 0x62ac5e);
      P.px(5, 6, 0x9ad67e); P.px(6, 6, 0x9ad67e); P.px(10, 3, 0x9ad67e); P.px(3, 12, 0x9ad67e); P.px(12, 9, 0x2f6a3c); P.px(11, 13, 0x2f6a3c);
    }
    if (k === 'soffa') {
      P.rect(1, 3, 34, 11, 0x2e6e9e); P.rect(2, 4, 32, 2, 0x5aa6d6); P.rect(2, 6, 1, 7, 0x4a92c4);
      P.rect(0, 9, 36, 9, 0x3e86b8); P.rect(1, 10, 34, 2, 0x6cc4e4); P.rect(17, 11, 1, 6, 0x2e6e9e);
      P.rect(0, 7, 4, 11, 0x2e6e9e); P.rect(32, 7, 4, 11, 0x2e6e9e); P.rect(0, 7, 4, 1, 0x5aa6d6); P.rect(32, 7, 4, 1, 0x5aa6d6);
      P.rect(2, 18, 2, 3, 0x56321e); P.rect(32, 18, 2, 3, 0x56321e); P.rect(6, 5, 6, 4, 0xf2b33d); P.rect(6, 5, 6, 1, 0xfff0a0);
    }
    if (k === 'lampa') {
      P.rect(2, 30, 8, 3, 0x56321e); P.rect(3, 30, 6, 1, 0x7c4a2a); P.rect(5, 9, 2, 21, 0x7c4a2a); P.px(5, 12, 0xa46a3a);
      P.rect(1, 1, 10, 8, 0xd9a03a); P.rect(2, 1, 8, 1, 0xfff0a0); P.rect(1, 2, 3, 6, 0xf6d050); P.rect(0, 8, 12, 1, 0xc8862a);
      P.rect(4, 9, 4, 1, 0xfff8ec);
    }
    if (k === 'akvarium') {
      P.rect(1, 18, 30, 11, 0x7c4a2a); P.rect(1, 18, 30, 1, 0xa46a3a); P.rect(3, 21, 26, 6, 0x56321e); P.rect(15, 21, 1, 6, 0x7c4a2a);
      P.rect(2, 2, 28, 16, 0xb8ecf4); P.rect(3, 5, 26, 12, 0x3e92c8); P.rect(3, 5, 26, 1, 0x6cc4e4); P.rect(3, 15, 26, 2, 0xe8c98a);
      P.rect(6, 10, 1, 5, 0x448a4a); P.rect(7, 8, 1, 7, 0x62ac5e); P.rect(24, 9, 1, 6, 0x62ac5e); P.rect(25, 11, 1, 4, 0x448a4a);
      P.rect(1, 1, 30, 1, 0x56321e); P.rect(3, 3, 2, 1, 0xfff8ec);
    }
    if (k === 'staty') {
      P.rect(2, 22, 16, 9, 0xa89888); P.rect(2, 22, 16, 2, 0xd6c8b8); P.rect(2, 24, 2, 7, 0xc2b2a2); P.rect(15, 24, 3, 7, 0x887868);
      P.ellips(10, 17, 6, 4, 0xc8862a); P.ellips(9, 16, 4, 2, 0xf6d050);
      P.rect(13, 7, 3, 9, 0xc8862a); P.rect(13, 7, 1, 8, 0xf6d050); P.rect(13, 4, 6, 4, 0xf6d050); P.rect(17, 6, 2, 2, 0xc8862a); P.px(15, 5, 0x2a1c1e);
      P.linje(4, 9, 9, 14, 0xc8862a); P.linje(4, 9, 4, 14, 0xc8862a); P.rect(5, 11, 3, 3, 0xf6d050); P.linje(4, 17, 1, 20, 0xc8862a);
      P.px(13, 3, 0xfff0a0); P.px(17, 3, 0xfff0a0);
    }
    P.kontur();
    return P.canvas();
  });
}
