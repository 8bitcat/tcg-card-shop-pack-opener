// TCG Card Shop – kortgrafiken i Drömgården-stilen, allt ritat i kod med window.ARK (kit.js).
// Platta ytor, ramp med 3–4 toner, ljus uppifrån vänster, sel-out-kontur (ARK.Pix.kontur), varma färger.
// En bildpunkt = en canvaspixel. Inget skalas här; allt cachas första gången det ritas.
//
//   kortBild(id)        48×64 kortets framsida          svep(g, x, y, t)  skimmersvep över ett kort på x,y
//   baksida(holo)       48×64 kortets baksida           silhuett(id)      48×64 kort man inte har
//   varelse(id)         varelsen ensam (≤ 40×30)        paket(e, rivet)   32×44 boosterpaket
//   Omritat 2026-12-22 (Opus 5.6): landskap bakom varelserna, volym i kropparna, nya ramar, folie, ikoner och inredning.
//   lada(e)             36×24 grossistens kartong       ikon(namn)        12×12   elementIkon(e) 8×8
import { KORT, ELEMENT, KROPP, SALLSYNT, GLANSER, TEMAN, EXP, maskot, stilAv, statsAv, FORMER } from './kort.js';
import { text, textW, wrap } from './font.js';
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
        // volymen (omritningen 2026-12-22): var i materialets egen form pixeln ligger, uppifrån vänster till nerifrån höger
        let l = x, r = x, o = y, n2 = y;
        while (mat[y * w + l - 1] === m && l > 0) l--; while (r < w - 1 && mat[y * w + r + 1] === m) r++;
        while (o > 0 && mat[(o - 1) * w + x] === m) o--; while (n2 < h - 1 && mat[(n2 + 1) * w + x] === m) n2++;
        const bw = r - l + 1, bh = n2 - o + 1, u = (x - l + 0.5) / bw, v = (y - o + 0.5) / bh;
        let s = 0.36 * u + 0.64 * v;
        if (S.yta === 'pals' && bw > 4 && bh > 4) s += ((x + y * 2) % 5 === 0 ? 0.13 : (x * 3 + y) % 7 === 0 ? -0.12 : 0);      // pälstofsar
        else if (S.yta === 'fjall' && bw > 4 && bh > 3) s += ((x + (y % 4 < 2 ? 0 : 2)) % 4 === 0 && y % 2 === 0 ? 0.15 : 0);   // fjäll
        let t = bw < 3 || bh < 3 ? 1.5 : s < 0.2 ? 0.5 : s < 0.34 ? 1 : s < 0.62 ? 1.5 : s < 0.8 ? 2 : 2.5;
        if (!dn || !rt) t = Math.max(t, 2);
        if (!dn && !rt && M.r.length > 3) t = 3;
        if (!up || (!lf && dn)) t = 0;
        for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
          const n = S.get(x + dx, y + dy);
          if (n && n !== m && !mats[n].flat && mats[n].z > M.z) { t = Math.min(3, Math.max(t, 2) + 0.5); break; }
        }
        // sex toner ur rampens fyra: ljus, ljus+, bas, bas-, skugga, mörk
        const R4 = M.r, sist = R4.length - 1, mix = A().mix, ton = t === 0 ? R4[0] : t === 0.5 ? mix(R4[0], R4[1], 0.45) : t === 1 ? mix(R4[0], R4[1], 0.75) : t === 1.5 ? R4[1] : t === 2 ? mix(R4[1], R4[Math.min(2, sist)], 0.6) : t === 2.5 ? R4[Math.min(2, sist)] : R4[Math.min(3, sist)];
        P.px(x, y, ton);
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
  v.S.yta = ['bjorn', 'rav', 'katt', 'uggla', 'hjort'].includes(c.form) ? 'pals' : ['odla', 'mal', 'orm'].includes(c.form) ? 'fjall' : '';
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

