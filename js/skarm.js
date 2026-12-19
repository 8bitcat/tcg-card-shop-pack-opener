// TCG Card Shop – ritytan, färgerna, paneler, knappar och pekskärmen.
// Canvas i heltalsskala: en bildpunkt = V.S skärmpixlar, samma storlek överallt (Drömgården-stilen, pixelstil.md).
// Stående, logisk bredd ca 200–250. Allt ritas på hela bildpunkter.
// Formspråket är Drömgårdens: paneler som pergament i en brun träpärm med guldhörn (boken), band och skyltar i trä
// och knappar som rundade plattor med en läpp.
import { text, textW, wrap, LINE } from './font.js';

// Drömgårdens ramper (ljus → mörk), grafikstilar/dromgarden (Carl 2026-12-19: «uppdatera grafiken till Drömgården-grafiken»).
// Plommonfärgerna från konceptet är borta: «plo» är nu Drömgårdens trä (bokens pärm, band, skyltar) och «gr» pergamentet.
export const PAL = {
  kontur: '#2a1c1e',
  plo0: '#e8b878', plo1: '#c98e52', plo2: '#a46a3a', plo3: '#7c4a2a', plo4: '#4a2c1c',
  gr0: '#fff4dc', gr1: '#f2e0b8', gr2: '#e0c890', gr3: '#c8a468', gr4: '#9c7a48',
  gul0: '#fff0a0', gul1: '#f6d050', gul2: '#f2b33d', gul3: '#c8862a', gul4: '#8a5a20',
  ora0: '#ffbc8c', ora1: '#f08a50', ora2: '#d9643a', ora3: '#a8442c', ora4: '#702a22',
  filt0: '#9ad67e', filt1: '#62ac5e', filt2: '#448a4c', filt3: '#2e6a3c', filt4: '#1f4a2e',
  tra0: '#e8b878', tra1: '#c98e52', tra2: '#a46a3a', tra3: '#7c4a2a', tra4: '#56321e',
  sten0: '#d8d0c0', sten1: '#b0a898', sten2: '#8a8278', sten3: '#645e58', sten4: '#443e3c',
  bla0: '#b8e4f4', bla1: '#6cc4e4', bla2: '#3e92c8', bla3: '#2a64a0', bla4: '#1e3e6e',
  rod0: '#ff9a84', rod1: '#e8604c', rod2: '#c23e3a', rod3: '#8c2636',
  ink: '#52301e', ink2: '#7c5236', ink3: '#a8865e',
  vit: '#fff8ec', vit1: '#f0e4cc', vit2: '#d8c8ac',
  skugga: 'rgba(30,26,20,0.30)',
};

export const cv = document.getElementById('spel');
export const g = cv.getContext('2d');
export const V = { W: 216, H: 440, S: 4, top: 0, bot: 0, kw: 216, kx: 0 };

let matare = null;
function sakra() {
  if (!matare) {
    matare = document.createElement('div');
    matare.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)';
    document.body.appendChild(matare);
  }
  const cs = getComputedStyle(matare);
  return { top: parseFloat(cs.paddingTop) || 0, bot: parseFloat(cs.paddingBottom) || 0 };
}
export function anpassa() {
  const dpr = window.devicePixelRatio || 1, bw = Math.round(innerWidth * dpr), bh = Math.round(innerHeight * dpr);
  // skalan väljs så att bredden blir ca 200–250 bildpunkter (iPad: bredare men samma pixelstorlek, och högst 330 bred)
  let S = Math.max(1, Math.floor(bw / 206));
  while (S > 1 && bh / S < 400) S--;
  while (bw / S > 340 && bh / (S + 1) >= 400) S++;
  V.S = S; V.W = Math.ceil(bw / S); V.H = Math.ceil(bh / S);
  cv.width = V.W; cv.height = V.H;
  cv.style.width = (V.W * S / dpr) + 'px'; cv.style.height = (V.H * S / dpr) + 'px';
  g.imageSmoothingEnabled = false;
  let { top, bot } = sakra();
  const app = !!window.Capacitor?.isNativePlatform?.();
  if (app && top === 0 && innerHeight / innerWidth > 2) { top = 50; bot = 30; }
  try { if (new URLSearchParams(location.search).has('notch')) { top = 59; bot = 34; } } catch { /* ok */ }
  V.top = Math.ceil(top * dpr / S); V.bot = Math.ceil(bot * dpr / S);
  V.kw = Math.min(V.W, 250); V.kx = Math.floor((V.W - V.kw) / 2);
}

