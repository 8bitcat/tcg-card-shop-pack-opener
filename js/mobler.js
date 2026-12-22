// TCG Card Shop – butiken i Wickport, ritad i kod (omritningen 2026-12-22, Opus 5.6): rummet, hyllorna, vitrinen, disken,
// spelborden, dörren, dekoren och de små paketen och korten. scen.js bestämmer var allt står; här ritas bara bilderna.
// Drömgården-stilen: en bildpunkt överallt, ljus uppifrån vänster, 3–5 toner per material, sel-out-kontur, inga gradienter.
import { malaBrador } from './skarm.js';
import { ELEMENT, KORT, GLANSER, stilAv } from './kort.js';

const A = () => window.ARK;
const hex = (c) => parseInt(c.slice(1), 16);
const TRA = [0xf0c890, 0xd09a5c, 0xb07842, 0x8a5630, 0x62381f, 0x432414];     // ljus → mörk
const MASSING = [0xfff4b0, 0xf6d050, 0xd09a30, 0x8a5a20];
const GULD = [0xfff4b0, 0xfadc68, 0xdca434, 0xa87022, 0x744a18, 0x4c2e14];
const lada = new Map();
const minns = (k, f) => { if (!lada.has(k)) lada.set(k, f()); return lada.get(k); };
export const glomMobler = () => lada.clear();

// ---------- byggstenar ----------
// en fyllning (spegel) i trä: nedsänkt ram, ljus nere till höger och skugga uppe till vänster
function spegel(P, x, y, w, h, R = TRA) {
  P.rect(x, y, w, h, R[3]); P.rect(x + 1, y + 1, w - 2, h - 2, R[2]);
  P.rect(x, y, w, 1, R[4]); P.rect(x, y, 1, h, R[4]); P.rect(x + 1, y + h - 1, w - 1, 1, R[1]); P.rect(x + w - 1, y + 1, 1, h - 1, R[1]);
  if (w > 8 && h > 8) { P.rect(x + 3, y + 3, w - 6, h - 6, R[2]); P.rect(x + 3, y + 3, w - 6, 1, R[1]); P.rect(x + 3, y + 3, 1, h - 6, R[1]); P.rect(x + 3, y + h - 4, w - 6, 1, R[3]); P.rect(x + w - 4, y + 3, 1, h - 6, R[3]); }
}
function lov(P, cx, cy, r, R, fro = 0) {   // en rund lövklump med ljusa blad uppe till vänster
  P.ellips(cx, cy, r, r, R[2]); P.ellips(cx + 1, cy + 1, r - 1, r - 1, R[3]); P.ellips(cx - 1, cy - 1, r - 1, r - 1, R[1]);
  for (let i = 0; i < r * 3; i++) {
    const a = A().hash(i, fro, 3) * 6.3, d = A().hash(i, fro, 4) * (r - 1), x = Math.round(cx + Math.cos(a) * d), y = Math.round(cy + Math.sin(a) * d), l = (x - cx) + (y - cy);
    P.px(x, y, l < -r * 0.3 ? R[0] : l > r * 0.4 ? R[4] : R[2]); P.px(x + 1, y, l < -r * 0.3 ? R[0] : l > r * 0.4 ? R[3] : R[1]);
  }
}
const LOV = [0xb8e070, 0x7cbc50, 0x529a40, 0x387838, 0x26562e];
export function krukvaxt(P, x, y) {   // 14 bred, 24 hög; x, y = övre vänstra hörnet
  lov(P, x + 7, y + 7, 6, LOV, 1); lov(P, x + 4, y + 10, 4, LOV, 2); lov(P, x + 10, y + 11, 3, LOV, 3);
  for (const [a, b, c] of [[4, 5, 0xf592b8], [9, 4, 0xfff0a0], [7, 9, 0xf592b8], [11, 9, 0xfff0a0]]) { P.px(x + a, y + b, c); P.px(x + a, y + b + 1, 0xd0648e); }
  P.rect(x + 2, y + 14, 10, 3, 0xe07a4c); P.rect(x + 2, y + 14, 10, 1, 0xffb088); P.rect(x + 2, y + 16, 10, 1, 0x9a4428);
  P.rect(x + 3, y + 17, 8, 6, 0xc65e38); P.rect(x + 3, y + 17, 2, 6, 0xe07a4c); P.rect(x + 9, y + 17, 2, 6, 0x9a4428); P.rect(x + 4, y + 23, 6, 1, 0x9a4428);
}