// ---------- bakgrunder i kortets bildfönster (40×30): ett litet landskap per element, tema och serie ----------
const FLYGER = (c) => c.form === 'mal' || (c.form === 'uggla' && c.steg === 3);
function bakgrund(P, ox, oy, e, c) {
  const { hash, mix } = A(), id = c ? c.id : 0;
  const px = (x, y, f, al) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < 40 && y < 30) P.px(ox + x, oy + y, typeof f === 'number' ? f : H(f), al); };
  const R4 = (x, y, w, h, f, al) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, f, al); };
  const boll = (cx, cy, rx, ry, f, al) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if (x * x / (rx * rx + .4) + y * y / (ry * ry + .4) <= 1) px(cx + x, cy + y, f, al); };
  const himmel = (F, h = 24) => { const n = F.length, b = h / n; F.forEach((f, i) => { R4(0, Math.round(i * b), 40, Math.ceil(b) + 1, f); if (i) for (let x = 0; x < 40; x++) if ((x + i) % 3 === 0) px(x, Math.round(i * b) - 1, f); }); };
  const berg = (bas, hojd, f, ljus, fas, br = 13) => { for (let x = 0; x < 40; x++) { const u = Math.abs(((x + fas) % br) - br / 2) / (br / 2), hh = Math.round(hojd * (1 - u) + hash(x >> 1, fas) * 2); R4(x, bas - hh, 1, hh, f); if (((x + fas) % br) < br / 2 && hh > 1) R4(x, bas - hh, 1, Math.max(1, hh >> 1), ljus); } };
  const gran = (x, y, h, F) => { R4(x, y - 1, 1, 2, '#5a3a24'); for (let j = 0; j < h; j++) { const b = (j % 3) + (j >> 2); R4(x - b, y - h + j - 1, b * 2 + 1, 1, F[1]); px(x - b, y - h + j - 1, F[0]); px(x + b, y - h + j - 1, F[2]); } };
  const lov = (cx, cy, r, F) => { boll(cx, cy, r, r - 1, F[2]); boll(cx - 1, cy - 1, r - 1, r - 2, F[1]); for (let i = 0; i < r * 2; i++) px(cx - r + 1 + hash(i, cx) * r * 1.6, cy - r + 1 + hash(i, cy) * r * 1.3, i % 3 ? F[0] : F[2]); };
  const stjarnor = (n, h, F) => { for (let i = 0; i < n; i++) { const x = Math.floor(hash(i + id, 10) * 40), y = Math.floor(hash(i, 11 + id) * h); px(x, y, F[i % F.length]); if (i % 6 === 0) { px(x - 1, y, F[1], 0.7); px(x + 1, y, F[1], 0.7); px(x, y - 1, F[1], 0.7); px(x, y + 1, F[1], 0.7); } } };
  const mark = (y, F, tuvor = true) => { R4(0, y, 40, 30 - y, F[1]); for (let x = 0; x < 40; x++) if (hash(x, y) > 0.4) px(x, y - 1, F[0]); R4(0, y, 40, 1, F[0]); R4(0, 28, 40, 2, F[2]); if (tuvor) for (let i = 0; i < 12; i++) { const x = hash(i, 40 + id) * 40, yy = y + 2 + hash(i, 41) * (26 - y); px(x, yy, F[i % 2 ? 0 : 2]); px(x + 1, yy, F[i % 2 ? 0 : 2]); } };
  const tm = c && c.tema != null ? TEMAN[c.tema].id : c && c.ny != null ? 'ny' + c.ny : null;
  if (tm === 'frost') {
    himmel(['#1e3466', '#2a4c86', '#3e6ca4', '#6a9cc8', '#a8cce4']);
    for (let x = 0; x < 40; x++) { const y = 5 + Math.sin(x * 0.28 + id) * 2.5; for (let j = 0; j < 7; j++) px(x, y + j, j < 2 ? '#c8fff0' : j < 4 ? '#7ce0d0' : '#b49cf0', j < 2 ? 0.75 : 0.45); }
    stjarnor(9, 9, ['#ffffff', '#d8ecff']); berg(23, 9, '#7ea4c8', '#dceefa', 4, 15); for (const [x, h] of [[3, 10], [8, 7], [33, 8], [37, 11]]) gran(x, 24, h, ['#ffffff', '#5a90a8', '#3a6a88']);
    mark(23, ['#ffffff', '#e0f0fa', '#b0d0e6']); for (let i = 0; i < 10; i++) px(hash(i, 50 + id) * 40, hash(i, 51) * 22, '#ffffff');
  } else if (tm === 'blom') {
    himmel(['#a8dcf0', '#c0e8f4', '#e0f2f0', '#fce8ec']); boll(9, 6, 4, 2, '#ffffff'); boll(12, 7, 5, 2, '#ffffff'); berg(23, 6, '#a8d4a0', '#c8e8b0', 2, 17);
    R4(33, 9, 3, 15, '#8a5a44'); R4(33, 9, 1, 15, '#b07a5c'); R4(29, 11, 5, 1, '#8a5a44'); lov(34, 6, 7, ['#ffe4f0', '#f6a8c8', '#d8709e']); lov(27, 8, 4, ['#ffe4f0', '#f6a8c8', '#d8709e']); lov(39, 10, 4, ['#ffe4f0', '#f6a8c8', '#d8709e']); lov(2, 14, 4, ['#ffe4f0', '#f6a8c8', '#d8709e']); R4(2, 17, 1, 7, '#8a5a44');
    mark(23, ['#b8e078', '#8cc458', '#5e9a44']); for (let i = 0; i < 14; i++) { const x = hash(i, 60 + id) * 40, y = i < 7 ? hash(i, 61) * 22 : 24 + hash(i, 61) * 5; px(x, y, i % 2 ? '#f6a8c8' : '#ffe4f0'); px(x + 1, y, '#f6a8c8'); }
  } else if (tm === 'sol') {
    himmel(['#5cc0ec', '#84d4f0', '#b4e8f0', '#ffeeb0']); boll(31, 7, 6, 6, '#ffe890', 0.6); boll(31, 7, 4, 4, '#fff6c0'); for (let i = 0; i < 8; i++) { const a = i * 0.785; px(31 + Math.cos(a) * 8, 7 + Math.sin(a) * 8, '#fff6c0'); }
    berg(22, 6, '#e8b45c', '#f8d484', 6, 22); mark(22, ['#ffe08c', '#f0be5c', '#cc8e3c']);
    for (const x of [2, 7, 35, 39]) { R4(x, 17, 1, 9, '#5e9a3a'); px(x - 1, 21, '#7cbc50'); px(x + 1, 22, '#7cbc50'); boll(x, 15, 2, 2, '#ffd040'); R4(x - 1, 14, 2, 2, '#7a4a20'); px(x - 2, 13, '#fff0a0'); }
  } else if (tm === 'skord') {
    himmel(['#f0a868', '#f6bc80', '#fcd8a0', '#fff0c8']); boll(10, 9, 4, 4, '#fff8dc'); berg(23, 7, '#c07c4c', '#dc9c60', 3, 16);
    for (const [x, y, r] of [[34, 7, 7], [3, 11, 5]]) { R4(x, y + 2, 2, 22 - y, '#6e4226'); px(x, y + 6, '#96643c'); lov(x, y, r, ['#ffd080', '#e8853c', '#b4502a']); }
    mark(23, ['#e0b45c', '#b8843c', '#8a5a2c']); for (const [x, y] of [[8, 26], [33, 27]]) { boll(x, y, 3, 2, '#e07828'); R4(x - 1, y - 1, 1, 3, '#f8a850'); R4(x + 1, y - 2, 1, 4, '#b45420'); R4(x, y - 3, 1, 1, '#4c8a36'); } for (let i = 0; i < 9; i++) px(hash(i, 70 + id) * 40, hash(i, 71) * 24, i % 2 ? '#e8604c' : '#f6d050');
  } else if (tm === 'ny0') {   // kristallgrotta
    himmel(['#2c2460', '#3a3078', '#4a3e90', '#5c50a8'], 30); boll(20, 13, 13, 9, '#7468c4', 0.6); boll(20, 13, 8, 6, '#a098e4', 0.5);
    const kr = (x, y, h, b, lut) => { for (let j = 0; j < h; j++) { const w = j < b ? j + 1 : b; for (let i = 0; i < w; i++) px(x + i + (h - j) * lut - w / 2, y - h + j, i < w / 3 ? '#f0f4ff' : i < w * 0.66 ? '#b4b8f8' : '#6a5cc0'); } };
    kr(4, 29, 15, 5, 0.25); kr(10, 29, 8, 4, -0.1); kr(36, 29, 17, 5, -0.25); kr(30, 29, 9, 4, 0.1); kr(1, 29, 8, 3, 0); kr(39, 29, 9, 3, 0);
    for (let x = 0; x < 40; x += 5) { const h = 2 + Math.floor(hash(x, 5) * 6); for (let j = 0; j < h; j++) R4(x + (j >> 1), j, Math.max(1, 4 - j), 1, j < 2 ? '#201a4c' : '#2c2460'); }
    R4(0, 27, 40, 3, '#2c2460'); R4(0, 27, 40, 1, '#5c50a8'); stjarnor(8, 24, ['#ffffff', '#e0fff8']);
  } else if (tm === 'ny1') {   // korallrev
    himmel(['#8ee4e0', '#5cc8d4', '#3ca8c4', '#2c86ac'], 28); for (const x of [6, 18, 29]) for (let j = 0; j < 22; j++) R4(x - (j >> 1), j, 3, 1, '#d8fff4', 0.25);
    const ko = (x, y, h, F) => { R4(x, y - h, 2, h, F[1]); R4(x, y - h, 1, h, F[0]); for (let j = 3; j < h; j += 4) { const v = j % 8 === 3 ? 1 : -1; R4(x + (v > 0 ? 2 : -3), y - j, 3, 2, F[1]); R4(x + (v > 0 ? 4 : -3), y - j - 3, 2, 4, F[1]); px(x + (v > 0 ? 4 : -3), y - j - 3, F[0]); } px(x + 1, y - 1, F[2]); };
    ko(5, 28, 15, ['#ffd0c4', '#f07c78', '#a8485a']); ko(34, 28, 17, ['#ffe8a8', '#f6b84c', '#c07c2c']); ko(11, 28, 7, ['#f4c8f4', '#c07cd0', '#7a4c9c']); ko(29, 28, 8, ['#ffd0c4', '#f07c78', '#a8485a']);
    R4(0, 26, 40, 4, '#f0dca4'); for (let x = 0; x < 40; x++) if (hash(x, 9) > 0.5) px(x, 25, '#f0dca4'); R4(0, 28, 40, 2, '#d0b47c'); for (let i = 0; i < 9; i++) px(hash(i, 80 + id) * 40, hash(i, 81) * 22, '#e8fffc');
  } else if (e === 0) {   // vulkanen i skymningen
    himmel(['#3a1e42', '#64294e', '#98384e', '#cc5a48', '#f08c50', '#fcc070']);
    boll(8, 17, 5, 5, '#ffe8a0');
    for (let j = 0; j < 15; j++) { const b = 3 + j; R4(29 - b, 9 + j, b * 2, 1, j < 1 ? '#ffd060' : '#4a2234'); R4(29 - b, 9 + j, Math.max(1, b >> 1), 1, '#74344a'); }
    R4(27, 8, 5, 2, '#ffb040'); R4(28, 10, 2, 5, '#ff8c30'); R4(29, 14, 2, 5, '#f06a2a'); px(30, 19, '#ffb040'); px(31, 20, '#f06a2a'); boll(29, 5, 3, 2, '#5a3450'); boll(33, 3, 4, 2, '#5a3450'); boll(28, 4, 2, 1, '#8a5068');
    mark(23, ['#7a3a3c', '#4c2430', '#341824'], false); for (const [x, y, l] of [[2, 26, 6], [12, 28, 7], [27, 25, 5], [33, 28, 6]]) for (let i = 0; i < l; i++) { px(x + i, y + (i % 3 === 1 ? 1 : 0), i % 2 ? '#ffb040' : '#f06a2a'); }
    for (let i = 0; i < 9; i++) px(hash(i, 3 + id) * 40, hash(i, 4) * 20, i % 2 ? '#fff0a0' : '#ffa040');
  } else if (e === 1) {   // gläntan i skogen
    himmel(['#c4ecc8', '#dcf2c4', '#f6f4c4', '#fff4cc']);
    for (let i = 0; i < 6; i++) { const x = 3 + i * 7; R4(x, 6, 1, 17, '#9cc49c'); lov(x, 7 + (i % 2) * 2, 4, ['#c8e8b4', '#b0dca4', '#98c898']); }
    for (const x of [12, 22, 30]) for (let j = 0; j < 23; j++) R4(x - (j >> 1), j, 3, 1, '#fffbe0', 0.4);
    for (const [x, r] of [[3, 7], [37, 7]]) { R4(x - 1, 8, 4, 16, '#7c4a2a'); R4(x - 1, 8, 1, 16, '#b07842'); R4(x + 2, 8, 1, 16, '#5a3420'); px(x, 14, '#5a3420'); lov(x, 5, r, ['#b8e070', '#6cb048', '#387838']); }
    mark(23, ['#a8d65a', '#74b048', '#4c8a36']); for (const [x, y] of [[7, 25], [32, 26]]) { R4(x, y, 1, 2, '#fff4dc'); R4(x - 1, y - 1, 3, 1, '#e05a48'); px(x, y - 2, '#e05a48'); px(x - 1, y - 1, '#ffffff'); } for (let i = 0; i < 6; i++) px(hash(i, 6 + id) * 40, 25 + hash(i, 7) * 4, i % 2 ? '#fff0a0' : '#f592b8');
  } else if (e === 2) {   // åskan över kullarna
    himmel(['#2c3458', '#3c4870', '#546490', '#7484ac', '#a0b0c8']);
    for (const [x, y, r] of [[5, 4, 6], [13, 3, 6], [24, 2, 5], [32, 5, 7], [39, 3, 5]]) { boll(x, y + 1, r, r >> 1, '#4a5680'); boll(x, y, r, r >> 1, '#8290b4'); boll(x - 1, y - 1, r - 2, (r >> 1) - 1, '#b4c0d8'); }
    for (const b of [[[31, 8], [28, 13], [31, 13], [27, 21]], [[9, 8], [11, 12], [9, 12], [11, 17]]]) for (let i = 0; i + 1 < b.length; i++) { P.linje(ox + b[i][0] + 1, oy + b[i][1], ox + b[i + 1][0] + 1, oy + b[i + 1][1], H('#f6d050')); P.linje(ox + b[i][0], oy + b[i][1], ox + b[i + 1][0], oy + b[i + 1][1], H('#fffbe0')); }
    berg(24, 5, '#5a7068', '#7c9484', 5, 19); mark(23, ['#a4b47c', '#74885c', '#506444']); for (let i = 0; i < 12; i++) { const x = hash(i, 12 + id) * 40, y = 8 + hash(i, 13) * 14; px(x, y, '#d0dcec', 0.8); px(x - 1, y + 1, '#d0dcec', 0.8); px(x - 1, y + 2, '#d0dcec', 0.5); }
  } else if (e === 3) {   // under ytan
    himmel(['#6cc8e4', '#48a8d4', '#3088c0', '#246ca8', '#1c548c'], 28); for (let x = 0; x < 40; x++) if (x % 6 < 4) px(x, x % 6 === 1 || x % 6 === 2 ? 0 : 1, '#d8f8fc');
    for (const x of [9, 20, 33]) for (let j = 1; j < 22; j++) R4(x - (j >> 1), j, 3 + (j >> 3), 1, '#b8f0f8', 0.22);
    for (let x = 0; x < 40; x++) { const h = 4 + Math.round(3 * Math.abs(Math.sin(x * 0.24 + 1))); R4(x, 26 - h, 1, h, '#1c4a7c'); }
    for (const [x, h, f] of [[3, 14, 0], [6, 10, 1], [35, 13, 1], [38, 16, 0]]) for (let j = 0; j < h; j++) { const s = Math.round(Math.sin(j * 0.7 + x) * 1.2); R4(x + s, 28 - j, 2, 1, f ? '#48b078' : '#2e8a68'); px(x + s, 28 - j, f ? '#8ae09c' : '#58b888'); }
    R4(0, 26, 40, 4, '#ecd8a0'); for (let x = 0; x < 40; x++) if (hash(x, 19) > 0.5) px(x, 25, '#ecd8a0'); R4(0, 28, 40, 2, '#c8ac70'); boll(30, 26, 1, 1, '#f592b8'); px(12, 27, '#ffffff'); px(13, 27, '#f0b4c4');
    for (let i = 0; i < 8; i++) { const x = hash(i, 8 + id) * 38, y = 3 + hash(i, 9) * 19; px(x, y, '#e8fcff'); if (i % 3 === 0) { px(x + 2, y, '#98d8ec'); px(x + 1, y - 1, '#98d8ec'); px(x + 1, y + 1, '#98d8ec'); } }
  } else {                // månen över slottet
    himmel(['#1c1240', '#2a1a56', '#3c266c', '#56387e', '#7a508e']); stjarnor(15, 15, ['#fff8ec', '#d8b8f0', '#a88ad0']);
    boll(31, 8, 7, 7, '#8468a8', 0.5); boll(31, 8, 5, 5, '#fff0cc'); boll(32, 9, 4, 4, '#f4dcae'); px(30, 6, '#e0c48c'); px(33, 9, '#e0c48c'); px(31, 10, '#e0c48c');
    R4(3, 13, 3, 11, '#2c1a4c'); R4(9, 10, 4, 14, '#2c1a4c'); R4(5, 17, 5, 7, '#2c1a4c'); px(4, 11, '#2c1a4c'); R4(3, 12, 3, 1, '#2c1a4c'); R4(10, 8, 2, 2, '#2c1a4c'); px(10, 7, '#2c1a4c'); R4(4, 16, 1, 2, '#ffd880'); R4(11, 13, 1, 2, '#ffd880'); R4(7, 19, 1, 2, '#ffd880');
    berg(25, 4, '#33205a', '#46307a', 1, 11); for (const [x, h] of [[36, 9], [39, 7]]) gran(x, 25, h, ['#4a3478', '#2e1c50', '#22143e']);
    mark(24, ['#8466ac', '#543a80', '#38265c']); for (let x = 0; x < 40; x++) if (Math.sin(x * 0.5 + id) > 0) px(x, 22, '#b498d0', 0.55);
  }
  // Stjärnfallet: samma platser under en regnbågsljus stjärnhimmel med fallande stjärnor
  if (c && c.exp) for (const [sx, sy] of [[33, 2], [15, 1], [24, 8]]) for (let i = 0; i < 8; i++) { px(sx - i, sy + (i >> 1), i ? ['#fff4b0', '#c8b0f8', '#8ca8f8'][Math.min(2, i >> 2)] : '#ffffff', i ? 0.9 - i * 0.08 : 1); if (!i) { px(sx + 1, sy, '#fff4b0'); px(sx, sy - 1, '#fff4b0'); px(sx, sy + 1, '#fff4b0'); } }
  // legendarerna står i en strålkrans, glanskorten i ett skimmer
  if (c && c.sallsynt === 'legend') for (let y = 0; y < 30; y++) for (let x = 0; x < 40; x++) { const a = Math.atan2(y - 16, x - 20), r = Math.hypot(x - 20, y - 16); if (r > 7 && Math.floor((a + Math.PI) / (Math.PI / 9)) % 2 === 0) px(x, y, '#ffe880', r < 15 ? 0.42 : 0.26); }
  if (c && c.sallsynt === 'glans') for (let y = 0; y < 30; y++) for (let x = 0; x < 40; x++) if ((x + y * 2 + id) % 17 < 3) px(x, y, REGNBAGE[Math.floor((x + y * 2 + id) / 17) % 7], 0.34);
  if (c && !FLYGER(c)) P.skugga(ox + 20, oy + 28, c.steg === 1 ? 7 : 11, 1, 0.38);
  if (c && GLANSER(c.sallsynt)) for (let i = 0; i < 6; i++) { const x = 2 + Math.floor(hash(c.id, i) * 36), y = 2 + Math.floor(hash(i, c.id) * 15), g2 = c.sallsynt === 'legend' ? GULD : '#e0f0ff'; px(x, y, '#ffffff'); px(x - 1, y, g2); px(x + 1, y, g2); px(x, y - 1, g2); px(x, y + 1, g2); }
  // fönstrets inre skugga (ljuset kommer uppifrån vänster)
  for (let x = 0; x < 40; x++) P.px(ox + x, oy, mix(P.get(ox + x, oy), 0x1c1220, 0.4)); for (let y = 0; y < 30; y++) P.px(ox, oy + y, mix(P.get(ox, oy + y), 0x1c1220, 0.4));
}