// ---------- små ritverktyg ----------
export function rect(x, y, w, h, f) { if (w <= 0 || h <= 0) return; g.fillStyle = f; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
export const px = (x, y, f) => rect(x, y, 1, 1, f);
export function bild(c, x, y, spegel = false) {
  if (!c) return;
  x = Math.round(x); y = Math.round(y);
  if (!spegel) { g.drawImage(c, x, y); return; }
  g.save(); g.translate(x + c.width, y); g.scale(-1, 1); g.drawImage(c, 0, 0); g.restore();
}
const skuggor = new Map();
export function skugga(cx, cy, rx, ry = Math.max(1, Math.round(rx * 0.4))) {
  const k = rx + 'x' + ry;
  let c = skuggor.get(k);
  if (!c) { const P = window.ARK.Pix(rx * 2 + 1, ry * 2 + 1); P.ellips(rx, ry, rx, ry, 0x1e1a14); c = P.canvas(); skuggor.set(k, c); }
  g.globalAlpha = 0.3; g.drawImage(c, Math.round(cx - rx), Math.round(cy - ry)); g.globalAlpha = 1;
}

// ---------- paneler ----------
// typ: 'papp' kortpapp i plommonram · 'plo' mörk plommonpanel (duellen, natt) · 'mork' halvgenomskinlig
export function panel(x, y, w, h, typ = 'papp') {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  if (typ === 'mork') { g.globalAlpha = 0.84; rect(x, y, w, h, PAL.plo4); g.globalAlpha = 1; rect(x, y, w, 1, PAL.plo3); rect(x, y + h - 1, w, 1, PAL.kontur); return; }
  const mork = typ === 'plo';
  // träpärmen: mörkbrun kant, ljus överkant och vänsterkant, skuggad underkant (ljus uppifrån vänster)
  rect(x + 2, y, w - 4, h, PAL.kontur); rect(x, y + 2, w, h - 4, PAL.kontur); rect(x + 1, y + 1, w - 2, h - 2, PAL.kontur);
  rect(x + 2, y + 1, w - 4, h - 2, PAL.plo2); rect(x + 1, y + 2, w - 2, h - 4, PAL.plo2);
  rect(x + 3, y + 1, w - 6, 1, PAL.plo0); rect(x + 1, y + 3, 1, h - 7, PAL.plo1);
  rect(x + 1, y + h - 3, w - 2, 1, PAL.plo3); rect(x + w - 2, y + 3, 1, h - 6, PAL.plo3);
  // pergamentet (eller mörkt trä) med 1 bildpunkt mörkbrun kant, ljus överkant och mörk underkant
  rect(x + 3, y + 3, w - 6, h - 7, mork ? PAL.kontur : PAL.plo4);
  rect(x + 4, y + 4, w - 8, h - 9, mork ? PAL.plo3 : PAL.gr1);
  rect(x + 4, y + 4, w - 8, 1, mork ? PAL.plo2 : PAL.gr0);
  rect(x + 4, y + h - 7, w - 8, 2, mork ? PAL.plo4 : PAL.gr2);
  if (!mork) {   // små hörnprydnader i pergamentet, som Drömgårdens rutor
    for (const [hx, hy, sx, sy] of [[x + 6, y + 6, 1, 1], [x + w - 7, y + 6, -1, 1], [x + 6, y + h - 9, 1, -1], [x + w - 7, y + h - 9, -1, -1]]) {
      px(hx, hy, PAL.gr3); px(hx + sx, hy, PAL.gr3); px(hx + sx * 2, hy, PAL.gr2); px(hx, hy + sy, PAL.gr3); px(hx, hy + sy * 2, PAL.gr2);
    }
  }
  // guldhörn på pärmen, som på Drömgårdens bok
  for (const [hx, hy, sx, sy] of [[x + 1, y + 1, 1, 1], [x + w - 2, y + 1, -1, 1], [x + 1, y + h - 3, 1, -1], [x + w - 2, y + h - 3, -1, -1]]) {
    px(hx + sx, hy, PAL.gul1); px(hx, hy + sy, PAL.gul2); px(hx + sx, hy + sy, PAL.gul2); px(hx + sx * 2, hy, PAL.gul2); px(hx, hy + sy * 2, PAL.gul3);
  }
}
// en bjälke av brädor i tra-rampen (HUD, verktygsraden, navigeringen): fogar mellan brädorna, ljus överkant, mörk underkant
export function trabalk(x, y, w, h, mork = false) {
  x = Math.round(x); y = Math.round(y);
  const [l, b, s, m] = mork ? [PAL.plo2, PAL.plo3, PAL.plo4, PAL.kontur] : [PAL.plo1, PAL.plo2, PAL.plo3, PAL.plo4];
  rect(x, y, w, h, b);
  for (let yy = y + 7; yy < y + h - 1; yy += 8) { rect(x, yy, w, 1, s); rect(x, yy + 1, w, 1, l); }
  for (let yy = y, r = 0; yy < y + h; yy += 8, r++) for (let xx = x + ((r * 23) % 37); xx < x + w; xx += 37) rect(xx, yy, 1, Math.min(7, y + h - yy), s);
  rect(x, y, w, 1, l); rect(x, y + h - 1, w, 1, m);
}
// en liten pergamentlapp (HUD:ens mynt och rykte): 1 bildpunkt mörkbrun kant, ljus överkant, mörk underkant
export function lapp(x, y, w, h) {
  x = Math.round(x); y = Math.round(y);
  rect(x + 1, y, w - 2, h, PAL.kontur); rect(x, y + 1, w, h - 2, PAL.kontur);
  rect(x + 1, y + 1, w - 2, h - 2, PAL.gr1); rect(x + 1, y + 1, w - 2, 1, PAL.gr0); rect(x + 1, y + h - 3, w - 2, 2, PAL.gr2);
}
// ett band med rubrik: en träskylt i tra-rampen (Drömgårdens band), centrerat
export function band(cx, y, s, f = PAL.plo2) {
  const w = textW(s) + 22, x = Math.round(cx - w / 2);
  rect(x - 6, y + 4, 7, 10, PAL.kontur); rect(x + w - 1, y + 4, 7, 10, PAL.kontur);
  rect(x - 5, y + 5, 6, 8, PAL.plo3); rect(x + w - 1, y + 5, 6, 8, PAL.plo3); rect(x - 5, y + 5, 6, 1, PAL.plo2); rect(x + w - 1, y + 5, 6, 1, PAL.plo2);
  px(x - 5, y + 9, PAL.kontur); px(x + w + 4, y + 9, PAL.kontur);
  rect(x + 1, y, w - 2, 16, PAL.kontur); rect(x, y + 1, w, 14, PAL.kontur);
  rect(x + 1, y + 1, w - 2, 14, f);
  rect(x + 1, y + 1, w - 2, 1, PAL.plo0); rect(x + 1, y + 2, 1, 11, PAL.plo1); rect(x + 1, y + 13, w - 2, 1, PAL.plo3);
  px(x + 3, y + 4, PAL.plo3); px(x + w - 4, y + 4, PAL.plo3); px(x + 3, y + 11, PAL.plo3); px(x + w - 4, y + 11, PAL.plo3);   // spikar
  text(g, s, cx, y + 4, { align: 'c', color: PAL.vit, shadow: PAL.plo4 });
}

// ---------- knappar: runda brickor med en läpp som försvinner när man trycker ----------
const FARG = {
  gul: [PAL.gul0, PAL.gul2, PAL.gul4, PAL.ink], ora: [PAL.ora0, PAL.ora2, PAL.ora4, PAL.vit],
  gron: [PAL.filt0, PAL.filt2, PAL.filt4, PAL.vit], plo: [PAL.plo0, PAL.plo2, PAL.plo4, PAL.vit],
  bla: [PAL.bla0, PAL.bla2, PAL.bla4, PAL.vit], gra: [PAL.sten1, PAL.sten2, PAL.sten4, PAL.vit2],
  papp: [PAL.gr0, PAL.gr2, PAL.gr4, PAL.ink], rod: [PAL.rod0, PAL.rod2, PAL.rod3, PAL.vit],
};
export function platta(x, y, w, h, farg = 'gul', nere = false) {
  const [l, b, m] = FARG[farg] || FARG.gul, lapp = nere ? 0 : 2;
  x = Math.round(x); y = Math.round(y) + (nere ? 2 : 0); h -= 2;
  rect(x + 2, y, w - 4, h + lapp, PAL.kontur); rect(x, y + 2, w, h + lapp - 4, PAL.kontur); rect(x + 1, y + 1, w - 2, h + lapp - 2, PAL.kontur);
  rect(x + 2, y + 1, w - 4, h + lapp - 2, m); rect(x + 1, y + 2, w - 2, h + lapp - 4, m);
  rect(x + 2, y + 1, w - 4, h - 2, b); rect(x + 1, y + 2, w - 2, h - 4, b);
  rect(x + 3, y + 1, w - 6, 1, l); rect(x + 1, y + 3, 1, h - 6, l);
  return y;
}
export function knappRita(x, y, w, h, s, o = {}) {
  const farg = o.farg || 'gul', [, , , tf] = FARG[farg] || FARG.gul, nere = !!o.nere;
  const yy = platta(x, y, w, h, o.av ? 'gra' : farg, nere);
  const ty = yy + Math.round((h - 2 - 7) / 2) - 1;
  if (o.ikon) {
    const iw = o.ikon.width, tw = s ? textW(s) + 3 : 0, x0 = Math.round(x + (w - iw - tw) / 2);
    g.drawImage(o.ikon, x0, Math.round(yy + (h - 2 - o.ikon.height) / 2));
    if (s) text(g, s, x0 + iw + 3, ty, { color: tf, shadow: o.av ? null : 'rgba(42,28,30,0.3)' });
  } else if (s) text(g, s, x + w / 2, ty, { align: 'c', color: o.av ? PAL.sten3 : tf, shadow: o.av ? null : 'rgba(42,28,30,0.3)' });
}
export function stapel(x, y, w, h, del, f = PAL.gul2, bak = PAL.plo4) {
  rect(x, y, w, h, PAL.kontur); rect(x + 1, y + 1, w - 2, h - 2, bak);
  const fw = Math.round((w - 2) * Math.max(0, Math.min(1, del)));
  rect(x + 1, y + 1, fw, h - 2, f);
  if (fw > 1) rect(x + 1, y + 1, fw, 1, 'rgba(255,248,236,0.4)');
}
// en röd prick (något väntar)
export function prick(x, y) { rect(x - 1, y - 2, 4, 6, PAL.kontur); rect(x - 2, y - 1, 6, 4, PAL.kontur); rect(x - 1, y - 1, 4, 4, PAL.ora2); px(x, y - 1, PAL.ora0); }
export function stycke(s, x, y, maxW, o = {}) {
  const rader = wrap(s, maxW);
  rader.forEach((r, i) => text(g, r, o.align === 'c' ? x + maxW / 2 : x, y + i * (o.lh || LINE), o));
  return rader.length * (o.lh || LINE);
}
export { text, textW, wrap, LINE };
export const skriv = (s, x, y, o) => text(g, s, x, y, o);

// ---------- pekskärmen ----------
// Varje bildruta registrerar ritkoden sina tryckytor (zon). Ett tryck träffar den senast registrerade ytan under
// fingret (det som ritats överst). Ytor kan vara större än det som syns, så att små knappar blir lätta att träffa.
let zoner = [], nyaZoner = [];
export const pek = { ner: false, x: 0, y: 0, x0: 0, y0: 0, t0: 0, zon: null, drag: false, blockerad: false, rullar: false };
export function zon(id, x, y, w, h, gor, o = {}) { nyaZoner.push({ id, x, y, w, h, gor, nyp: o.nyp ?? 4, ljud: o.ljud ?? 'tap' }); }
export function zonerKlara() { zoner = nyaZoner; nyaZoner = []; }
export const zonAntal = () => nyaZoner.length;
// rullande listor: ytor som ritats sedan `fran` och hamnar utanför [y0, y1) tas bort, resten klipps
export function klippZoner(fran, y0, y1) {
  const kvar = nyaZoner.slice(0, fran);
  for (const z of nyaZoner.slice(fran)) {
    const a = Math.max(z.y, y0), b = Math.min(z.y + z.h, y1);
    if (b - a >= 4) kvar.push({ ...z, y: a, h: b - a, nyp: Math.min(z.nyp, 2) });
  }
  nyaZoner = kvar;
}
// guiden: ytorna i den här bildrutan vars id börjar med prefixet
export const nyaZonerMed = (pre) => nyaZoner.filter((z) => z.id.startsWith(pre) && z.gor);
// guiden: allt annat blir otryckbart, bara ytorna i listan går att trycka på
export function baraZon(lista, ovrigt) { nyaZoner.push({ id: 'guide_block', x: -99, y: -99, w: 9999, h: 9999, gor: ovrigt, nyp: 0, ljud: null }); for (const z of lista || []) nyaZoner.push(z); }
export const harZon = (id) => zoner.some((z) => z.id === id);
export const zonAv = (id) => zoner.find((z) => z.id === id) || (id.endsWith('*') ? zoner.find((z) => z.id.startsWith(id.slice(0, -1))) : null) || null;
function traff(x, y) {
  for (let i = zoner.length - 1; i >= 0; i--) { const z = zoner[i], n = z.nyp; if (x >= z.x - n && x < z.x + z.w + n && y >= z.y - n && y < z.y + z.h + n) return z; }
  return null;
}
let vidTryck = null, vidLjud = null, spar = null;
export function pekskarm({ tryck, ljud, sparning }) {
  vidTryck = tryck; vidLjud = ljud; spar = sparning;
  const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * V.W, y: (e.clientY - r.top) / r.height * V.H }; };
  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const p = pos(e);
    Object.assign(pek, { ner: true, x: p.x, y: p.y, x0: p.x, y0: p.y, t0: performance.now(), drag: false, rullar: false, id: e.pointerId });
    pek.zon = traff(p.x, p.y);
    try { cv.setPointerCapture(e.pointerId); } catch { /* ok */ }
    spar?.('ner', p);
  }, { passive: false });
  cv.addEventListener('pointermove', (e) => {
    if (!pek.ner || e.pointerId !== pek.id) return;
    const p = pos(e); pek.x = p.x; pek.y = p.y;
    if (Math.hypot(p.x - pek.x0, p.y - pek.y0) > 6) pek.drag = true;
    spar?.('drag', p);
  });
  const upp = (e) => {
    if (!pek.ner || e.pointerId !== pek.id) return;
    const p = pos(e); pek.ner = false;
    spar?.('upp', p);
    const z = traff(p.x, p.y);
    if (z && pek.zon && z.id === pek.zon.id && !pek.blockerad && !pek.rullar) { sistaZon = z.id; if (z.ljud) vidLjud?.(z.ljud); z.gor?.(); vidTryck?.(z.id); }
    pek.zon = null; pek.drag = false;
  };
  cv.addEventListener('pointerup', upp);
  cv.addEventListener('pointercancel', (e) => { pek.ner = false; pek.zon = null; spar?.('upp', pos(e)); });
}
// knappen som skakar när mynten inte räcker (rapporten a8): skaka(id) från main.js, sistaZon = senast tryckta yta
let sistaZon = null, skak = { id: null, t: 0 };
export const senastTryckt = () => sistaZon;
export function skaka(id) { if (id) skak = { id, t: performance.now() }; }
const rodCache = new WeakMap();
function rodIkon(c) {
  if (rodCache.has(c)) return rodCache.get(c);
  const r = document.createElement('canvas'); r.width = c.width; r.height = c.height;
  const x = r.getContext('2d'); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.7; x.fillStyle = PAL.rod2; x.fillRect(0, 0, r.width, r.height);
  rodCache.set(c, r); return r;
}
// en knapp som både ritas och blir en tryckyta
export function knapp(id, x, y, w, h, s, gor, o = {}) {
  const nere = pek.ner && pek.zon?.id === id;
  const sa = skak.id === id ? (performance.now() - skak.t) / 400 : 1;
  if (sa < 1) {
    const dx = [0, -2, 2, -2, 2, -1, 1, 0][Math.floor(sa * 8)] || 0;
    knappRita(x + dx, y, w, h, s, { ...o, nere, ikon: o.ikon && Math.floor(sa * 6) % 2 === 0 ? rodIkon(o.ikon) : o.ikon });
  } else knappRita(x, y, w, h, s, { ...o, nere });
  if (!o.av || o.tryckAv) zon(id, x, y, w, h, o.av && !o.tryckAv ? null : gor, o);
}