// ---------- rummet: tapet, panel, golv ----------
const TAPET = {
  sand: { a: 0xf3e0b2, b: 0xead2a0, m: 0xdcbc82, l: 0xfff2d2, list: [0xe8b878, 0xb07842, 0x7c4a2a] },
  vinter: { a: 0x6486b4, b: 0x587aa8, m: 0x86a6d0, l: 0xd8e8f8, list: [0xa8c4e4, 0x4e6c98, 0x2e4468] },
};
export function rummet(P, w, h, fy, vinter) {
  const T = vinter ? TAPET.vinter : TAPET.sand, { mix } = A();
  // tapeten: breda ränder med en tunn dubbellinje och ett blad- eller snömotiv i varannan rand
  for (let y = 0; y < fy; y++) for (let x = 0; x < w; x++) { const r = x % 24; P.px(x, y, r < 12 ? T.a : r === 12 || r === 23 ? T.m : r === 13 || r === 22 ? T.l : T.b); }
  for (let bx = 0, k = 0; bx < w; bx += 24, k++) for (let y = 14 + (k % 2) * 11; y < fy - 36; y += 22) {
    const x = bx + 5;
    if (vinter) { for (const [a, b] of [[0, 0], [0, -2], [0, 2], [-2, 0], [2, 0], [-1, -1], [1, 1], [1, -1], [-1, 1], [0, -3], [0, 3], [-3, 0], [3, 0]]) P.px(x + a, y + b, a || b ? T.m : T.l); }
    else { for (const [q, f, m] of [[3, 1, T.m], [1, 0, T.l]]) for (let i = -q; i <= q; i++) for (let j = -q; j <= q; j++) if (Math.abs(i) + Math.abs(j) <= q && (f ? Math.abs(i) + Math.abs(j) === q : true)) P.px(x + i, y + j, m); P.px(x, y - 5, T.m); P.px(x, y + 5, T.m); }
  }
  // taklisten med tänder, och skuggan den kastar
  P.rect(0, 0, w, 3, T.list[1]); P.rect(0, 0, w, 1, T.list[0]); P.rect(0, 3, w, 1, T.list[2]);
  for (let x = 1; x < w; x += 5) { P.rect(x, 4, 3, 2, T.list[1]); P.px(x, 4, T.list[0]); P.rect(x, 6, 3, 1, T.list[2]); }
  for (let x = 0; x < w; x++) for (let y = 4; y < 9; y++) if (!(y < 7 && x % 5 > 0 && x % 5 < 4)) P.px(x, y, mix(P.get(x, y), 0x7c4a2a, y < 7 ? 0.3 : 0.14));
  // panelen: list, speglar och sockel
  const py = fy - 32;
  P.rect(0, py, w, 32, TRA[2]);
  for (let x = -6; x < w; x += 26) spegel(P, x + 2, py + 6, 22, 19);
  P.rect(0, py - 2, w, 4, TRA[1]); P.rect(0, py - 2, w, 1, TRA[0]); P.rect(0, py + 2, w, 1, TRA[4]); P.rect(0, py + 3, w, 1, TRA[3]);
  P.rect(0, fy - 5, w, 5, TRA[3]); P.rect(0, fy - 5, w, 1, TRA[1]); P.rect(0, fy - 1, w, 1, TRA[5]);
  // golvet: långa ljusa brädor, mörkare närmast väggen
  malaBrador(P, 0, fy, w, h - fy, 12, [0xe9bd84, 0xd8a46a, 0xc68f56, 0xa87444], 5);
  for (let y = 0; y < 5; y++) for (let x = 0; x < w; x++) P.px(x, fy + y, mix(P.get(x, fy + y), 0x56321e, 0.42 - y * 0.08));
}
// ljuset från dörren och fönstret på golvet: en ljus parallellogram i en platt ton
export function ljusflack(P, x, y, w, h, lut, styrka = 0.3) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const X = x + i - Math.floor(j * lut), c = P.get(X, y + j); if (c >= 0) P.px(X, y + j, A().mix(c, 0xfff0b8, styrka)); }
}
export function lopare(P, x, y, w, h, R = [0xf08a60, 0xd05a3c, 0xa8402e, 0x7a2a24]) {   // mattan framför disken, med fransar
  for (let j = 0; j < h; j += 2) { P.rect(x - 2, y + j, 2, 1, 0xf6e6c2); P.rect(x + w, y + j, 2, 1, 0xf6e6c2); }
  P.rect(x, y, w, h, R[2]); P.rect(x, y, w, 1, R[1]); P.rect(x, y + h - 1, w, 1, R[3]);
  P.rect(x + 2, y + 2, w - 4, h - 4, 0xf0bc4c); P.rect(x + 3, y + 3, w - 6, h - 6, R[1]);
  for (let i = x + 9; i < x + w - 6; i += 12) { const cy = y + (h >> 1); for (let d = 0; d < 4; d++) P.rect(i - 3 + d, cy - d, 7 - d * 2, d * 2 + 1, d < 2 ? 0xf0bc4c : R[2]); P.px(i, cy, 0xfff4c8); P.px(i + 6, cy, R[0]); P.px(i + 6, cy - 1, R[3]); }
  P.rect(x + 3, y + 3, w - 6, 1, R[0]);
}
export function skylten(P, x, y) {   // 92×20 med mässingskedjor och krusad kant
  for (const a of [12, 79]) for (let i = 0; i < y; i += 2) { P.px(x + a, i, MASSING[1]); P.px(x + a, i + 1, MASSING[3]); }
  P.skugga(x + 47, y + 21, 45, 2, 0.2);
  P.rect(x + 2, y - 1, 88, 20, TRA[5]); P.rect(x, y + 1, 92, 16, TRA[5]); P.rect(x + 1, y, 90, 18, TRA[5]);
  P.rect(x + 2, y, 88, 18, TRA[2]); P.rect(x + 1, y + 2, 90, 14, TRA[2]); P.rect(x + 3, y, 86, 1, TRA[0]); P.rect(x + 1, y + 3, 1, 11, TRA[1]); P.rect(x + 3, y + 17, 86, 1, TRA[4]);
  P.rect(x + 4, y + 2, 84, 14, 0x3a5e46); P.rect(x + 4, y + 2, 84, 1, 0x28442f); P.rect(x + 4, y + 2, 1, 14, 0x28442f); P.rect(x + 4, y + 15, 84, 1, 0x5a8a62);
  P.ram(x + 6, y + 4, 80, 10, 0xb88a34);
  for (const [a, b] of [[6, 4], [85, 4], [6, 13], [85, 13]]) P.px(x + a, y + b, 0xfff0a0);
}
// dörren (26×52) med välvt fönster, speglar och handtag. oppen: bara karmen, bladet ritas av dorrblad()
export function dorren(P, d, vinter) {
  const K = vinter ? [0xe88a7c, 0xc84e48, 0x9c3438, 0x6c2430, 0x441820] : [0x7cc0a4, 0x4a9880, 0x337462, 0x24544a, 0x183a34];
  P.rect(d.x - 4, d.y - 4, d.w + 8, d.h + 4, TRA[5]); P.rect(d.x - 3, d.y - 3, d.w + 6, d.h + 3, TRA[2]); P.rect(d.x - 3, d.y - 3, d.w + 6, 1, TRA[0]); P.rect(d.x - 3, d.y - 3, 1, d.h + 3, TRA[1]); P.rect(d.x + d.w + 2, d.y - 2, 1, d.h + 2, TRA[4]);
  P.rect(d.x - 1, d.y - 1, d.w + 2, d.h + 1, TRA[5]);
  dorrblad(P, d.x, d.y, d.w, d.h, K);
  P.rect(d.x - 3, d.y + d.h - 1, d.w + 6, 2, 0xb0a898); P.rect(d.x - 3, d.y + d.h - 1, d.w + 6, 1, 0xd8d0c0);     // tröskeln
  // klockan på karmen
  P.rect(d.x + 9, d.y - 9, 8, 1, MASSING[3]); P.rect(d.x + 11, d.y - 8, 4, 3, MASSING[1]); P.rect(d.x + 10, d.y - 5, 6, 1, MASSING[2]); P.px(d.x + 11, d.y - 8, MASSING[0]); P.px(d.x + 12, d.y - 4, MASSING[3]);
}
const DORR = [0x7cc0a4, 0x4a9880, 0x337462, 0x24544a, 0x183a34];
export function dorrblad(P, x, y, w, h, K = DORR) {
  P.rect(x, y, w, h, K[1]); P.rect(x, y, w, 1, K[0]); P.rect(x, y, 1, h, K[0]); P.rect(x + w - 1, y, 1, h, K[3]); P.rect(x, y + h - 2, w, 2, K[3]);
  // välvt glas med spröjs
  P.rect(x + 4, y + 6, w - 8, 18, K[4]); P.rect(x + 6, y + 4, w - 12, 2, K[4]);
  P.rect(x + 5, y + 7, w - 10, 16, 0x7cc8e8); P.rect(x + 7, y + 5, w - 14, 2, 0x7cc8e8); P.rect(x + 5, y + 17, w - 10, 6, 0x4a9ccc); P.rect(x + 5, y + 21, w - 10, 2, 0xe8d09a);
  for (let i = 0; i < 6; i++) { P.px(x + 6 + i, y + 13 - i, 0xe8f8fc); P.px(x + 7 + i, y + 13 - i, 0xc0e8f4); }
  P.rect(x + (w >> 1), y + 5, 1, 18, K[4]); P.rect(x + 5, y + 14, w - 10, 1, K[4]); P.rect(x + 4, y + 24, w - 8, 1, K[0]);
  spegel(P, x + 4, y + 28, (w >> 1) - 5, 18, [0, K[0], K[1], K[2], K[3]]); spegel(P, x + (w >> 1) + 1, y + 28, (w >> 1) - 5, 18, [0, K[0], K[1], K[2], K[3]]);
  P.rect(x + w - 4, y + 25, 2, 4, MASSING[1]); P.px(x + w - 4, y + 25, MASSING[0]); P.px(x + w - 3, y + 28, MASSING[3]);
}
// det öppna dörrbladet i en egen bild (bredden bw), och hamnen utanför
export const dorrbladBild = (bw, h) => minns('blad' + bw, () => { const P = A().Pix(bw, h); if (bw > 14) dorrblad(P, 0, 0, bw, h); else { P.rect(0, 0, bw, h, DORR[2]); P.rect(0, 0, 1, h, DORR[0]); P.rect(bw - 1, 0, 1, h, DORR[4]); if (bw > 5) { P.rect(2, 6, bw - 4, 17, 0x7cc8e8); P.rect(2, 28, bw - 4, 18, DORR[3]); } } return P.canvas(); });
export const utsikt = (w, h, vinter) => minns('ut' + w + 'x' + h + vinter, () => { const P = A().Pix(w, h); hamnen(P, 0, 0, w, h, vinter); return P.canvas(); });
export function hamnen(P, x, y, w, h, vinter) {   // Wickports hamn: himmel, moln, udde med fyr, hav och en båt
  const hav = Math.round(h * 0.58), R = (a, b, c, d, f) => { for (let j = 0; j < d; j++) for (let i = 0; i < c; i++) if (a + i >= 0 && a + i < w && b + j >= 0 && b + j < h) P.px(x + a + i, y + b + j, f); };
  const him = vinter ? [0xa8c0dc, 0xbcd0e6, 0xd4e2f0] : [0x6cc0e8, 0x90d4f0, 0xc0e8f4];
  R(0, 0, w, hav, him[1]); R(0, 0, w, Math.round(hav * 0.35), him[0]); R(0, hav - 5, w, 5, him[2]);
  for (const [a, b] of [[2, 4], [w - 13, 8]]) { R(a + 2, b, 5, 2, 0xfff8ec); R(a, b + 2, 10, 2, 0xfff8ec); R(a, b + 3, 10, 1, 0xdceaf0); }
  R(0, hav, w, h - hav, vinter ? 0x5a8ab4 : 0x3e94c8); R(0, hav, w, 1, 0xa8e0f0); R(0, h - 4, w, 4, vinter ? 0x46749e : 0x2e78b0);
  for (let i = 0; i < w; i += 7) { R(i + 1, hav + 3 + (i % 3), 3, 1, 0x8ad0e8); R(i + 4, h - 3, 2, 1, 0x6cb8dc); }
  const fx = Math.min(w - 12, Math.round(w * 0.62));
  R(fx - 5, hav - 3, 17, 4, vinter ? 0xf4f8fc : 0x7cb050); R(fx - 3, hav - 4, 12, 1, vinter ? 0xffffff : 0xa8d65a); R(fx - 5, hav, 17, 1, 0x8a7a5a);
  R(fx, hav - 14, 4, 11, 0xfff8ec); R(fx + 3, hav - 14, 1, 11, 0xd8c8ac); R(fx, hav - 11, 4, 2, 0xd44c44); R(fx, hav - 7, 4, 2, 0xd44c44); R(fx - 1, hav - 15, 6, 1, 0x56321e); R(fx, hav - 18, 4, 3, 0xfff0a0); R(fx, hav - 19, 4, 1, 0xc23e3a);
  if (w > 20) { const bx = 5; R(bx, hav + 3, 10, 2, 0xa8442c); R(bx + 1, hav + 5, 8, 1, 0x702a22); R(bx + 5, hav - 5, 1, 8, 0x56321e); for (let i = 0; i < 6; i++) { R(bx + 6, hav - 4 + i, 1 + (i >> 1), 1, 0xfff8ec); R(bx + 4 - (i >> 1), hav - 3 + i, 1 + (i >> 1), 1, 0xf0dcae); } }
  if (vinter) for (let i = 0; i < w; i++) if (i % 5 === 0) R(i, (i * 7) % hav, 1, 1, 0xffffff);
}
export function fonster(P, x, y, w, h, vinter) {   // fönster med gardiner, spröjs och en blomlåda
  P.rect(x - 3, y - 3, w + 6, h + 6, TRA[5]); P.rect(x - 2, y - 2, w + 4, h + 4, TRA[1]); P.rect(x - 2, y - 2, w + 4, 1, TRA[0]); P.rect(x + w + 1, y - 1, 1, h + 3, TRA[3]); P.rect(x - 1, y - 1, w + 2, h + 2, TRA[4]);
  hamnen(P, x, y, w, h, vinter);
  P.rect(x + (w >> 1), y, 1, h, TRA[2]); P.rect(x + (w >> 1) + 1, y, 1, h, TRA[4]); P.rect(x, y + (h >> 1) - 2, w, 1, TRA[2]); P.rect(x, y + (h >> 1) - 1, w, 1, TRA[4]);
  // gardinerna
  const G = vinter ? [0xfff8ec, 0xe4ecf4, 0xb8cce0] : [0xff9a84, 0xe06a54, 0xb44438];
  P.rect(x - 5, y - 5, w + 10, 2, MASSING[2]); P.rect(x - 5, y - 5, w + 10, 1, MASSING[1]); P.rect(x - 6, y - 6, 2, 4, MASSING[1]); P.rect(x + w + 4, y - 6, 2, 4, MASSING[1]);
  for (let j = 0; j < h - 4; j++) { const b = Math.round(8 - 5 * Math.sin(Math.min(1, j / (h * 0.62)) * 1.57)) + (j > h * 0.62 ? 1 : 0); for (let i = 0; i < b + 3; i++) { const c = G[(i + (j >> 3)) % 3 === 0 ? 0 : i % 3 === 1 ? 1 : 2]; P.px(x - 3 + i, y - 3 + j, c); P.px(x + w + 2 - i, y - 3 + j, c); } }
  const by = Math.round(h * 0.62) - 3; P.rect(x - 3, y + by, 6, 2, MASSING[1]); P.rect(x + w - 3, y + by, 6, 2, MASSING[1]);
  P.rect(x - 5, y + h + 1, w + 10, 5, TRA[2]); P.rect(x - 5, y + h + 1, w + 10, 1, TRA[0]); P.rect(x - 5, y + h + 5, w + 10, 1, TRA[4]);
  for (let i = 0; i < w + 4; i += 3) { P.rect(x - 2 + i, y + h - 2 - (i % 2), 2, 3, i % 4 ? 0x529a40 : 0x7cbc50); if (i % 9 === 0) P.rect(x - 2 + i, y + h - 4, 2, 2, vinter ? 0xffffff : i % 2 ? 0xf6d050 : 0xf592b8); }
}
export function klocka(P, cx, cy) { P.ellips(cx, cy, 8, 8, TRA[5]); P.ellips(cx, cy, 7, 7, MASSING[2]); P.ellips(cx - 1, cy - 1, 6, 6, MASSING[1]); P.ellips(cx, cy, 5, 5, 0xfff8ec); for (const [a, b] of [[0, -4], [4, 0], [0, 4], [-4, 0]]) P.px(cx + a, cy + b, TRA[4]); P.linje(cx, cy, cx, cy - 3, TRA[5]); P.linje(cx, cy, cx + 2, cy + 1, 0xc23e3a); P.px(cx, cy, MASSING[3]); }
export function affisch(P, x, y, r, rubrik) {   // 24×32: ram, strålar i seriens färg och en list för rubriken
  P.rect(x, y, 24, 32, TRA[5]); P.rect(x + 1, y + 1, 22, 30, TRA[1]); P.rect(x + 1, y + 1, 22, 1, TRA[0]); P.rect(x + 2, y + 2, 20, 28, r[4]);
  for (let j = 0; j < 26; j++) for (let i = 0; i < 18; i++) { const a = Math.atan2(j - 14, i - 9), s = Math.floor((a + 3.2) / 0.52) % 2; P.px(x + 3 + i, y + 3 + j, Math.hypot(i - 9, j - 14) < 6 ? r[0] : s ? r[1] : r[2]); }
  P.rect(x + 3, y + 23, 18, 6, 0xfff8ec); P.rect(x + 3, y + 23, 18, 1, r[4]);
  for (let i = 0; i < 12; i += rubrik) P.rect(x + 6 + i, y + 25, rubrik - 1, 2, r[3]);
}
export function taklampa(P, x, y) {   // emaljerad taklampa i en kedja, med ett mjukt sken i två toner
  for (let i = 0; i < y; i++) P.px(x, i, i % 2 ? MASSING[1] : MASSING[3]);
  P.rect(x - 1, y, 3, 2, MASSING[2]); P.px(x - 1, y, MASSING[0]);
  for (let i = 0; i < 5; i++) { P.rect(x - 2 - i, y + 2 + i, 5 + i * 2, 1, 0x3e8a72); P.rect(x - 2 - i, y + 2 + i, 2, 1, 0x7cc0a4); P.rect(x + 1 + i, y + 2 + i, 2, 1, 0x24544a); }
  P.rect(x - 6, y + 7, 13, 1, 0x24544a); P.rect(x - 3, y + 8, 7, 2, 0xfff4b8); P.rect(x - 2, y + 9, 5, 1, 0xffffff);
  for (let r = 0; r < 20; r++) for (let i = -14; i <= 14; i++) { const d = Math.hypot(i / 13, (r - 1) / 18), c = P.get(x + i, y + 8 + r); if (c >= 0 && d < 1 && !(r < 2 && Math.abs(i) < 4)) P.px(x + i, y + 8 + r, A().mix(c, 0xfff0a0, d < 0.55 ? 0.26 : (d < 0.85 || (i + r) % 2) ? 0.13 : 0)); }
}
// en spelmatta med sydd guldkant, hörnmönster och ett emblem i mitten (duellen och paketöppningen)
const MATTA = { gron: [0x6cb07c, 0x458a5c, 0x37754e, 0x2a5c3e, 0x1c4230], vin: [0xc87c84, 0x9a4a5c, 0x843c50, 0x682c40, 0x481c2c], bla: [0x7ca8d8, 0x4c78b0, 0x3e669c, 0x2e4e7e, 0x1e3458] };
export const spelmatta = (w, h, farg = 'gron', emblem = true) => minns('sm' + w + 'x' + h + farg + emblem, () => {
  const P = A().Pix(w, h), R = MATTA[farg];
  P.rect(0, 0, w, h, R[2]); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = (x + y) % 12, b = (x - y + 1200) % 12; if (a === 0 || b === 0) P.px(x, y, R[1]); else if (a === 6 && b === 6) P.px(x, y, R[0]); else if ((x * 3 + y * 5) % 11 === 0) P.px(x, y, R[3]); }
  P.rect(0, 0, w, 1, R[0]); P.rect(0, 0, 1, h, R[0]); P.rect(0, h - 1, w, 1, R[4]); P.rect(w - 1, 0, 1, h, R[4]);
  P.ram(2, 2, w - 4, h - 4, R[4]); for (let x = 3; x < w - 3; x++) if (x % 4 < 3) { P.px(x, 3, 0xe0b050); P.px(x, h - 4, 0xb8842c); } for (let y = 3; y < h - 3; y++) if (y % 4 < 3) { P.px(3, y, 0xe0b050); P.px(w - 4, y, 0xb8842c); }
  for (const [x, y, sx, sy] of [[5, 5, 1, 1], [w - 6, 5, -1, 1], [5, h - 6, 1, -1], [w - 6, h - 6, -1, -1]]) { for (let i = 0; i < 9; i++) { P.px(x + sx * i, y, 0xe0b050); P.px(x, y + sy * i, 0xe0b050); } for (let i = 2; i < 6; i++) P.px(x + sx * i, y + sy * (7 - i), 0xe0b050); P.px(x + sx * 2, y + sy * 2, 0xfff0a0); }
  if (emblem) { const cx = w >> 1, cy = h >> 1, r = Math.min(26, (Math.min(w, h) >> 1) - 10); if (r > 8) { P.ellips(cx, cy, r, r, 0xc8983c); P.ellips(cx, cy, r - 1, r - 1, R[3]); P.ellips(cx, cy, r - 4, r - 4, R[1]); P.ellips(cx, cy, r - 5, r - 5, R[3]); for (let i = 0; i < 8; i++) { const v = i * Math.PI / 4, l = i % 2 ? r * 0.45 : r * 0.72; for (let q = 0; q < l; q++) P.px(Math.round(cx + Math.cos(v) * q), Math.round(cy + Math.sin(v) * q), q < 4 ? 0xfff0a0 : 0xc8983c); } } }
  return P.canvas();
});
export function vimplar(P, x0, x1, y) {   // vimplar i bågar under taklisten
  const F = [[0xf08a60, 0xc8503a], [0xfadc68, 0xd09a30], [0x6cc4e4, 0x3684ba], [0x8ac870, 0x4c8a40]];
  for (let x = x0, i = 0; x < x1; x++) {
    const b = y + Math.round(Math.sin(((x - x0) % 44) / 44 * Math.PI) * 6); P.px(x, b, TRA[5]);
    if ((x - x0) % 9 === 1) { const f = F[i++ % 4]; for (let j = 0; j < 7; j++) { const m = 7 - j; P.rect(x + (j >> 1), b + 1 + j, Math.max(1, m), 1, f[0]); P.rect(x + (j >> 1) + Math.max(1, m) - 1, b + 1 + j, 1, 1, f[1]); } }
  }
}
export function pokalhylla(P, hx, hy, n) {
  P.rect(hx - 3, hy, n * 12 + 5, 3, TRA[1]); P.rect(hx - 3, hy, n * 12 + 5, 1, TRA[0]); P.rect(hx - 3, hy + 3, n * 12 + 5, 1, TRA[5]); P.rect(hx - 1, hy + 4, 2, 3, TRA[3]); P.rect(hx + n * 12 - 3, hy + 4, 2, 3, TRA[3]);
  for (let i = 0; i < n; i++) {
    const x = hx + i * 12, y = hy - 13;
    P.rect(x + 1, y, 7, 5, GULD[1]); P.rect(x + 2, y + 5, 5, 2, GULD[2]); P.rect(x + 1, y, 7, 1, GULD[0]); P.rect(x + 2, y + 1, 1, 4, GULD[0]); P.rect(x + 6, y + 1, 2, 4, GULD[2]);
    P.rect(x - 1, y + 1, 2, 1, GULD[2]); P.rect(x - 1, y + 2, 1, 2, GULD[3]); P.px(x, y + 4, GULD[3]); P.rect(x + 8, y + 1, 2, 1, GULD[2]); P.rect(x + 9, y + 2, 1, 2, GULD[3]); P.px(x + 8, y + 4, GULD[3]);
    P.rect(x + 4, y + 7, 1, 3, GULD[2]); P.rect(x + 2, y + 10, 5, 3, TRA[3]); P.rect(x + 2, y + 10, 5, 1, TRA[1]); P.rect(x + 4, y + 2, 1, 2, 0xffffff);
  }
}
export function girlang(P, x0, x1, y) {
  for (let x = x0; x < x1; x++) { const b = y + Math.round(Math.abs(Math.sin((x - x0) / 18 * Math.PI)) * 4); P.rect(x, b, 1, 3, 0x387838); P.px(x, b, (x % 2) ? 0x7cbc50 : 0x529a40); if (x % 4 === 0) P.px(x, b - 1, 0x529a40); if (x % 5 === 0) P.px(x, b + 3, 0x26562e); }
  for (let i = 0; x0 + 6 + i * 9 < x1; i++) { const x = x0 + 6 + i * 9, b = y + Math.round(Math.abs(Math.sin((x - x0) / 18 * Math.PI)) * 4) + 2, f = [[0xff9a84, 0xd44c44], [0xfff0a0, 0xe0a83a], [0xb8e4f4, 0x4c9ed2]][i % 3]; P.rect(x, b, 3, 3, f[1]); P.rect(x, b, 2, 2, f[0]); P.px(x, b, 0xffffff); }
}