// ---------- kortets ram ----------
const RAMP_GLANS = ['#ffffff', '#dfe6f4', '#a8b4d0', '#6c7898', '#3c4460'];
const RAMP_LEGEND = ['#fff8c8', '#fadc68', '#dca434', '#a06a20', '#5c3c14'];
const REGNBAGE = ['#ff9a84', '#ffd08a', '#fff0a0', '#a8e67a', '#8ee0ec', '#a8c0ff', '#e0b8f0'];
function ram(P, ramp, regnbage = false) {
  const r = R(ramp), { mix } = A();
  P.rect(1, 0, 46, 64, r[4]); P.rect(0, 1, 48, 62, r[4]);
  P.rect(1, 1, 46, 62, r[1]);
  if (regnbage) for (let y = 1; y < 63; y++) for (let x = 1; x < 47; x++) { const k = Math.floor((x + y) / 5); P.px(x, y, mix(r[1], H(REGNBAGE[k % 7]), 0.6)); }
  P.rect(2, 1, 44, 1, r[0]); P.rect(1, 2, 1, 60, r[0]);
  P.rect(2, 62, 44, 1, r[3]); P.rect(46, 2, 1, 60, r[3]); P.rect(3, 61, 43, 1, r[2]); P.rect(45, 3, 1, 58, r[2]);
}
function horn(P, r) {   // hörnbeslag på sällsynta kort
  for (const [x, y, sx, sy] of [[1, 1, 1, 1], [46, 1, -1, 1], [1, 62, 1, -1], [46, 62, -1, -1]]) { for (let i = 0; i < 6; i++) { P.px(x + sx * i, y, i < 5 ? r[0] : r[3]); P.px(x, y + sy * i, i < 5 ? r[0] : r[3]); if (i < 4) { P.px(x + sx * i, y + sy, r[2]); P.px(x + sx, y + sy * i, r[2]); } } P.px(x + sx, y + sy, 0xffffff); }
}
function stjarna(P, x, y, f1, f2) {   // 7×7 stjärna med mörk kant
  const pts = [[3, 0], [3, 1], [2, 2], [3, 2], [4, 2], [0, 3], [1, 3], [2, 3], [3, 3], [4, 3], [5, 3], [6, 3], [2, 4], [3, 4], [4, 4], [1, 5], [2, 5], [4, 5], [5, 5], [1, 6], [5, 6]];
  for (const [a, b] of pts) P.px(x + a, y + b, H(f2));
  for (const [a, b] of [[3, 1], [3, 2], [2, 3], [3, 3], [4, 3], [3, 4]]) P.px(x + a, y + b, H(f1));
}
// kostnaden: en slipad ametist i guldfattning
function kostnad(B, x, y) {
  B.ellips(x + 5, y + 5, 5, 5, H('#2e1846')); B.ellips(x + 5, y + 5, 4, 4, H('#d09a30')); B.rect(x + 3, y + 1, 4, 1, H('#fff0a0')); B.rect(x + 1, y + 3, 1, 3, H('#fff0a0'));
  B.ellips(x + 5, y + 5, 3, 3, H('#6a3ea0')); B.rect(x + 3, y + 2, 4, 1, H('#a874d0')); B.rect(x + 2, y + 3, 1, 3, H('#a874d0')); B.rect(x + 4, y + 8, 3, 1, H('#4a2878'));
}
// anfallet: en sköld i orange. livet: ett hjärta. Båda 12×12.
const SKOLD = ['.####.####..', '###########.', '###########.', '###########.', '###########.', '###########.', '###########.', '.#########..', '.#########..', '..#######...', '...#####....', '.....#......'];
const HJARTA = ['..###..###..', '.#####.#####', '############', '############', '############', '############', '############', '.##########.', '.##########.', '..########..', '...######...', '.....##.....'];
export function markeStat(B, x, y, liv) {
  const M = liv ? HJARTA : SKOLD, F = liv ? ['#ff9a84', '#e0504a', '#b43440', '#5e1428'] : ['#ffc88c', '#ec7c3c', '#c4542a', '#642414'];
  const på = (a, b) => M[b]?.[a] === '#';
  for (let b = -1; b < 13; b++) for (let a = -1; a < 13; a++) {
    if (på(a, b)) { const kant = !på(a, b - 1) || !på(a - 1, b), sk = !på(a, b + 1) || !på(a + 1, b); B.px(x + a, y + b, H(kant && b < 7 ? F[0] : sk || b > 8 ? F[2] : F[1])); }
    else if (på(a - 1, b) || på(a + 1, b) || på(a, b - 1) || på(a, b + 1)) B.px(x + a, y + b, H(F[3]));
  }
}
function adelsten(P, x, y, f) {   // sällsynthetens slipade sten, 5×5
  const c = H(f), { mix } = A(); for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const d = Math.abs(i) + Math.abs(j); if (d === 3) P.px(x + i, y + j, H('#2e1c20')); else if (d < 3) P.px(x + i, y + j, i + j < -1 ? 0xfff8ec : i + j < 0 ? mix(c, 0xffffff, 0.45) : i + j > 1 ? mix(c, 0x2a1c1e, 0.4) : c); }
}
export function kortBild(id) {
  return minns('k' + id, () => {
    const c = KORT[id], el = ELEMENT[c.e], legend = c.sallsynt === 'legend', glans = c.sallsynt === 'glans';
    const [cv, g] = duk(48, 64);
    const P = A().Pix(48, 64);
    const rampen = legend ? RAMP_LEGEND : stilAv(c) ? stilAv(c).ramp : glans ? RAMP_GLANS : el.ramp, rr = R(rampen), er = R(stilAv(c) ? stilAv(c).ramp : el.ramp);
    ram(P, rampen, glans);
    // ett litet mönster i ramen: elementets färg i prickar längs sidorna
    if (!glans) for (let y = 7; y < 60; y += 4) { P.px(2, y, legend ? er[1] : rr[2]); P.px(45, y + 2, legend ? er[1] : rr[3]); }
    // bildfönstret med en ljus list runt
    P.rect(3, 3, 42, 32, rr[4]);
    bakgrund(P, 4, 4, c.e, c);
    // textytan: pergament med rundade hörn
    P.rect(3, 35, 42, 18, rr[4]);
    P.rect(4, 36, 40, 16, H('#f8ead0')); P.rect(4, 36, 40, 1, H('#fff8ec')); P.rect(4, 37, 1, 14, H('#fff8ec')); P.rect(4, 51, 40, 1, H('#d8bc84')); P.rect(43, 37, 1, 14, H('#e0c890'));
    for (const [x, y] of [[4, 36], [43, 36], [4, 51], [43, 51]]) P.px(x, y, rr[4]);
    // nedre raden: elementets bricka, sällsynthetens sten och seriens märke
    P.rect(3, 53, 12, 10, er[4]); P.rect(4, 53, 10, 9, H('#fff4dc')); P.rect(4, 61, 10, 1, H('#d8bc84'));
    adelsten(P, 18, 58, SALLSYNT[c.sallsynt].farg);
    if (c.steg > 1 || GLANSER(c.sallsynt)) horn(P, c.sallsynt === 'ovanlig' ? [er[0], er[1], er[2], er[3]] : R(RAMP_LEGEND));
    if (c.exp) for (const [x, y] of [[1, 14], [46, 20], [1, 32], [46, 42], [22, 62], [28, 1]]) { P.px(x, y, 0xffffff); P.px(x, y - 1, H('#fff4b0')); P.px(x, y + 1, H('#fff4b0')); }
    P.canvas(cv);
    g.drawImage(varelseFull(id), 4, 4);
    g.drawImage(elementIkon(c.e), 5, 53);
    const B = A().Pix(48, 64);
    kostnad(B, 0, 0);
    markeStat(B, 23, 52, false); markeStat(B, 35, 52, true);
    if (glans) stjarna(B, 40, 1, VIT, '#6c7898');
    if (legend) stjarna(B, 40, 1, '#fff4b0', '#a06a20');
    g.drawImage(B.canvas(), 0, 0);
    text(g, String(c.kost), 6, 2, { align: 'c', color: '#ffffff', shadow: '#3a1e60' });
    const st = statsAv(id);
    text(g, String(st.atk), 29, 53, { align: 'c', color: '#ffffff', shadow: '#7a2e18' });
    text(g, String(st.liv), 41, 53, { align: 'c', color: '#ffffff', shadow: '#701c30' });
    // förmågans namn, på två rader när det är långt (duellen, Carl 19 dec)
    const fn = T(FORMER[c.form].namn), rader = textW(fn) <= 38 ? [fn] : wrap(fn, 38);
    if (rader.length === 1) text(g, fn, 24, 40, { align: 'c', color: '#5e3a2a' });
    else rader.slice(0, 2).forEach((s, i) => text(g, s, 24, 36 + i * 8, { align: 'c', color: '#5e3a2a' }));
    return cv;
  });
}

// kortets landskap ensamt (40×30), och kortet när det ligger på duellbordet (42×50): landskapet, varelsen och en list för siffrorna
export const landskap = (id) => minns('ls' + id, () => { const P = A().Pix(40, 30), c = KORT[id]; bakgrund(P, 0, 0, c.e, c); return P.canvas(); });
export function bordKort(id, vakt) {
  return minns('bk' + id + vakt, () => {
    const c = KORT[id], r = R(vakt ? RAMP_LEGEND : (stilAv(c) || ELEMENT[c.e]).ramp), P = A().Pix(42, 50);
    P.rect(1, 0, 40, 50, r[4]); P.rect(0, 1, 42, 48, r[4]); P.rect(1, 1, 40, 48, r[1]); P.rect(2, 1, 38, 1, r[0]); P.rect(1, 2, 1, 46, r[0]); P.rect(40, 2, 1, 47, r[3]); P.rect(2, 48, 39, 1, r[3]);
    P.rect(2, 2, 38, 33, r[4]); P.rect(2, 35, 38, 1, r[0]); P.rect(2, 36, 38, 11, r[2]); P.rect(15, 37, 12, 10, r[4]); P.rect(16, 38, 10, 8, H('#fff4dc'));
    if (vakt) horn({ px: (x, y, f) => P.px(x > 23 ? x - 6 : x, y > 31 ? y - 14 : y, f) }, r);
    const cv = P.canvas(), g = cv.getContext('2d'), L = landskap(id);
    g.drawImage(L, 1, 0, 38, 4, 2, 2, 38, 4); g.drawImage(L, 1, 0, 38, 30, 2, 4, 38, 30); g.drawImage(varelseFull(id), 1, 0, 38, 30, 2, 4, 38, 30);
    g.drawImage(elementIkon(c.e), 17, 38);
    return cv;
  });
}
// kortens baksida i litet, 8×11 (motståndarens hand)
export const miniRygg = () => minns('mr', () => { const P = A().Pix(8, 11); P.rect(0, 0, 8, 11, H('#2a1642')); P.rect(1, 1, 6, 9, H('#dca434')); P.rect(1, 1, 6, 1, H('#fff0a0')); P.rect(2, 2, 4, 7, H('#52307c')); P.rect(3, 4, 2, 3, H('#fadc68')); P.px(3, 4, H('#fff8dc')); return P.canvas(); });
// en energikristall 7×11: full, tom eller ännu inte upplåst
export const kristall = (typ) => minns('kr' + typ, () => { const P = A().Pix(7, 11), F = typ === 2 ? ['#e8fcff', '#7cd8f4', '#3c9cd8', '#1e5c9c'] : typ === 1 ? ['#b08aa8', '#7c5870', '#5c3e50', '#3a2430'] : ['#6c4a34', '#54361f', '#462a18', '#321c10']; for (let y = 0; y < 11; y++) { const b = y < 3 ? y + 1 : y > 7 ? 11 - y : 3.5; for (let x = 0; x < 7; x++) if (Math.abs(x - 3) < b) P.px(x, y, H(Math.abs(x - 3) >= b - 1 || y === 0 || y === 10 ? F[3] : x < 3 ? F[0] : x === 3 ? F[1] : F[2])); } if (typ === 2) P.px(2, 3, 0xffffff); return P.canvas(); });

// skimmersvepet över ett glänsande kort (ritas varje bildruta ovanpå kortBild)
export function svep(g, x, y, t) {
  const per = 1.6, fas = (t % per) / per, vag = 48 + 64 + 24;
  const p = Math.round(fas * vag) - 12;
  x = Math.round(x); y = Math.round(y);
  const a0 = g.globalAlpha;
  for (let yy = 1; yy < 63; yy++) {
    for (let k = 0; k < 7; k++) {
      const xx = p - Math.round(yy * 0.6) + k;
      if (xx < 1 || xx > 46) continue;
      g.globalAlpha = a0 * [0.16, 0.3, 0.5, 0.66, 0.5, 0.3, 0.16][k];
      g.fillStyle = k === 3 ? '#ffffff' : REGNBAGE[((yy >> 3) + k) % REGNBAGE.length];
      g.fillRect(x + xx, y + yy, 1, 1);
    }
  }
  // två gnistor som tänds i hörnen
  g.fillStyle = '#ffffff';
  for (const [sx, sy, f] of [[7, 14, 0], [41, 31, 0.5]]) { const s = Math.sin((t / per + f) * Math.PI * 2); if (s < 0.4) continue; g.globalAlpha = a0; const l = s > 0.8 ? 2 : 1; g.fillRect(x + sx - l, y + sy, l * 2 + 1, 1); g.fillRect(x + sx, y + sy - l, 1, l * 2 + 1); }
  g.globalAlpha = a0;
}

export function baksida(holo = false) {
  if (holo === 'stjarna') return stjarnRygg();
  return minns('b' + (holo ? 1 : 0), () => {
    const P = A().Pix(48, 64), { hash, mix } = A(), D = H('#3a2058'), D2 = H('#4c2c74');
    ram(P, holo ? RAMP_GLANS : ['#e0b8f0', '#a874d0', '#7a4ca8', '#52307c', '#2a1642'], holo);
    P.rect(3, 3, 42, 58, H('#5c3c14')); P.ram(3, 3, 42, 58, H('#dca434')); P.rect(3, 3, 42, 1, H('#fff0a0')); P.rect(3, 3, 1, 58, H('#fadc68'));
    P.rect(5, 5, 38, 54, D);
    // rutmönster med små blommor, i holo med regnbågsfärger
    for (let y = 5; y < 59; y++) for (let x = 5; x < 43; x++) {
      const a = (x + y) % 8, b = (x - y + 64) % 8, k = Math.floor((x + y) / 6) % 7;
      if (a === 0 || b === 0) P.px(x, y, holo ? mix(D2, H(REGNBAGE[k]), 0.75) : D2);
      else if (a === 4 && b === 4) P.px(x, y, holo ? 0xffffff : H('#8a5cb8'));
      else if (holo && (x + y) % 2) P.px(x, y, mix(D, H(REGNBAGE[k]), 0.32));
    }
    const cx = 24, cy = 32;
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, l = i % 2 ? 15 : 18; for (let q = 12; q < l; q++) P.px(Math.round(cx + Math.cos(a) * q), Math.round(cy + Math.sin(a) * q), q > l - 2 ? H('#fff0a0') : H('#dca434')); }
    P.ellips(cx, cy, 13, 13, H('#2a1642')); P.ellips(cx, cy, 12, 12, H('#a06a20')); P.ellips(cx - 1, cy - 1, 11, 11, H('#fadc68')); P.ellips(cx, cy, 10, 10, H('#52307c')); P.ellips(cx - 1, cy - 1, 9, 9, H('#7a4ca8'));
    // ögat med stjärnpupill
    P.ellips(cx, cy, 9, 5, H('#2a1642')); P.ellips(cx, cy, 8, 4, H('#fff8ec')); P.rect(cx - 6, cy + 2, 13, 1, H('#d8c8e8')); P.ellips(cx, cy, 4, 4, H('#a06a20')); P.ellips(cx, cy, 3, 3, H('#f6c040')); P.rect(cx - 2, cy - 2, 2, 2, H('#fff0a0'));
    for (const [a, b] of [[0, -2], [0, -1], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [0, 1], [0, 2]]) P.px(cx + a, cy + b, H('#2a1642'));
    P.px(cx - 3, cy - 3, 0xffffff); P.px(cx - 2, cy - 3, 0xffffff);
    for (const [sx, sy, vx, vy] of [[6, 6, 1, 1], [41, 6, -1, 1], [6, 57, 1, -1], [41, 57, -1, -1]]) { for (let i = 0; i < 7; i++) { P.px(sx + vx * i, sy, H('#dca434')); P.px(sx, sy + vy * i, H('#dca434')); } P.rect(Math.min(sx + vx, sx + vx * 3), Math.min(sy + vy, sy + vy * 3), 3, 3, H('#a06a20')); P.px(sx + vx * 2, sy + vy * 2, H('#fff0a0')); }
    if (holo) for (let i = 0; i < 12; i++) P.px(6 + Math.floor(hash(i, 21) * 36), 6 + Math.floor(hash(i, 22) * 52), H(VIT));
    return P.canvas();
  });
}

export function silhuett(id) {
  return minns('s' + id, () => {
    const c = KORT[id], el = stilAv(c) || ELEMENT[c.e], r = el.ramp, { mix } = A();
    const [cv, g] = duk(48, 64);
    // en tom plats i pärmen: en plastficka med kortets skugga
    const P = A().Pix(48, 64), pap = H('#e2cc98'), inre = mix(H(r[2]), H('#e8d4a4'), 0.62), mrk = mix(H(r[3]), H('#8a6a48'), 0.4);
    P.rect(1, 0, 46, 64, H('#b8945c')); P.rect(0, 1, 48, 62, H('#b8945c')); P.rect(1, 1, 46, 62, pap); P.rect(1, 1, 46, 1, H('#c8a468')); P.rect(1, 1, 1, 62, H('#c8a468')); P.rect(2, 62, 45, 1, H('#fff4dc')); P.rect(46, 2, 1, 60, H('#fff4dc'));
    P.rect(3, 3, 42, 32, mrk); P.rect(4, 4, 40, 30, inre); P.rect(4, 4, 40, 1, mix(inre, 0x52301e, 0.3)); P.rect(4, 4, 1, 30, mix(inre, 0x52301e, 0.3));
    for (let i = 0; i < 40; i += 4) { P.px(4 + i, 37, H('#c8a468')); P.px(4 + i, 51, H('#c8a468')); } for (let i = 0; i < 14; i += 4) { P.px(4, 37 + i, H('#c8a468')); P.px(43, 37 + i, H('#c8a468')); }
    P.canvas(cv);
    const [s, sg] = duk(40, 30);
    sg.drawImage(varelseFull(id), 0, 0);
    sg.globalCompositeOperation = 'source-in'; sg.fillStyle = A().css(mix(mrk, inre, 0.25)); sg.fillRect(0, 0, 40, 30);
    g.drawImage(s, 4, 4);
    text(g, '?', 24, 40, { align: 'c', color: '#9c7a48', shadow: '#fff4dc' });
    g.globalAlpha = 0.65; g.drawImage(elementIkon(c.e), 4, 53); g.globalAlpha = 1;
    return cv;
  });
}

// ---------- boosterpaketet ----------
// folien: blanka lodräta band som en rundad påse, och krusiga svetsfogar
export function folie(P, x, y, w, h, r) {
  const { mix, hash } = A();
  for (let i = 0; i < w; i++) {
    const u = i / (w - 1), c = u < 0.06 ? r[2] : u < 0.13 ? r[1] : u < 0.2 ? r[0] : u < 0.27 ? mix(r[0], r[1], 0.5) : u < 0.62 ? r[1] : u < 0.72 ? mix(r[1], r[2], 0.55) : u < 0.8 ? r[1] : u < 0.92 ? r[2] : r[3];
    P.rect(x + i, y, 1, h, c);
  }
  for (let i = 2; i < w - 2; i += 3) { const l = 2 + Math.floor(hash(i, w) * 5); P.rect(x + i, y, 1, l, r[hash(i, 3) > 0.5 ? 0 : 3]); const l2 = 2 + Math.floor(hash(i, h) * 4); P.rect(x + i, y + h - l2, 1, l2, r[hash(i, 4) > 0.5 ? 0 : 3]); }
}
export function fog(P, x, y, w, h, r, upp) {   // svetsfogen med tandad kant
  for (let i = 0; i < w; i++) { P.rect(x + i, y, 1, h, i % 2 ? r[1] : r[2]); P.px(x + i, y + 1, r[0]); P.px(x + i, y + h - 1, r[3]); if (i % 2) P.px(x + i, upp ? y - 1 : y + h, upp ? r[1] : r[3]); }
}
export function paket(e, rivet = 0) {
  const steg = Math.max(0, Math.min(4, Math.round(rivet * 4)));
  return minns(`p${e}_${steg}`, () => {
    const t = steg / 4, r = R(ELEMENT[e].ramp);
    const [cv, g] = duk(32, 44);
    const P = A().Pix(32, 44);
    folie(P, 3, 6, 26, 33, r); fog(P, 3, 38, 26, 4, r, false);
    // fönstret: solstrålar bakom seriens unga varelse, i guldram
    P.rect(5, 9, 22, 19, r[4]); P.rect(6, 10, 20, 17, H('#dca434')); P.rect(6, 10, 20, 1, H('#fff0a0')); P.rect(6, 10, 1, 17, H('#fadc68'));
    for (let y = 0; y < 15; y++) for (let x = 0; x < 18; x++) { const a = Math.atan2(y - 9, x - 9), s = Math.floor((a + Math.PI) / (Math.PI / 6)) % 2; P.px(7 + x, 11 + y, y > 11 ? r[2] : Math.hypot(x - 9, y - 8) < 5 ? H('#fffbe0') : s ? H('#fff0c4') : r[0]); }
    // namnbandet med stjärnor
    P.rect(2, 29, 28, 8, H('#2e1846')); P.rect(3, 30, 26, 6, H('#52307c')); P.rect(3, 30, 26, 1, H('#a874d0')); P.rect(3, 35, 26, 1, H('#3a2058'));
    for (let i = 0; i < 3; i++) { const x = 6 + i * 5; P.px(x, 32, H('#fff0a0')); P.rect(x - 1, 33, 3, 1, H('#f6d050')); P.px(x - 1, 34, H('#d8a030')); P.px(x + 1, 34, H('#d8a030')); }
    const dy = -Math.round(t * 12), dx = Math.round(t * 6);
    if (t > 0) {
      for (let x = 4; x < 28; x++) P.rect(x, 4, 1, 3, H('#2e1846'));
      if (t >= 0.5) for (const [x0, w] of [[6, 20], [8, 17]]) { P.rect(x0, 3 + (x0 === 8 ? 1 : 0), w, 3, H(GRADDE)); P.rect(x0, 3 + (x0 === 8 ? 1 : 0), w, 1, H(VIT)); P.rect(x0 + w - 1, 3, 1, 3, H('#c8a468')); }
      for (let x = 3; x < 29; x++) if ((x * 7) % 3 !== 0) P.px(x, 6, r[3]);
    }
    if (t < 1) { fog(P, 3 + dx, 2 + dy, 26, 5, r, true); if (t > 0) for (let x = 0; x < 26; x++) if ((x * 7) % 3 === 0) P.px(3 + dx + x, 7 + dy, r[2]); }
    P.kontur();
    P.canvas(cv);
    const lv = varelse(maskot(e));   // seriens egen varelse i steg 1
    g.save(); g.beginPath(); g.rect(7, 8, 18, 18); g.clip();
    const vx = lv.width <= 18 ? Math.round(16 - lv.width / 2) : 25 - lv.width;
    g.drawImage(lv, vx, 25 - lv.height); g.restore();
    g.drawImage(elementIkon(e), 21, 29);
    return cv;
  });
}

// ---------- grossistens låda: en öppen displaylåda med paketen i, 36×24 ----------
export function lada(e) {
  return minns('l' + e, () => {
    const r = R(ELEMENT[e].ramp), P = A().Pix(36, 24), K = R(['#f6deac', '#dcb478', '#be9058', '#946a3c', '#6c4a28']);
    // locket som är uppfällt, med seriens färg
    P.rect(4, 1, 28, 9, r[3]); P.rect(5, 2, 26, 7, r[1]); P.rect(5, 2, 26, 1, r[0]); for (let i = 0; i < 26; i++) if ((i >> 2) % 2) P.rect(5 + i, 3, 1, 5, r[2]);
    P.ellips(18, 5, 3, 2, H('#fff4dc')); P.px(18, 4, r[3]); P.rect(17, 5, 3, 1, r[3]); P.px(18, 6, r[3]);
    // paketens krusiga toppar
    for (let k = 0; k < 6; k++) { const x = 4 + k * 5; P.rect(x, 8, 4, 6, r[1]); P.px(x, 8, r[0]); P.px(x + 2, 8, r[0]); P.px(x + 1, 8, r[2]); P.px(x + 3, 8, r[2]); P.rect(x, 9, 1, 5, r[0]); P.rect(x + 3, 9, 1, 5, r[3]); }
    // lådan
    P.rect(2, 12, 32, 10, K[1]); P.rect(2, 12, 32, 1, K[0]); P.rect(2, 13, 1, 8, K[0]); P.rect(33, 13, 1, 9, K[3]); P.rect(2, 21, 32, 1, K[3]); P.rect(3, 20, 30, 1, K[2]);
    P.rect(7, 14, 22, 6, r[4]); P.rect(8, 15, 20, 4, r[1]); P.rect(8, 15, 20, 1, r[0]); P.rect(16, 14, 5, 6, r[4]); P.rect(17, 15, 3, 4, H('#fff4dc')); P.px(18, 16, r[3]); P.rect(17, 17, 3, 1, r[3]); P.rect(10, 17, 4, 1, r[3]); P.rect(23, 17, 4, 1, r[3]);
    P.kontur();
    return P.canvas();
  });
}