// ---------- små paket och kort (ritade i sin egen storlek) ----------
export function miniPaket(e, w = 9, h = 13) {
  return minns('p' + e + w + 'x' + h, () => {
    const P = A().Pix(w + 2, h + 2), r = ELEMENT[e].ramp.map(hex);
    P.rect(1, 1, w, h, r[1]); P.rect(1, 2, 1, h - 2, r[0]); P.rect(w - 1, 2, 2, h - 2, r[2]); P.rect(w, 2, 1, h - 2, r[3]);
    for (let x = 1; x <= w; x++) { P.px(x, 1, x % 2 ? r[0] : r[2]); P.px(x, h, x % 2 ? r[2] : r[3]); }
    P.rect(1, 2, w, 1, r[2]);
    if (h >= 11) { P.rect(2, 4, w - 2, h - 8, r[4]); P.rect(3, 5, w - 4, h - 10, 0xfff4dc); P.rect(4, 6, w - 6, h - 12, r[2]); P.px(4, 6, r[0]); P.px(w - 3, h - 7, r[3]); P.rect(2, h - 3, w - 2, 2, 0xf6d050); P.rect(2, h - 2, w - 2, 1, 0xd09a30); }
    else { P.rect(3, 4, w - 4, h - 5, 0xfff4dc); P.px(3, 4, r[2]); }
    P.kontur();
    return P.canvas();
  });
}
export function miniKort(id) {
  return minns('k' + id, () => {
    const c0 = KORT[id], r = (stilAv(c0) || ELEMENT[c0.e]).ramp.map(hex), P = A().Pix(12, 16), ram = c0.sallsynt === 'legend' ? [0xfff4b0, 0xf6d050, 0xc8902c] : GLANSER(c0.sallsynt) ? [0xffffff, 0xd4dcec, 0x96a0bc] : [r[0], r[1], r[2]];
    P.rect(1, 1, 10, 14, ram[1]); P.rect(1, 1, 10, 1, ram[0]); P.rect(1, 1, 1, 14, ram[0]); P.rect(10, 2, 1, 13, ram[2]); P.rect(2, 14, 9, 1, ram[2]);
    P.rect(2, 2, 8, 8, 0xfff4dc); P.rect(2, 2, 8, 1, r[0]);
    // en liten varelse med öron, ansikte och kropp
    P.rect(3, 3, 1, 2, r[3]); P.rect(7, 3, 1, 2, r[3]); P.rect(3, 4, 5, 3, r[2]); P.rect(3, 4, 4, 1, r[1]); P.px(4, 5, 0x2a1c1e); P.px(6, 5, 0x2a1c1e); P.rect(3, 7, 6, 2, r[2]); P.rect(3, 7, 5, 1, r[1]); P.px(9, 6, r[3]); P.rect(2, 9, 8, 1, r[3]);
    P.rect(2, 10, 8, 4, 0xfff4dc); P.rect(3, 11, 5, 1, 0xc8a468); P.rect(3, 12, 3, 1, 0xe0c890);
    P.kontur();
    return P.canvas();
  });
}

// ---------- möblerna ----------
// hyllan 40×64: krön, stolpar, tre hyllplan med list och skuggad rygg. Glanshyllan har guld och röd sammet.
export function hylla(guld) {
  return minns('hylla' + guld, () => {
    const P = A().Pix(44, 68), R = guld ? GULD : TRA, O = 2;
    P.rect(O, 4, 40, 60, R[2]); P.rect(O, 4, 1, 60, R[1]); P.rect(O + 1, 4, 1, 60, R[0]); P.rect(O + 38, 4, 1, 60, R[3]); P.rect(O + 39, 4, 1, 60, R[4]);
    P.rect(O + 3, 6, 34, 54, guld ? 0x8c2a34 : 0x5a3420); P.rect(O + 3, 6, 34, 2, guld ? 0x5e1a26 : 0x3e2214); P.rect(O + 3, 6, 1, 54, guld ? 0x5e1a26 : 0x3e2214);
    if (!guld) for (const x of [14, 26]) P.rect(O + x, 6, 1, 54, 0x4a2a1a); else for (let y = 10; y < 58; y += 5) for (let x = 6 + (y % 2) * 3; x < 36; x += 6) P.px(O + x, y, 0xb04048);
    for (const y of [22, 40, 58]) { P.rect(O + 3, y - 2, 34, 1, guld ? 0x5e1a26 : 0x3e2214); P.rect(O + 2, y, 36, 4, R[2]); P.rect(O + 2, y, 36, 1, R[0]); P.rect(O + 2, y + 1, 36, 1, R[1]); P.rect(O + 2, y + 3, 36, 1, R[4]); if (y < 58) for (const x of [6, 17, 28]) { P.rect(O + x, y + 1, 7, 2, 0xfff4dc); P.rect(O + x + 1, y + 2, 4, 1, 0xc8a468); } P.rect(O + 3, y + 4, 34, 1, guld ? 0x5e1a26 : 0x3e2214); }
    // krönet
    P.rect(1, 2, 42, 4, R[2]); P.rect(1, 2, 42, 1, R[0]); P.rect(1, 3, 42, 1, R[1]); P.rect(1, 5, 42, 1, R[4]);
    if (guld) { P.rect(17, 0, 10, 2, GULD[1]); P.rect(20, 0, 4, 1, GULD[0]); P.rect(21, 2, 2, 3, 0xd44c44); P.px(21, 2, 0xffc0b0); }
    P.rect(1, 61, 42, 5, R[3]); P.rect(1, 61, 42, 1, R[1]); P.rect(1, 65, 42, 1, R[5]);
    P.kontur();
    return P.canvas();
  });
}
export function prislapp(w) { return minns('lapp' + w, () => { const P = A().Pix(w + 2, 12); P.rect(1, 1, w, 10, 0xf6e6c2); P.rect(1, 1, w, 1, 0xfff8ec); P.rect(1, 9, w, 2, 0xe0c890); P.px(3, 3, 0xd09a30); P.px(w - 2, 3, 0xd09a30); P.kontur(); return P.canvas(); }); }
// platsen för en hylla eller ett bord man inte har än: en streckad ram på väggen eller golvet
export function tomPlats(w, h) { return minns('tom' + w + 'x' + h, () => { const P = A().Pix(w, h); P.rect(1, 1, w - 2, h - 2, 0x56321e, 0.14); for (let i = 0; i < w; i++) if (i % 6 < 3) { P.px(i, 0, 0x7c4a2a); P.px(i, h - 1, 0x7c4a2a); } for (let i = 0; i < h; i++) if (i % 6 < 3) { P.px(0, i, 0x7c4a2a); P.px(w - 1, i, 0x7c4a2a); } const cx = w >> 1, cy = h >> 1; P.ellips(cx, cy, 6, 6, 0x56321e); P.ellips(cx, cy, 5, 5, 0xf6d050); P.ellips(cx, cy + 1, 4, 4, 0xe0a83a); P.rect(cx - 3, cy, 7, 1, 0x56321e); P.rect(cx, cy - 3, 1, 7, 0x56321e); P.px(cx - 3, cy - 3, 0xfff4b0); return P.canvas(); }); }
// vitrinen: glasmonter med sammet på en träsockel. Bilden är 6 högre än platsen (ritas på y - 6).
export function vitrin(w) {
  return minns('vitrin' + w, () => {
    const P = A().Pix(w, 37);
    P.rect(0, 20, w, 17, TRA[2]); P.rect(0, 20, w, 2, TRA[1]); P.rect(0, 20, w, 1, TRA[0]); P.rect(0, 22, w, 1, TRA[4]); P.rect(0, 35, w, 2, TRA[5]); P.rect(0, 23, 1, 12, TRA[1]); P.rect(w - 1, 23, 1, 12, TRA[4]);
    const n = Math.max(2, Math.floor((w - 4) / 22)), b = Math.floor((w - 4) / n);
    for (let i = 0; i < n; i++) { spegel(P, 3 + i * b, 24, b - 2, 10); P.rect(3 + i * b + (b >> 1) - 2, 28, 3, 2, MASSING[1]); P.px(3 + i * b + (b >> 1) - 2, 28, MASSING[0]); }
    // glasskåpet: mässingslister, sammet i två toner
    P.rect(0, 1, w, 19, MASSING[2]); P.rect(0, 1, w, 1, MASSING[0]); P.rect(0, 2, 1, 18, MASSING[1]); P.rect(w - 1, 2, 1, 18, MASSING[3]);
    P.rect(2, 3, w - 4, 16, 0x6c3a78); P.rect(2, 3, w - 4, 2, 0x4e2858); P.rect(2, 12, w - 4, 7, 0x8a5094); P.rect(2, 12, w - 4, 1, 0xa86ab4);
    P.kontur();
    return P.canvas();
  });
}
export function glaset(w) {   // reflexerna ovanpå korten
  return minns('glas' + w, () => { const P = A().Pix(w, 20); P.rect(2, 3, w - 4, 1, 0xdff4fc, 0.75); for (let x = 6; x < w - 14; x += 34) for (let y = 4; y < 18; y++) { P.px(x + 12 - Math.floor(y * 0.6), y, 0xe8f8fc, 0.5); P.px(x + 13 - Math.floor(y * 0.6), y, 0xe8f8fc, 0.35); P.px(x + 16 - Math.floor(y * 0.6), y, 0xe8f8fc, 0.35); } return P.canvas(); });
}
// kassadisken: skivan, speglar, fotlist i mässing, kassaapparaten, en skål med tärningar. Bilden är 10 högre än platsen.
export function disk(w) {
  return minns('disk' + w, () => {
    const P = A().Pix(w, 44);
    P.rect(1, 18, w - 2, 26, TRA[2]); P.rect(1, 18, 1, 24, TRA[1]); P.rect(w - 2, 18, 1, 24, TRA[4]);
    const n = Math.floor((w - 6) / 19), b = Math.floor((w - 6) / n);
    for (let i = 0; i < n; i++) { spegel(P, 4 + i * b, 21, b - 2, 16); const cx = 4 + i * b + (b >> 1) - 1; P.px(cx, 27, MASSING[1]); P.rect(cx - 1, 28, 3, 1, MASSING[1]); P.rect(cx - 2, 29, 5, 1, MASSING[2]); P.rect(cx - 1, 30, 3, 1, MASSING[2]); P.px(cx, 31, MASSING[3]); }
    P.rect(1, 39, w - 2, 1, MASSING[1]); P.rect(1, 40, w - 2, 1, MASSING[3]); P.rect(1, 41, w - 2, 3, TRA[5]);
    P.rect(0, 13, w, 6, TRA[1]); P.rect(0, 13, w, 1, TRA[0]); P.rect(0, 17, w, 1, TRA[3]); P.rect(0, 18, w, 1, TRA[5]);
    for (let x = 30; x < w - 30; x += 17) P.rect(x, 15, 9, 1, TRA[2]);
    // kassaapparaten
    P.rect(4, 8, 22, 6, 0xb84a34); P.rect(4, 8, 22, 1, 0xf08a60); P.rect(4, 13, 22, 1, 0x7a2a24); P.rect(6, 1, 13, 8, 0xd05a3c); P.rect(6, 1, 13, 1, 0xffb088); P.rect(6, 1, 1, 7, 0xf08a60); P.rect(18, 2, 1, 7, 0x8a3024);
    P.rect(8, 3, 9, 4, 0x24443a); P.rect(9, 4, 2, 2, 0x9ae07a); P.rect(12, 4, 1, 2, 0x9ae07a); P.rect(14, 4, 2, 2, 0x9ae07a);
    for (let i = 0; i < 4; i++) { P.rect(6 + i * 3, 10, 2, 1, 0xfff4dc); P.rect(6 + i * 3, 12, 2, 1, 0xf6d050); } P.rect(20, 10, 4, 2, 0x7a2a24); P.rect(21, 4, 4, 5, 0xfff8ec); P.rect(22, 5, 2, 1, 0xb0a898); P.rect(22, 7, 2, 1, 0xb0a898);
    // kortaskar på disken
    P.rect(30, 8, 7, 6, 0x4c9ed2); P.rect(30, 8, 7, 1, 0xb8e4f4); P.rect(36, 9, 1, 5, 0x214e84); P.rect(32, 10, 3, 3, 0xfff4dc); P.rect(38, 10, 6, 4, 0x52a058); P.rect(38, 10, 6, 1, 0x9ad67e); P.rect(43, 11, 1, 3, 0x255a34);
    P.kontur();
    return P.canvas();
  });
}
// spelbordet 72×28: filt med två spelmattor, kort, tärning, ram och svarvade ben
export function bord(n) {
  return minns('bord' + n, () => {
    const P = A().Pix(74, 32), F = n ? [0x7cb4d8, 0x3e7eb0, 0x2e6494, 0x204a72] : [0x7cc07c, 0x448e54, 0x357646, 0x265a36];
    for (const x of [5, 62]) { P.rect(x, 22, 6, 9, TRA[3]); P.rect(x, 22, 2, 9, TRA[1]); P.rect(x + 5, 22, 1, 9, TRA[5]); P.rect(x, 26, 6, 1, TRA[1]); }
    P.rect(1, 3, 72, 20, TRA[2]); P.rect(1, 3, 72, 1, TRA[0]); P.rect(1, 3, 1, 17, TRA[1]); P.rect(1, 19, 72, 1, TRA[0]); P.rect(1, 20, 72, 2, TRA[2]); P.rect(1, 22, 72, 1, TRA[5]);
    P.rect(4, 5, 66, 13, F[1]); P.rect(4, 5, 66, 1, F[3]); P.rect(4, 5, 1, 13, F[3]); P.rect(5, 17, 65, 1, F[0]);
    P.ram(7, 7, 28, 9, F[0]); P.ram(39, 7, 28, 9, F[0]);
    for (let y = 6; y < 17; y += 2) for (let x = 6 + (y % 4); x < 69; x += 4) if (P.get(x, y) === F[1]) P.px(x, y, F[2]);
    const kort = (x, y, f) => { P.rect(x, y, 5, 7, TRA[5]); P.rect(x, y, 5, 6, 0xfff8ec); P.rect(x + 1, y + 1, 3, 3, f); P.px(x + 1, y + 1, 0xfff4b0); };
    kort(10, 8, 0xe06a44); kort(17, 8, 0xe06a44); kort(26, 8, 0x7a4ca8); kort(42, 8, 0x3e92c8); kort(49, 8, 0x52a058); kort(58, 8, 0x7a4ca8);
    P.rect(36, 13, 3, 3, 0xfff8ec); P.px(37, 14, 0xc23e3a); P.rect(36, 15, 3, 1, 0xd8c8ac);
    P.kontur();
    return P.canvas();
  });
}
export function stol() { return minns('stol', () => { const P = A().Pix(18, 20); P.rect(2, 1, 14, 13, TRA[2]); P.rect(2, 1, 14, 1, TRA[0]); P.rect(2, 1, 2, 13, TRA[1]); P.rect(14, 2, 2, 12, TRA[4]); P.rect(5, 4, 8, 8, 0xc8503a); P.rect(5, 4, 8, 1, 0xf08a60); P.rect(5, 11, 8, 1, 0x8a3024); P.kontur(); return P.canvas(); }); }