// ---------- ikoner: 12×12 (mynt, rykte, lås …) och 16×16 (navigeringen och menyn, IK16) ----------
const p4 = (P, L) => { for (const [x, y, w, h, f] of L) P.rect(x, y, w, h, H(f)); };
const IK = {
  mynt(P) { P.ellips(6, 6, 5, 5, H('#a86a1c')); P.ellips(5, 5, 4, 4, H('#fadc68')); P.ellips(6, 6, 3, 3, H('#e8b038')); p4(P, [[4, 1, 4, 1, '#fff4b0'], [1, 4, 1, 4, '#fff4b0'], [5, 4, 3, 1, '#fff0a0'], [5, 5, 1, 3, '#fff0a0'], [7, 5, 1, 3, '#a86a1c'], [5, 8, 3, 1, '#a86a1c'], [6, 5, 1, 3, '#fadc68']]); },
  rykte(P) { p4(P, [[5, 1, 2, 2, '#fff4b0'], [4, 3, 4, 1, '#fadc68'], [1, 4, 10, 1, '#fadc68'], [2, 5, 8, 1, '#fadc68'], [3, 6, 6, 1, '#f0c040'], [3, 7, 6, 1, '#f0c040'], [2, 8, 3, 1, '#e0a030'], [7, 8, 3, 1, '#e0a030'], [2, 9, 2, 1, '#c07c20'], [8, 9, 2, 1, '#c07c20'], [4, 4, 2, 2, '#ffffff'], [1, 4, 2, 1, '#fff4b0']]); },
  album(P) { p4(P, [[2, 1, 8, 10, '#8c2636'], [2, 1, 7, 9, '#d44c44'], [2, 1, 7, 1, '#ff9a84'], [2, 1, 2, 9, '#a83038'], [3, 10, 7, 1, '#fff4dc'], [5, 3, 3, 4, '#fadc68'], [5, 3, 3, 1, '#fff4b0'], [6, 5, 1, 1, '#a86a1c'], [3, 2, 1, 1, '#fadc68'], [3, 8, 1, 1, '#fadc68']]); },
  lager(P) { p4(P, [[1, 3, 10, 8, '#c8965a'], [1, 3, 10, 1, '#f6deac'], [1, 3, 1, 8, '#e4bc80'], [10, 4, 1, 7, '#946a3c'], [1, 10, 10, 1, '#946a3c'], [2, 1, 8, 2, '#e4bc80'], [5, 1, 2, 5, '#e06a44'], [5, 1, 1, 5, '#ff9a74'], [3, 8, 3, 1, '#6c4a28']]); },
  oppna(P) { p4(P, [[3, 1, 6, 10, '#ec7c3c'], [3, 1, 1, 10, '#ffc88c'], [8, 1, 1, 10, '#a8402c'], [3, 1, 6, 1, '#ffd8a0'], [4, 1, 1, 1, '#c4542a'], [6, 1, 1, 1, '#c4542a'], [3, 10, 6, 1, '#a8402c'], [4, 4, 4, 4, '#fff4dc'], [5, 5, 2, 2, '#f0b03c'], [5, 5, 1, 1, '#fff4b0']]); },
  duell(P) { p4(P, [[1, 3, 5, 8, '#5a3a24'], [1, 3, 5, 7, '#fff8ec'], [2, 4, 3, 3, '#ec7c3c'], [2, 4, 1, 1, '#ffd8a0'], [2, 8, 3, 1, '#d8bc84'], [6, 1, 5, 8, '#2a4a70'], [6, 1, 5, 7, '#fff8ec'], [7, 2, 3, 3, '#4c9ed2'], [7, 2, 1, 1, '#d8f4fc'], [7, 6, 3, 1, '#d8bc84'], [4, 9, 6, 1, '#fadc68'], [9, 10, 1, 1, '#a86a1c']]); },
  butik(P) { p4(P, [[1, 5, 10, 6, '#f6deac'], [1, 10, 10, 1, '#b07842'], [1, 1, 10, 4, '#d44c44'], [3, 1, 2, 4, '#fff8ec'], [7, 1, 2, 4, '#fff8ec'], [1, 1, 10, 1, '#ffb0a0'], [2, 5, 1, 1, '#a83038'], [6, 5, 1, 1, '#a83038'], [9, 5, 1, 1, '#a83038'], [2, 7, 3, 3, '#6cc4e4'], [2, 7, 3, 1, '#c8f0fc'], [7, 7, 3, 4, '#3e8648'], [9, 9, 1, 1, '#fadc68']]); },
  install(P) { for (const [a, b] of [[5, 0], [6, 0], [5, 11], [6, 11], [0, 5], [0, 6], [11, 5], [11, 6], [2, 2], [9, 2], [2, 9], [9, 9]]) P.px(a, b, H('#a8a094')); P.ellips(5.5, 5.5, 4.5, 4.5, H('#7c746c')); for (const [a, b] of [[2, 2], [9, 2], [2, 9], [9, 9]]) P.px(a, b, H('#b8b0a4')); p4(P, [[3, 2, 6, 8, '#a8a094'], [2, 3, 8, 6, '#a8a094'], [3, 2, 5, 1, '#ece4d8'], [2, 3, 1, 5, '#ece4d8'], [4, 4, 4, 4, '#4a443e'], [5, 5, 3, 3, '#2a1c1e'], [9, 4, 1, 5, '#7c746c'], [4, 9, 5, 1, '#7c746c']]); },
  gava(P) { p4(P, [[2, 5, 8, 6, '#c23e3a'], [2, 5, 1, 6, '#e8604c'], [9, 5, 1, 6, '#8c2636'], [1, 3, 10, 3, '#e8604c'], [1, 3, 10, 1, '#ff9a84'], [1, 5, 10, 1, '#8c2636'], [5, 3, 2, 8, '#fadc68'], [5, 3, 1, 8, '#fff4b0'], [3, 1, 2, 2, '#fadc68'], [7, 1, 2, 2, '#fadc68'], [4, 2, 1, 1, '#a86a1c'], [7, 2, 1, 1, '#a86a1c']]); },
  vanner(P) { p4(P, [[6, 2, 4, 4, '#d8945c'], [6, 1, 4, 2, '#5a3420'], [6, 7, 5, 4, '#52a058'], [6, 7, 5, 1, '#9ad67e'], [1, 3, 5, 4, '#f6caa0'], [1, 2, 5, 2, '#e8822e'], [1, 2, 3, 1, '#ffb85c'], [0, 7, 7, 4, '#4c86cc'], [1, 7, 5, 1, '#a8d0f8'], [6, 8, 1, 3, '#2c5490'], [2, 5, 1, 1, '#2a1c1e'], [4, 5, 1, 1, '#2a1c1e'], [7, 4, 1, 1, '#2a1c1e'], [9, 4, 1, 1, '#2a1c1e']]); },
  fler(P) { for (const [x, y, a, b, c] of [[1, 1, '#ff9a84', '#d44c44', '#8c2636'], [7, 1, '#b8d8ff', '#4c86cc', '#2c5490'], [1, 7, '#b8e070', '#5ea63e', '#387038'], [7, 7, '#fff4b0', '#f0bc40', '#a86a1c']]) p4(P, [[x, y, 4, 4, b], [x, y, 4, 1, a], [x, y, 1, 4, a], [x + 3, y + 1, 1, 3, c], [x + 1, y + 3, 3, 1, c]]); },
  las(P) { p4(P, [[4, 1, 4, 1, '#d8d0c0'], [3, 2, 1, 4, '#d8d0c0'], [8, 2, 1, 4, '#8a8278'], [7, 1, 1, 1, '#a8a094'], [2, 5, 8, 6, '#e0a030'], [2, 5, 8, 1, '#fff0a0'], [2, 5, 1, 6, '#fadc68'], [9, 6, 1, 5, '#a86a1c'], [2, 10, 8, 1, '#a86a1c'], [5, 7, 2, 2, '#5c3410'], [5, 9, 1, 1, '#5c3410']]); },
  bock(P) { for (const [x, y] of [[1, 6], [2, 7], [3, 8], [4, 9], [5, 8], [6, 7], [7, 6], [8, 5], [9, 4], [10, 3]]) { P.rect(x, y - 1, 1, 3, H('#4ea044')); P.px(x, y - 1, H('#a4e07c')); P.px(x, y + 1, H('#2e7034')); } },
  dela(P) { P.linje(3, 6, 8, 3, H('#d8ecff')); P.linje(3, 6, 8, 9, H('#d8ecff')); for (const [x, y] of [[2, 5], [7, 1], [7, 8]]) p4(P, [[x, y, 3, 3, '#ffffff'], [x + 2, y + 1, 1, 2, '#a8c8e8'], [x, y + 2, 3, 1, '#a8c8e8']]); },
  kalender(P) { p4(P, [[1, 2, 10, 9, '#fff8ec'], [1, 10, 10, 1, '#c8a468'], [10, 3, 1, 8, '#e0c890'], [1, 2, 10, 3, '#d44c44'], [1, 2, 10, 1, '#ff9a84'], [3, 0, 1, 3, '#7c746c'], [8, 0, 1, 3, '#7c746c'], [3, 6, 1, 1, '#8a8278'], [5, 6, 1, 1, '#8a8278'], [7, 6, 1, 1, '#8a8278'], [3, 8, 1, 1, '#8a8278'], [5, 7, 3, 2, '#fadc68'], [5, 7, 1, 1, '#fff8ec']]); },
  kassa(P) { p4(P, [[1, 4, 10, 7, '#9a6238'], [1, 1, 10, 4, '#c08248'], [2, 1, 8, 1, '#f0c890'], [1, 2, 1, 3, '#f0c890'], [1, 4, 10, 1, '#5a3420'], [1, 10, 10, 1, '#5a3420'], [2, 1, 1, 10, '#fadc68'], [9, 1, 1, 10, '#d09a30'], [5, 4, 2, 3, '#fff0a0'], [6, 5, 1, 2, '#a86a1c'], [3, 3, 6, 1, '#fadc68']]); },
  topp(P) { p4(P, [[3, 1, 6, 5, '#f6c848'], [3, 1, 6, 1, '#fff4b0'], [3, 1, 2, 5, '#fff0a0'], [8, 2, 1, 4, '#d09a30'], [1, 2, 2, 1, '#e0a83a'], [1, 3, 1, 2, '#e0a83a'], [9, 2, 2, 1, '#b87c24'], [10, 3, 1, 2, '#b87c24'], [4, 6, 4, 1, '#d09a30'], [5, 7, 2, 2, '#e0a83a'], [3, 9, 6, 2, '#8a5630'], [3, 9, 6, 1, '#d09a5c']]); },
  lek(P) { p4(P, [[4, 1, 7, 9, '#52307c'], [4, 1, 7, 1, '#b890dc'], [10, 2, 1, 8, '#3a2058'], [1, 2, 7, 9, '#8a6a48'], [1, 2, 7, 8, '#fff8ec'], [2, 3, 5, 4, '#ec7c3c'], [3, 4, 3, 2, '#ffd8a0'], [2, 8, 5, 1, '#c8a468'], [2, 3, 1, 1, '#ffe8c0']]); },
  paus(P) { p4(P, [[2, 2, 3, 8, '#fff8ec'], [7, 2, 3, 8, '#fff8ec'], [4, 2, 1, 8, '#d8c8ac'], [9, 2, 1, 8, '#d8c8ac']]); },
  hjarta(P) { p4(P, [[2, 2, 3, 1, '#ff9a84'], [7, 2, 3, 1, '#ff9a84'], [1, 3, 10, 3, '#e4504a'], [2, 6, 8, 1, '#e4504a'], [3, 7, 6, 1, '#c43a44'], [4, 8, 4, 1, '#c43a44'], [5, 9, 2, 1, '#9c2638'], [1, 3, 1, 2, '#ff9a84'], [2, 3, 2, 2, '#ffd0c4'], [9, 4, 2, 2, '#c43a44']]); },
  pil(P) { p4(P, [[1, 5, 6, 3, '#fff8ec'], [1, 7, 6, 1, '#d8c8ac']]); for (let i = 0; i < 4; i++) P.rect(6 + i, 2 + i, 1, 9 - 2 * i, H('#fff8ec')); },
  diamant(P) { p4(P, [[3, 1, 6, 1, '#e8fcff'], [2, 2, 8, 1, '#a8e8f8'], [1, 3, 10, 2, '#6cc8ec'], [2, 5, 8, 1, '#48a4dc'], [3, 6, 6, 1, '#48a4dc'], [4, 7, 4, 1, '#3684c4'], [5, 8, 2, 2, '#3684c4'], [1, 4, 10, 1, '#4cb0e0'], [4, 2, 2, 2, '#ffffff'], [2, 3, 2, 1, '#d8f8ff'], [7, 5, 2, 1, '#2a6cac'], [5, 5, 1, 3, '#a8e8f8']]); },
  okand(P) { p4(P, [[4, 1, 4, 1, '#fff8ec'], [3, 2, 2, 2, '#fff8ec'], [7, 2, 2, 3, '#fff8ec'], [5, 5, 3, 1, '#fff8ec'], [5, 6, 2, 1, '#fff8ec'], [5, 8, 2, 2, '#fff8ec']]); },
};
const IK16 = {
  lager(P) { p4(P, [[2, 5, 12, 9, '#d0a062'], [2, 5, 12, 1, '#f6deac'], [2, 6, 1, 8, '#ecc890'], [13, 6, 1, 8, '#946a3c'], [2, 13, 12, 1, '#946a3c'], [3, 2, 10, 3, '#ecc890'], [3, 2, 10, 1, '#fff0cc'], [7, 2, 2, 7, '#e06a44'], [7, 2, 1, 7, '#ff9a74'], [4, 10, 3, 1, '#6c4a28'], [4, 12, 5, 1, '#9a7040'], [10, 10, 2, 2, '#6c4a28'], [10, 10, 1, 1, '#fff4dc']]); },
  oppna(P) { p4(P, [[4, 2, 9, 12, '#ec7c3c'], [4, 2, 1, 12, '#c4542a'], [5, 2, 1, 12, '#ffc88c'], [12, 2, 1, 12, '#a8402c'], [4, 13, 9, 1, '#a8402c'], [6, 6, 5, 5, '#6e2a24'], [6, 6, 4, 4, '#fff4dc'], [7, 7, 2, 2, '#f0b03c'], [7, 7, 1, 1, '#fff4b0'], [6, 12, 5, 1, '#fadc68']]); for (let i = 4; i < 13; i++) { P.px(i, 2, H(i % 2 ? '#ffe0b0' : '#c4542a')); P.px(i, 1, i % 2 ? H('#ffd8a0') : -1); } p4(P, [[13, 3, 2, 1, '#fff4b0'], [14, 2, 1, 3, '#fff4b0'], [2, 5, 1, 1, '#fff4b0']]); },
  duell(P) { p4(P, [[1, 4, 7, 10, '#7a4a2c'], [1, 4, 7, 9, '#fff8ec'], [2, 5, 5, 4, '#ec7c3c'], [2, 5, 5, 1, '#ffc88c'], [3, 7, 3, 2, '#a8402c'], [2, 10, 5, 1, '#c8a468'], [2, 12, 3, 1, '#c8a468'], [8, 2, 7, 10, '#2c4a74'], [8, 2, 7, 9, '#fff8ec'], [9, 3, 5, 4, '#4c9ed2'], [9, 3, 5, 1, '#c8f0fc'], [10, 5, 3, 2, '#214e84'], [9, 8, 5, 1, '#c8a468'], [9, 10, 3, 1, '#c8a468'], [6, 11, 4, 3, '#fadc68'], [7, 10, 2, 5, '#fadc68'], [7, 11, 1, 2, '#fffbe0']]); },
  album(P) { p4(P, [[2, 2, 12, 12, '#7a2230'], [2, 2, 11, 11, '#d44c44'], [2, 2, 11, 1, '#ff9a84'], [2, 2, 2, 11, '#a83038'], [4, 13, 10, 1, '#fff4dc'], [13, 3, 1, 10, '#f0dcae'], [6, 4, 6, 7, '#8c2636'], [6, 4, 5, 6, '#fadc68'], [6, 4, 5, 1, '#fff4b0'], [7, 6, 3, 2, '#ec7c3c'], [8, 5, 1, 4, '#ec7c3c'], [3, 4, 1, 1, '#fadc68'], [3, 7, 1, 1, '#fadc68'], [3, 10, 1, 1, '#fadc68']]); },
  diamant(P) { p4(P, [[4, 2, 8, 1, '#e8fcff'], [3, 3, 10, 1, '#c0f0fc'], [2, 4, 12, 2, '#7cd0f0'], [2, 6, 12, 1, '#48a4dc'], [3, 7, 10, 1, '#5cb8e8'], [4, 8, 8, 1, '#48a4dc'], [5, 9, 6, 1, '#48a4dc'], [6, 10, 4, 1, '#3684c4'], [7, 11, 2, 2, '#3684c4'], [5, 3, 2, 2, '#ffffff'], [3, 4, 2, 1, '#ffffff'], [6, 7, 1, 3, '#c0f0fc'], [10, 7, 2, 1, '#2a6cac'], [9, 8, 2, 2, '#2a6cac'], [7, 4, 1, 2, '#ffffff'], [12, 1, 1, 3, '#ffffff'], [11, 2, 3, 1, '#ffffff']]); },
};
export function ikon(namn, stor = false) {
  if (stor && IK16[namn]) return minns('I' + namn, () => { const P = A().Pix(16, 16); IK16[namn](P); P.kontur(); return P.canvas(); });
  return minns('i' + namn, () => {
    const P = A().Pix(12, 12);
    (IK[namn] || IK.okand)(P);
    P.kontur();
    return P.canvas();
  });
}
// köpens bilder (32×32) i erbjudandena och bland mynten i Köp
const KB32 = {
  startlada(P) { p4(P, [[3, 13, 26, 16, '#c23e3a'], [3, 13, 2, 16, '#e8604c'], [27, 13, 2, 16, '#8c2636'], [3, 27, 26, 2, '#8c2636'], [2, 11, 28, 4, '#e8604c'], [2, 11, 28, 1, '#ff9a84'], [2, 14, 28, 1, '#8c2636'], [14, 11, 4, 18, '#fadc68'], [14, 11, 1, 18, '#fff4b0'], [17, 11, 1, 18, '#c8902c']]); for (const [x, a, b] of [[5, '#ec7c3c', '#ffc88c'], [12, '#4c9ed2', '#c8f0fc'], [20, '#74b048', '#c8ec90']]) p4(P, [[x, 2, 7, 9, a], [x, 2, 1, 9, b], [x, 2, 7, 1, b], [x + 2, 5, 3, 3, '#fff4dc']]); for (const [x, y] of [[8, 21], [22, 20]]) stjarna(P, x - 3, y - 3, '#fff4b0', '#dca434'); },
  myntficka(P) { P.ellips(16, 20, 10, 8, H('#7c4a2a')); P.ellips(15, 19, 9, 7, H('#b07842')); P.ellips(12, 16, 4, 3, H('#d8a468')); p4(P, [[10, 9, 12, 4, '#a46a3a'], [10, 9, 12, 1, '#e0b070'], [9, 12, 14, 2, '#fadc68'], [9, 13, 14, 1, '#b87c24']]); for (const [x, y] of [[12, 6], [18, 5], [15, 8]]) { P.ellips(x, y, 3, 3, H('#a86a1c')); P.ellips(x, y, 2, 2, H('#fadc68')); P.px(x - 1, y - 1, H('#fff4b0')); } P.ellips(16, 20, 4, 4, H('#a86a1c')); P.ellips(16, 20, 3, 3, H('#fadc68')); P.rect(16, 18, 1, 5, H('#c8902c')); },
  myntpase(P) { P.ellips(16, 21, 13, 9, H('#7c4a2a')); P.ellips(15, 20, 12, 8, H('#c08c50')); P.ellips(11, 17, 5, 4, H('#e4bc80')); p4(P, [[9, 8, 14, 5, '#b07842'], [9, 8, 14, 1, '#f0c890'], [8, 12, 16, 2, '#d44c44'], [8, 12, 16, 1, '#ff9a84']]); for (let i = 0; i < 5; i++) { const x = 8 + i * 4, y = i % 2 ? 4 : 6; P.ellips(x, y, 3, 3, H('#a86a1c')); P.ellips(x, y, 2, 2, H('#fadc68')); P.px(x - 1, y - 1, H('#fff4b0')); } P.ellips(16, 21, 5, 5, H('#a86a1c')); P.ellips(16, 21, 4, 4, H('#fadc68')); stjarna(P, 13, 18, '#fff8dc', '#c8902c'); },
  myntkista(P) { p4(P, [[2, 15, 28, 14, '#a0683c'], [2, 15, 28, 1, '#e0b070'], [2, 27, 28, 2, '#5a3420'], [2, 5, 28, 6, '#8a5630'], [3, 4, 26, 2, '#b07842'], [3, 4, 26, 1, '#e0b070'], [2, 10, 28, 1, '#432414'], [4, 15, 3, 14, '#fadc68'], [25, 15, 3, 14, '#d09a30'], [4, 4, 3, 7, '#fadc68'], [25, 4, 3, 7, '#d09a30'], [3, 20, 26, 1, '#74462a'], [3, 24, 26, 1, '#74462a']]); for (let i = 0; i < 9; i++) { const x = 5 + i * 2.8, y = 13 - (i % 3); P.ellips(x, y, 2, 2, H('#b87c24')); P.rect(x - 1, y - 1, 3, 2, H('#fadc68')); P.px(x - 1, y - 1, H('#fff8d8')); } p4(P, [[13, 16, 6, 7, '#fadc68'], [13, 16, 6, 1, '#fff4b0'], [15, 18, 2, 3, '#5c3410'], [18, 17, 1, 6, '#a86a1c']]); },
  glanshylla(P) { p4(P, [[5, 4, 22, 25, '#dca434'], [5, 4, 22, 1, '#fff4b0'], [5, 4, 1, 25, '#fff4b0'], [26, 5, 1, 24, '#8a5a1c'], [7, 6, 18, 20, '#7c222e'], [4, 2, 24, 3, '#fadc68'], [4, 2, 24, 1, '#fffbe0'], [13, 0, 6, 2, '#fadc68'], [15, 1, 2, 3, '#d44c44'], [4, 28, 24, 2, '#a86a1c']]); for (const y of [15, 25]) { P.rect(6, y, 20, 2, H('#fadc68')); P.rect(6, y + 1, 20, 1, H('#b87c24')); } [['#ec7c3c', '#ffc88c'], ['#4c9ed2', '#c8f0fc'], ['#a874d0', '#e8ccf8'], ['#74b048', '#c8ec90'], ['#f0bc40', '#fff4b0'], ['#e8706c', '#ffc8bc']].forEach(([a, b], i) => { const x = 8 + (i % 3) * 6, y = i < 3 ? 7 : 17; p4(P, [[x, y, 5, 8, a], [x, y, 1, 8, b], [x, y, 5, 1, b], [x + 2, y + 3, 2, 2, '#fff4dc']]); }); },
  samlarparm(P) { p4(P, [[4, 3, 24, 27, '#3a2058'], [4, 3, 23, 25, '#7a4ca8'], [4, 3, 23, 1, '#d0a8ec'], [4, 3, 4, 25, '#52307c'], [6, 28, 21, 2, '#fff4dc'], [27, 5, 1, 23, '#e0c890'], [11, 7, 13, 17, '#a86a1c'], [11, 7, 12, 16, '#fadc68'], [12, 8, 10, 14, '#3a2058'], [5, 7, 2, 2, '#fadc68'], [5, 14, 2, 2, '#fadc68'], [5, 21, 2, 2, '#fadc68']]); for (let i = 0; i < 10; i++) for (let j = 0; j < 14; j++) if ((i + j) % 6 < 2) P.px(12 + i, 8 + j, A().mix(H('#52307c'), H(REGNBAGE[Math.floor((i + j) / 4) % 7]), 0.7)); stjarna(P, 14, 12, '#fffbe0', '#dca434'); },
  butiksagare(P) { p4(P, [[3, 12, 26, 17, '#f3e0b2'], [3, 12, 1, 17, '#fff8ec'], [28, 12, 1, 17, '#c8a468'], [3, 27, 26, 2, '#8a8278'], [6, 16, 10, 8, '#5a3420'], [7, 17, 8, 6, '#6cc4e4'], [7, 17, 8, 1, '#d8f4fc'], [8, 19, 2, 4, '#ec7c3c'], [11, 19, 2, 4, '#74b048'], [19, 15, 7, 12, '#24544a'], [20, 16, 5, 11, '#4a9880'], [21, 17, 3, 4, '#a8e4f0'], [24, 22, 1, 2, '#fadc68'], [2, 6, 28, 6, '#d44c44'], [2, 6, 28, 1, '#ff9a84'], [8, 0, 16, 6, '#7c4a2a'], [9, 1, 14, 4, '#3a5e46']]); for (let i = 0; i < 28; i++) { if ((i >> 2) % 2) P.rect(2 + i, 6, 1, 6, H('#fff8ec')); if (i % 4 > 0 && i % 4 < 3) P.px(2 + i, 12, H((i >> 2) % 2 ? '#fff8ec' : '#a83038')); } P.rect(11, 2, 10, 1, H('#fadc68')); P.rect(11, 3, 7, 1, H('#fadc68')); },
};
KB32.rygg = (P) => { for (const [x, y, f] of [[3, 5, 0], [12, 3, 1]]) { p4(P, [[x, y, 17, 24, '#10103a'], [x + 1, y + 1, 15, 22, '#dca434'], [x + 1, y + 1, 15, 1, '#fff0a0'], [x + 2, y + 2, 13, 20, f ? '#24287c' : '#1c2058']]); for (let i = 0; i < 12; i++) P.px(x + 2 + Math.floor(A().hash(i, 5 + f) * 13), y + 2 + Math.floor(A().hash(i, 6 + f) * 20), H(i % 3 ? '#a8b4f4' : '#fff4b0')); } P.ellips(20, 15, 5, 5, H('#a06a20')); P.ellips(20, 15, 4, 4, H('#24287c')); P.ellips(19, 15, 3, 3, H('#fff0b0')); P.ellips(21, 14, 2, 2, H('#24287c')); };
KB32.vintertema = (P) => { KB32.butiksagare(P); p4(P, [[2, 6, 28, 6, '#4c86cc'], [2, 5, 28, 3, '#ffffff'], [8, 0, 16, 2, '#ffffff'], [3, 27, 26, 2, '#e8f4fc'], [2, 26, 6, 2, '#ffffff'], [24, 26, 6, 2, '#ffffff']]); for (let i = 2; i < 30; i += 3) P.rect(i, 8, 2, 1 + (i % 2), H('#ffffff')); for (const [x, y] of [[4, 2], [27, 3], [29, 16], [1, 18]]) P.px(x, y, H('#ffffff')); };
KB32.pass = (P) => { p4(P, [[3, 5, 26, 24, '#fff8ec'], [3, 27, 26, 2, '#c8a468'], [27, 6, 2, 22, '#e0c890'], [3, 5, 26, 7, '#7a4ca8'], [3, 5, 26, 1, '#d0a8ec'], [3, 11, 26, 1, '#52307c'], [8, 2, 2, 6, '#a8a094'], [22, 2, 2, 6, '#a8a094'], [8, 2, 1, 6, '#ece4d8'], [22, 2, 1, 6, '#ece4d8']]); for (let i = 0; i < 12; i++) P.rect(6 + (i % 4) * 5, 14 + Math.floor(i / 4) * 4, 3, 2, H(i < 6 ? '#74b048' : '#d8c8ac')); stjarna(P, 19, 19, '#fff0a0', '#dca434'); stjarna(P, 12, 19, '#fff0a0', '#dca434'); };
KB32.topp = (P) => { p4(P, [[9, 3, 14, 12, '#f6c848'], [9, 3, 14, 1, '#fffbe0'], [10, 4, 3, 10, '#fff0a0'], [20, 4, 3, 11, '#d09a30'], [11, 15, 10, 2, '#e0a83a'], [13, 17, 6, 2, '#d09a30'], [15, 19, 2, 4, '#e0a83a'], [5, 5, 4, 2, '#e0a83a'], [5, 7, 2, 4, '#e0a83a'], [7, 11, 3, 2, '#c08428'], [23, 5, 4, 2, '#c08428'], [25, 7, 2, 4, '#c08428'], [22, 11, 3, 2, '#a86a1c'], [9, 23, 14, 6, '#8a5630'], [9, 23, 14, 1, '#d09a5c'], [12, 25, 8, 2, '#fadc68']]); stjarna(P, 13, 6, '#ffffff', '#d09a30'); };
KB32.rykte = (P) => { for (let y = 0; y < 27; y++) for (let x = 0; x < 28; x++) { const a = Math.atan2(y - 14, x - 13.5) + Math.PI / 2, d = Math.hypot(x - 13.5, y - 14), k = Math.abs(((a / (Math.PI * 2) * 5) % 1 + 1.5) % 1 - 0.5) * 2, rr = 6 + 8 * Math.abs(k); if (d < rr) P.px(x + 2, y + 2, H(d > rr - 1.5 ? '#c07c20' : (x + y) < 24 ? '#fff0a0' : (x + y) < 34 ? '#fadc68' : '#e8a830')); } };
KB32.album = (P) => KB32.samlarparm(P); KB32.gava = (P) => KB32.startlada(P); KB32.mynt = (P) => KB32.myntpase(P); KB32.kalender = (P) => KB32.pass(P);
export function kopBild(k) { return KB32[k] ? minns('kb' + k, () => { const P = A().Pix(32, 32); KB32[k](P); P.kontur(); return P.canvas(); }) : null; }

// ---------- elementtecknen 8×8 ----------
const EI = [
  (P) => p4(P, [[4, 0, 1, 2, '#ffb040'], [3, 1, 2, 2, '#f07a30'], [2, 3, 5, 3, '#f07a30'], [1, 4, 6, 2, '#e8602c'], [2, 6, 4, 1, '#c8442a'], [3, 3, 2, 3, '#ffc850'], [3, 4, 1, 2, '#fffbc0'], [6, 2, 1, 1, '#f07a30']]),
  (P) => { P.ellips(4, 4, 2.5, 1.8, H('#5ea63e')); p4(P, [[5, 1, 2, 2, '#5ea63e'], [6, 1, 1, 1, '#a8dc6c'], [2, 2, 3, 1, '#a8dc6c'], [1, 4, 1, 1, '#a8dc6c']]); P.linje(1, 7, 6, 2, H('#2e6a2c')); },
  (P) => p4(P, [[4, 0, 3, 1, '#fff4a8'], [3, 1, 3, 1, '#fadc50'], [2, 2, 3, 1, '#fadc50'], [1, 3, 6, 1, '#fff4a8'], [3, 4, 3, 1, '#f0bc38'], [2, 5, 3, 1, '#f0bc38'], [2, 6, 2, 1, '#d89a28'], [1, 7, 1, 1, '#d89a28']]),
  (P) => p4(P, [[3, 0, 1, 2, '#7cd4ec'], [2, 2, 3, 1, '#58bce0'], [1, 3, 5, 3, '#48a8d4'], [2, 6, 3, 1, '#2e7eb4'], [2, 3, 1, 2, '#e8fcff'], [5, 4, 1, 2, '#2e7eb4']]),
  (P) => p4(P, [[2, 1, 3, 1, '#f0dcfc'], [1, 2, 2, 4, '#d8b0f0'], [2, 6, 4, 1, '#a878d0'], [3, 5, 3, 1, '#c090e4'], [1, 2, 1, 2, '#f0dcfc'], [6, 5, 1, 1, '#a878d0'], [5, 2, 1, 1, '#fff4b0']]),
  // expansionen: en fallande stjärna
  (P) => { p4(P, [[3, 0, 1, 6, '#fadc68'], [0, 3, 7, 1, '#fadc68'], [2, 2, 3, 3, '#fadc68'], [3, 2, 1, 2, '#ffffff'], [2, 3, 1, 1, '#ffffff'], [5, 5, 1, 1, '#c8b0f8'], [6, 6, 1, 1, '#a88cf0'], [7, 7, 1, 1, '#7a5cc8']]); },
  // Kristall: en slipad kristall
  (P) => p4(P, [[3, 0, 2, 1, '#e8ecff'], [2, 1, 4, 4, '#a4a4f0'], [2, 1, 1, 4, '#ffffff'], [3, 1, 1, 5, '#d0d4ff'], [5, 1, 1, 4, '#6458b0'], [3, 5, 2, 1, '#8078d4'], [4, 6, 1, 1, '#6458b0'], [3, 6, 1, 1, '#8078d4']]),
  // Korall: en grenig korall
  (P) => p4(P, [[3, 2, 2, 5, '#ec706c'], [1, 1, 1, 3, '#ec706c'], [1, 3, 3, 1, '#ec706c'], [6, 0, 1, 4, '#ec706c'], [4, 3, 3, 1, '#ec706c'], [3, 2, 1, 4, '#ffb0a0'], [1, 1, 1, 1, '#ffb0a0'], [6, 0, 1, 1, '#ffb0a0'], [2, 7, 4, 1, '#a8485a']]),
];
// månadens glansserie: en liten iskristall/stjärna i temats färger
export const temaIkon = (m) => minns('ti' + m, () => { const P = A().Pix(10, 10), r = R(TEMAN[m].ramp); for (let i = 1; i < 9; i++) { P.px(i, 4, r[1]); P.px(4, i, r[1]); if (i > 1 && i < 8) { P.px(i, i, r[2]); P.px(i, 9 - i - 1, r[2]); } } P.rect(3, 3, 3, 3, r[0]); P.px(4, 4, 0xffffff); P.kontur(); return P.canvas(); });
export function elementIkon(e) {
  return minns('e' + e, () => {
    const [u, ug] = duk(8, 8), P = A().Pix(10, 10), Q = A().Pix(8, 8);
    EI[e](Q);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (Q.get(x, y) >= 0) P.px(x + 1, y + 1, Q.get(x, y));
    P.kontur();
    ug.drawImage(P.canvas(), -1, -1);
    return u;
  });
}

export const _test = { KROPPAR, VF, GLANSER, KROPP };

// Stjärnryggarna (rapporten p6, eget köp): natthimmel med vintergata och en månskära i en guldring
function stjarnRygg() {
  return minns('b_stjarna', () => {
    const P = A().Pix(48, 64), { hash, mix } = A();
    ram(P, ['#a8c0ff', '#5c70e0', '#3a44a8', '#24287c', '#10103a']);
    P.rect(3, 3, 42, 58, H('#6e4a18')); P.ram(3, 3, 42, 58, H('#dca434')); P.rect(3, 3, 42, 1, H('#fff0a0')); P.rect(3, 3, 1, 58, H('#fadc68'));
    for (let y = 5; y < 59; y++) for (let x = 5; x < 43; x++) {
      const v = Math.abs((x - 24) * 0.75 + (y - 32) * 0.55), n = hash(x >> 1, y >> 1, 4) * 5;
      P.px(x, y, v + n < 6 ? H('#4a4ca4') : v + n < 11 ? H('#2e3286') : y < 26 ? H('#141642') : H('#1c2058'));
    }
    for (let i = 0; i < 60; i++) {
      const x = 6 + Math.floor(hash(i, 31) * 36), y = 6 + Math.floor(hash(i, 32) * 52), s = hash(i, 33);
      P.px(x, y, H(s < 0.2 ? '#fff4b0' : s < 0.55 ? '#dce4ff' : '#7c8ae0'));
      if (s < 0.1) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) P.px(x + a, y + b, H('#a8b4f4'));
    }
    const cx = 24, cy = 32;
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; for (let q = 13; q < (i % 3 ? 15 : 18); q++) P.px(Math.round(cx + Math.cos(a) * q), Math.round(cy + Math.sin(a) * q), H(q > 15 ? '#fff0a0' : '#dca434')); }
    P.ellips(cx, cy, 13, 13, H('#10103a')); P.ellips(cx, cy, 12, 12, H('#a06a20')); P.ellips(cx - 1, cy - 1, 11, 11, H('#fadc68')); P.ellips(cx, cy, 10, 10, H('#24287c'));
    P.ellips(cx - 1, cy, 7, 7, H('#e8b848')); P.ellips(cx - 1, cy - 1, 7, 7, H('#fff0b0')); P.ellips(cx - 3, cy - 2, 3, 3, H('#fffbe0')); P.ellips(cx + 3, cy - 2, 6, 6, H('#24287c'));
    stjarna(P, cx + 1, cy - 5, '#ffffff', '#fadc68'); P.px(cx + 6, cy + 5, H(VIT)); P.px(cx + 8, cy, H('#a8b4f4'));
    for (const [sx, sy] of [[9, 9], [38, 9], [9, 54], [38, 54]]) stjarna(P, sx - 3, sy - 3, '#fff8dc', '#dca434');
    return P.canvas();
  });
}

// ---------- inredningen (rapporten s6): sex saker som ställs på butiksgolvet ----------
// Ljuset uppifrån vänster, 3–5 toner, sel-out-kontur. Mattan ligger på golvet och har ingen kontur.
export const INRED_STORLEK = { matta: [88, 32], mattaIkon: [34, 18], vaxt: [24, 36], soffa: [42, 27], lampa: [18, 36], akvarium: [38, 35], staty: [24, 36] };
export function inred(k) {
  return minns('inred_' + k, () => {
    const [w, h] = INRED_STORLEK[k], P = A().Pix(w, h), { hash, mix } = A();
    if (k === 'matta' || k === 'mattaIkon') {
      const cx = w / 2 - 0.5, cy = h / 2 - 0.5;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const dx = (x - cx) / (w / 2), dy = (y - cy) / (h / 2), d = Math.hypot(dx, dy), a = Math.atan2(dy, dx); if (d > 1) continue;
        const v = Math.floor((a + Math.PI) / (Math.PI / 12));
        let c = d > 0.93 ? 0x1e4c84 : d > 0.86 ? 0xf6e6c2 : d > 0.8 ? 0xd8a030 : d > 0.58 ? (v % 2 ? 0x3e8cc4 : 0x2e74ac) : d > 0.52 ? 0xf6e6c2 : d > 0.3 ? (v % 3 === 0 ? 0xf6d050 : 0x2a64a0) : d > 0.24 ? 0xf6e6c2 : d > 0.12 ? 0xe06a44 : 0xfadc68;
        if (d > 0.93 && (x + y) % 3 === 0) c = 0x2a64a0;
        P.px(x, y, dy < -0.2 && d < 0.93 && (x + y) % 2 ? mix(c, 0xffffff, 0.08) : c);
      }
      return P.canvas();
    }
    const L = R(['#c4ec80', '#84c454', '#549c42', '#387a3a', '#245830']);
    if (k === 'vaxt') {   // monstera i en flätad korg
      const bl = (x, y, rx, ry, v) => { P.ellips(x, y, rx, ry, L[3]); P.ellips(x - 1, y - 1, rx - 1, ry - 1, L[2]); P.ellips(x - 1, y - 2, Math.max(1, rx - 2), Math.max(1, ry - 2), L[1]); P.linje(x - v * rx, y + ry - 1, x + v * rx, y - ry + 1, L[4]); P.px(x - 2, y - ry + 1, L[0]); P.px(x - 1, y - ry + 1, L[0]); P.px(x - rx + 1, y - 1, L[0]); };
      for (const [a, b] of [[6, 14], [12, 7], [18, 13], [12, 16]]) P.linje(12, 26, a, b, L[4]);
      bl(5, 15, 4, 4, 1); bl(19, 14, 4, 4, -1); bl(12, 6, 5, 5, 1); bl(7, 20, 4, 3, 1); bl(17, 20, 4, 3, -1); bl(12, 15, 5, 4, 1);
      for (let y = 24; y < 34; y++) { const b = 7 - (y > 30 ? 1 : 0); for (let x = 12 - b; x <= 12 + b; x++) P.px(x, y, H((x + (y >> 1) * 2) % 4 < 2 ? (x < 9 ? '#f0c890' : '#d09a5c') : (x > 15 ? '#7c4a2a' : '#a87040'))); }
      P.rect(4, 23, 17, 2, H('#e0b070')); P.rect(4, 23, 17, 1, H('#fbe0b0')); P.rect(4, 25, 17, 1, H('#74462a'));
    }
    if (k === 'soffa') {   // blå sammetssoffa med knappar, kuddar och svarvade ben
      const B = R(['#a8dcf4', '#5cb0dc', '#3a86bc', '#286498', '#1c4874']);
      p4(P, [[4, 24, 3, 3, '#7c4a2a'], [35, 24, 3, 3, '#5a3420'], [4, 24, 1, 3, '#c08248']]);
      P.rect(4, 2, 34, 14, B[2]); P.rect(5, 1, 32, 1, B[1]); P.rect(4, 2, 34, 1, B[0]); P.rect(4, 3, 1, 12, B[1]); P.rect(37, 3, 1, 12, B[3]); P.rect(5, 13, 32, 2, B[3]);
      for (const x of [11, 21, 31]) { P.px(x, 6, B[4]); P.px(x, 7, B[0]); P.linje(x - 4, 3, x, 6, B[3]); P.linje(x + 4, 3, x, 6, B[3]); }
      P.rect(5, 14, 32, 6, B[1]); P.rect(5, 14, 32, 1, B[0]); P.rect(5, 19, 32, 1, B[3]); P.rect(21, 14, 1, 6, B[3]); P.rect(22, 15, 1, 4, B[0]); P.rect(3, 20, 36, 4, B[2]); P.rect(3, 23, 36, 1, B[4]);
      for (const x of [0, 36]) { P.rect(x, 9, 6, 15, B[2]); P.rect(x + 1, 8, 4, 1, B[1]); P.rect(x, 9, 6, 2, B[1]); P.rect(x + 1, 9, 4, 1, B[0]); P.rect(x, 11, 1, 12, B[1]); P.rect(x + 5, 11, 1, 13, B[4]); P.rect(x, 23, 6, 1, B[4]); }
      p4(P, [[8, 7, 8, 7, '#e8a830'], [8, 7, 8, 1, '#fff4b0'], [8, 7, 1, 7, '#fadc68'], [15, 8, 1, 6, '#a86a1c'], [11, 10, 2, 2, '#c23e3a'], [28, 8, 7, 6, '#d85a48'], [28, 8, 7, 1, '#ffb0a0'], [34, 9, 1, 5, '#8c2636'], [30, 10, 3, 1, '#fff4dc']]);
    }
    if (k === 'lampa') {   // golvlampa med tygskärm och fransar
      for (let y = 0; y < 11; y++) { const b = 4 + (y >> 1); for (let x = 9 - b; x < 9 + b; x++) P.px(x, 1 + y, H(x < 9 - b + 2 ? '#fff8d0' : x < 9 ? '#fce08c' : x < 9 + b - 2 ? '#f0bc50' : '#c8862a')); if (y % 3 === 0) P.px(9, 1 + y, H('#e0a03c')); }
      for (let x = 0; x < 18; x += 2) P.px(x, 12, H('#d44c44')); P.rect(0, 11, 18, 1, H('#d44c44')); P.rect(0, 11, 8, 1, H('#ff9a84')); P.rect(8, 0, 2, 1, H('#d09a30'));
      p4(P, [[8, 13, 2, 18, '#b07842'], [8, 13, 1, 18, '#f0c890'], [7, 18, 4, 2, '#d09a30'], [7, 18, 2, 1, '#fff0a0'], [7, 27, 4, 1, '#d09a30'], [4, 31, 10, 2, '#a06a3a'], [4, 31, 10, 1, '#e0b070'], [3, 33, 12, 2, '#7c4a2a'], [3, 33, 12, 1, '#b07842'], [12, 13, 1, 5, '#d09a30'], [12, 18, 1, 1, '#fff0a0']]);
    }
    if (k === 'akvarium') {   // akvarium på ett skåp
      p4(P, [[2, 21, 34, 13, '#8a5630'], [2, 21, 34, 1, '#d09a5c'], [2, 22, 1, 11, '#b07842'], [35, 22, 1, 12, '#5a3420'], [2, 32, 34, 2, '#432414'], [5, 24, 12, 7, '#62381f'], [6, 25, 10, 5, '#a0683c'], [6, 25, 10, 1, '#c98e52'], [21, 24, 12, 7, '#62381f'], [22, 25, 10, 5, '#a0683c'], [22, 25, 10, 1, '#c98e52'], [15, 27, 1, 2, '#fadc68'], [22, 27, 1, 2, '#fadc68']]);
      p4(P, [[2, 1, 34, 20, '#56321e'], [2, 1, 34, 1, '#b07842'], [3, 3, 32, 17, '#4aa4d4'], [3, 3, 32, 2, '#c8f0fc'], [3, 5, 32, 1, '#7cd0ec'], [3, 12, 32, 5, '#3a8cc0'], [3, 17, 32, 3, '#ecd098'], [3, 19, 32, 1, '#c8a468']]);
      for (const [x, h2, f] of [[5, 9, 1], [7, 6, 0], [30, 10, 0], [32, 7, 1], [18, 5, 1]]) for (let y = 0; y < h2; y++) { P.px(x + (y % 4 < 2 ? 0 : 1), 17 - y, L[f ? 1 : 2]); if (y % 3 === 0) P.px(x + 1 - (y % 4 < 2 ? 0 : 2), 17 - y, L[0]); }
      p4(P, [[23, 14, 5, 4, '#a8a094'], [23, 14, 5, 1, '#d8d0c0'], [25, 16, 2, 2, '#443e3c'], [10, 17, 2, 1, '#f592b8'], [14, 18, 2, 1, '#fff8ec']]);
      for (let i = 0; i < 7; i++) P.px(9 + i, 11 - i, 0xe8f8fc); for (let i = 0; i < 4; i++) P.px(13 + i, 11 - i, 0xa8e0f4);
    }
    if (k === 'staty') {   // drakstaty i guld på en stensockel
      p4(P, [[2, 26, 20, 9, '#a89c90'], [2, 26, 20, 1, '#ece4d8'], [2, 27, 20, 1, '#ccc0b0'], [2, 28, 2, 7, '#ccc0b0'], [19, 28, 3, 7, '#746a60'], [3, 34, 19, 1, '#5e564e'], [7, 29, 10, 4, '#8a5a20'], [7, 29, 10, 1, '#5c3c14'], [8, 30, 8, 2, '#fadc68']]);
      const G = R(['#fffbd0', '#fadc68', '#dca434', '#a06a20', '#6a4414']);
      P.ellips(11, 22, 7, 4, G[3]); P.ellips(10, 21, 7, 4, G[2]); P.ellips(9, 20, 5, 2, G[1]);                     // kroppen
      P.linje(4, 22, 2, 18, G[2]); P.linje(2, 18, 4, 15, G[2]); P.linje(3, 22, 1, 18, G[1]); P.rect(3, 13, 3, 2, G[1]);   // svansen
      for (let i = 0; i < 11; i++) { P.rect(8 - (i >> 1), 17 - i, 2 + (i >> 1), 1, i % 4 === 3 ? G[3] : G[1]); P.px(8 - (i >> 1), 17 - i, G[0]); }   // vingen
      P.rect(13, 9, 4, 12, G[2]); P.rect(13, 9, 1, 12, G[1]); P.rect(16, 10, 1, 10, G[3]); for (let y = 11; y < 20; y += 2) P.rect(14, y, 2, 1, G[0]);     // halsen
      P.rect(12, 5, 7, 5, G[1]); P.rect(12, 5, 7, 1, G[0]); P.rect(17, 7, 5, 3, G[1]); P.rect(18, 9, 4, 1, G[3]); P.px(21, 7, G[3]); P.rect(15, 6, 2, 1, 0xc23e3a);
      P.linje(12, 5, 9, 2, G[1]); P.linje(14, 5, 12, 1, G[0]); P.rect(6, 24, 4, 2, G[1]); P.rect(13, 23, 4, 3, G[1]); P.px(6, 24, G[0]); P.px(13, 23, G[0]);
    }
    P.kontur();
    return P.canvas();
  });
}
