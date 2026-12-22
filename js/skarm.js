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
// Träytor ritas en gång per storlek och sparas (omritningen 2026-12-22): långa brädor med ådring, kvistar och en ton per
// bräda, låg kontrast i fogarna så att de läses som trä och inte som tegel.
const traytor = new Map();
export function malaBrador(P, X, Y, w, h, rh, [ljus, bas, mrk, fog], fro = 0) {
  const { hash, mix } = window.ARK, px = (x, y, c) => { if (x >= 0 && y >= 0 && x < w && y < h) P.px(X + x, Y + y, c); };
  for (let r = 0, y0 = 0; y0 < h; r++, y0 += rh) {
    let x0 = -Math.floor(hash(r, 3, 9 + fro) * 70);
    for (let i = 0; x0 < w; i++) {
      const L = 74 + Math.floor(hash(r, i, 4 + fro) * 58), ton = hash(i, r, 7 + fro), c = mix(bas, ton < 0.5 ? mrk : ljus, Math.abs(ton - 0.5) * 0.7);
      for (let y = 0; y < rh; y++) for (let x = 0; x < L; x++) px(x0 + x, y0 + y, y === 0 ? mix(c, ljus, 0.55) : y === rh - 1 ? fog : c);
      for (let a = 0; a < 5; a++) {   // ådring: långa mjuka streck som följer brädan
        const ay = 2 + Math.floor(hash(i + a, r, 21 + fro) * (rh - 4)), ax = Math.floor(hash(a, r + i, 22 + fro) * (L - 26)) + 3, al = 9 + Math.floor(hash(a, i, 23 + fro) * 20);
        for (let x = 0; x < al; x++) px(x0 + ax + x, y0 + ay + (x > al * 0.6 ? 1 : 0), mix(c, a % 2 ? mrk : ljus, 0.42));
      }
      if (hash(r, i, 31 + fro) > 0.7) { const qx = x0 + 14 + Math.floor(hash(r, i, 32) * (L - 30)), qy = y0 + (rh >> 1), k = mix(c, mrk, 0.8); for (let q = -1; q < 3; q++) { px(qx + q, qy - 1, k); px(qx + q, qy + 1, k); } px(qx - 2, qy, k); px(qx + 3, qy, k); px(qx, qy, fog); px(qx + 1, qy, fog); }
      for (let y = 0; y < rh; y++) { px(x0 + L - 1, y0 + y, fog); if (y && y < rh - 1) px(x0, y0 + y, mix(c, ljus, 0.4)); }
      for (const [a, b] of [[2, 3], [2, rh - 4], [L - 4, 3], [L - 4, rh - 4]]) px(x0 + a, y0 + b, mix(c, fog, 0.8));   // spikar
      x0 += L;
    }
  }
}
export function brador(w, h, mork = false, rh = 11) {
  const k = w + 'x' + h + (mork ? 'm' : 'l') + rh;
  if (traytor.has(k)) return traytor.get(k);
  if (traytor.size > 60) traytor.clear();
  const P = window.ARK.Pix(w, h);
  malaBrador(P, 0, 0, w, h, rh, mork ? [0x8a5632, 0x74452a, 0x633821, 0x4a2a1a] : [0xbf8450, 0xa86e3e, 0x965e34, 0x74462a]);
  const c = P.canvas(); traytor.set(k, c); return c;
}
// typ: 'papp' pergament i träpärm · 'plo' mörk träpanel (duellen, natt) · 'mork' halvgenomskinlig
export function panel(x, y, w, h, typ = 'papp') {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  if (typ === 'mork') {
    g.globalAlpha = 0.9; rect(x + 1, y, w - 2, h, PAL.plo4); rect(x, y + 1, w, h - 2, PAL.plo4); g.globalAlpha = 1;
    rect(x + 2, y + 1, w - 4, 1, PAL.plo2); rect(x + 1, y + 2, 1, h - 4, PAL.plo3); rect(x + 2, y + h - 2, w - 4, 1, PAL.kontur);
    px(x + 2, y + 2, PAL.gul3); px(x + w - 3, y + 2, PAL.gul3); px(x + 2, y + h - 3, PAL.gul3); px(x + w - 3, y + h - 3, PAL.gul3);
    return;
  }
  const mork = typ === 'plo';
  // skuggan rutan kastar nedåt höger
  g.globalAlpha = 0.28; rect(x + 3, y + h, w - 3, 3, PAL.kontur); rect(x + w, y + 3, 2, h - 2, PAL.kontur); g.globalAlpha = 1;
  // träpärmen: mörkbrun kant, ljus överkant och vänsterkant, skuggad underkant (ljus uppifrån vänster)
  rect(x + 2, y, w - 4, h, PAL.kontur); rect(x, y + 2, w, h - 4, PAL.kontur); rect(x + 1, y + 1, w - 2, h - 2, PAL.kontur);
  rect(x + 2, y + 1, w - 4, h - 2, PAL.plo2); rect(x + 1, y + 2, w - 2, h - 4, PAL.plo2);
  rect(x + 3, y + 1, w - 6, 1, PAL.plo0); rect(x + 1, y + 3, 1, h - 7, PAL.plo1);
  rect(x + 1, y + h - 3, w - 2, 1, PAL.plo3); rect(x + w - 2, y + 3, 1, h - 6, PAL.plo3);
  for (let i = 12; i < w - 20; i += 29) { rect(x + i, y + 2, 9, 1, PAL.plo1); rect(x + i + 11, y + h - 4, 7, 1, PAL.plo3); }   // ådring
  // pergamentet (eller mörkt trä) med 1 bildpunkt mörkbrun kant
  rect(x + 3, y + 3, w - 6, h - 7, mork ? PAL.kontur : PAL.plo4);
  if (mork) { rect(x + 4, y + 4, w - 8, h - 9, PAL.plo3); rect(x + 4, y + 4, w - 8, 1, PAL.plo2); rect(x + 4, y + h - 7, w - 8, 2, PAL.plo4); }
  else {
    rect(x + 4, y + 4, w - 8, h - 9, '#f6e6c2');
    rect(x + 4, y + 4, w - 8, 1, PAL.gr2); rect(x + 4, y + 5, 1, h - 11, PAL.gr1);       // pärmens skugga på papperet
    rect(x + 4, y + h - 7, w - 8, 2, PAL.gr2); rect(x + 4, y + h - 8, w - 8, 1, PAL.gr1); rect(x + w - 5, y + 5, 1, h - 12, PAL.gr2);
    // en tunn tryckt linje innanför kanten, med rutor i hörnen
    const lx = x + 6, ly = y + 7, lw = w - 12, lh = h - 17;
    rect(lx + 5, ly, lw - 10, 1, PAL.gr2); rect(lx + 5, ly + lh, lw - 10, 1, PAL.gr2); rect(lx, ly + 5, 1, lh - 9, PAL.gr2); rect(lx + lw - 1, ly + 5, 1, lh - 9, PAL.gr2);
    for (const [hx, hy, sx, sy] of [[lx, ly, 1, 1], [lx + lw - 1, ly, -1, 1], [lx, ly + lh, 1, -1], [lx + lw - 1, ly + lh, -1, -1]]) {
      px(hx + sx * 2, hy + sy, PAL.gr3); px(hx + sx, hy + sy * 2, PAL.gr3); px(hx + sx * 3, hy + sy * 2, PAL.gr3); px(hx + sx * 2, hy + sy * 3, PAL.gr3); px(hx + sx * 2, hy + sy * 2, PAL.gul3);
      px(hx + sx * 4, hy, PAL.gr3); px(hx, hy + sy * 4, PAL.gr3);
    }
  }
  // mässingsbeslag i hörnen, som på Drömgårdens bok
  for (const [hx, hy, sx, sy] of [[x, y, 1, 1], [x + w - 1, y, -1, 1], [x, y + h - 2, 1, -1], [x + w - 1, y + h - 2, -1, -1]]) {
    for (let i = 1; i < 8; i++) { px(hx + sx * i, hy + sy, i < 7 ? PAL.gul1 : PAL.gul3); px(hx + sx, hy + sy * i, i < 7 ? PAL.gul2 : PAL.gul3); }
    for (let i = 2; i < 6; i++) { px(hx + sx * i, hy + sy * 2, PAL.gul2); px(hx + sx * 2, hy + sy * i, PAL.gul3); }
    px(hx + sx * 3, hy + sy * 3, PAL.gul3); px(hx + sx * 2, hy + sy * 2, PAL.gul0); px(hx + sx * 5, hy + sy * 2, PAL.gul4); px(hx + sx * 2, hy + sy * 5, PAL.gul4);
  }
}
// en bjälke av brädor (HUD, verktygsraden, navigeringen): ljus list upptill, mörk underkant
export function trabalk(x, y, w, h, mork = false) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  if (w < 1 || h < 1) return;
  g.drawImage(brador(w, h, mork), x, y);
  rect(x, y, w, 1, mork ? PAL.plo2 : PAL.plo0); rect(x, y + 1, w, 1, mork ? '#8a5632' : PAL.plo1);
  rect(x, y + h - 2, w, 1, mork ? PAL.plo4 : PAL.plo3); rect(x, y + h - 1, w, 1, PAL.kontur);
}
// en liten pergamentlapp (HUD:ens mynt och rykte): 1 bildpunkt mörkbrun kant, ljus överkant, mörk underkant och nitar
// en ruta i en lista eller ett rutnät: rundade hörn, ljus kant upptill och skugga nertill
export function cell(x, y, w, h, f = PAL.gr0, kant = PAL.kontur) {
  rect(x + 1, y, w - 2, h, kant); rect(x, y + 1, w, h - 2, kant); rect(x + 1, y + 1, w - 2, h - 2, f);
  g.globalAlpha = 0.6; rect(x + 1, y + 1, w - 2, 1, PAL.vit); g.globalAlpha = 0.35; rect(x + 1, y + 2, 1, h - 4, PAL.vit);
  g.globalAlpha = 0.16; rect(x + 1, y + h - 3, w - 2, 2, PAL.plo4); rect(x + w - 2, y + 2, 1, h - 5, PAL.plo4); g.globalAlpha = 1;
}
export function lapp(x, y, w, h) {
  x = Math.round(x); y = Math.round(y);
  g.globalAlpha = 0.3; rect(x + 1, y + h, w - 1, 1, PAL.kontur); g.globalAlpha = 1;
  rect(x + 1, y, w - 2, h, PAL.kontur); rect(x, y + 1, w, h - 2, PAL.kontur);
  rect(x + 1, y + 1, w - 2, h - 2, PAL.gr1); rect(x + 1, y + 1, w - 2, 1, PAL.vit); rect(x + 1, y + 2, 1, h - 5, PAL.gr0);
  rect(x + 1, y + h - 3, w - 2, 1, PAL.gr2); rect(x + 1, y + h - 2, w - 2, 1, PAL.gr3); rect(x + w - 2, y + 2, 1, h - 5, PAL.gr2);
  for (const [a, b] of [[2, 2], [w - 3, 2], [2, h - 4], [w - 3, h - 4]]) px(x + a, y + b, PAL.gr3);
}
// ett band med rubrik: en träskylt med mässingsnitar och vikta ändar, centrerat
export function band(cx, y, s, f = PAL.plo2) {
  const w = textW(s) + 22, x = Math.round(cx - w / 2);
  for (const [ex, v] of [[x - 8, 1], [x + w - 1, -1]]) {   // ändarna, vikta bakåt med ett hack
    rect(ex, y + 4, 9, 11, PAL.kontur); rect(ex + (v > 0 ? 1 : 0), y + 5, 8, 9, PAL.plo3); rect(ex + (v > 0 ? 1 : 0), y + 5, 8, 1, PAL.plo2); rect(ex + (v > 0 ? 1 : 0), y + 12, 8, 2, PAL.plo4);
    const hx = v > 0 ? ex : ex + 8; px(hx, y + 9, PAL.plo1); px(hx, y + 8, PAL.kontur); px(hx, y + 10, PAL.kontur); px(hx + v, y + 9, PAL.kontur);
    rect(v > 0 ? x - 2 : x + w, y + 6, 2, 7, PAL.plo4);
  }
  rect(x + 1, y, w - 2, 17, PAL.kontur); rect(x, y + 1, w, 15, PAL.kontur);
  rect(x + 1, y + 1, w - 2, 15, f);
  g.globalAlpha = 0.45; rect(x + 1, y + 1, w - 2, 1, PAL.vit); g.globalAlpha = 0.22; rect(x + 1, y + 2, 1, 12, PAL.vit); rect(x + 5, y + 3, Math.round(w * 0.3), 1, PAL.vit); rect(x + Math.round(w * 0.62), y + 12, Math.round(w * 0.25), 1, PAL.vit);
  g.globalAlpha = 0.28; rect(x + 1, y + 13, w - 2, 3, PAL.kontur); rect(x + w - 2, y + 2, 1, 11, PAL.kontur); g.globalAlpha = 1;
  for (const [a, b] of [[3, 4], [w - 5, 4], [3, 10], [w - 5, 10]]) { px(x + a, y + b, PAL.gul1); px(x + a + 1, y + b, PAL.gul3); px(x + a, y + b + 1, PAL.gul3); px(x + a + 1, y + b + 1, PAL.kontur); }
  text(g, s, cx, y + 4, { align: 'c', color: PAL.vit, shadow: PAL.plo4 });
}

// ---------- knappar: runda brickor med en läpp som försvinner när man trycker ----------
// ljus, yta, ytans skugga, läpp, text
const FARG = {
  gul: [PAL.gul0, '#f8c448', '#e8a42e', '#a8661c', PAL.ink], ora: [PAL.ora0, '#e4704a', '#cc5434', '#8a3024', PAL.vit],
  gron: [PAL.filt0, '#52a058', '#3e8648', '#255a34', PAL.vit], plo: [PAL.plo0, '#b07442', '#965e34', '#5e361f', PAL.vit],
  bla: [PAL.bla0, '#4c9ed2', '#3684ba', '#214e84', PAL.vit], gra: ['#c4bcac', '#9a9286', '#867e74', '#58524c', PAL.vit2],
  papp: [PAL.vit, '#f0dcae', '#e0c68e', '#a8824e', PAL.ink], rod: [PAL.rod0, '#d44c44', '#b83a38', '#7a2230', PAL.vit],
};
export function platta(x, y, w, h, farg = 'gul', nere = false) {
  const [l, b, s, m] = FARG[farg] || FARG.gul, lapp = nere ? 0 : 2;
  x = Math.round(x); y = Math.round(y) + (nere ? 2 : 0); h -= 2;
  rect(x + 2, y, w - 4, h + lapp, PAL.kontur); rect(x, y + 2, w, h + lapp - 4, PAL.kontur); rect(x + 1, y + 1, w - 2, h + lapp - 2, PAL.kontur);
  rect(x + 2, y + 1, w - 4, h + lapp - 2, m); rect(x + 1, y + 2, w - 2, h + lapp - 4, m);
  rect(x + 2, y + 1, w - 4, h - 2, b); rect(x + 1, y + 2, w - 2, h - 4, b);
  const sk = h > 14 ? 3 : 2;                                        // ytans undre del är en ton mörkare
  rect(x + 1, y + h - 2 - sk, w - 2, sk, s); rect(x + 2, y + h - 2, w - 4, 1, s); rect(x + w - 2, y + 3, 1, h - 5, s);
  rect(x + 3, y + 1, w - 6, 1, l); rect(x + 1, y + 3, 1, h - 6, l); px(x + 2, y + 2, l);
  if (w > 24) { px(x + w - 4, y + 2, l); px(x + w - 5, y + 2, l); }   // reflexen uppe till höger
  return y;
}
export function knappRita(x, y, w, h, s, o = {}) {
  const farg = o.farg || 'gul', tf = (FARG[farg] || FARG.gul)[4], nere = !!o.nere;
  const yy = platta(x, y, w, h, o.av ? 'gra' : farg, nere);
  const ty = yy + Math.round((h - 2 - 7) / 2) - 1, sk = tf === PAL.ink ? 'rgba(255,248,236,0.55)' : 'rgba(42,28,30,0.45)';
  if (o.ikon) {
    const iw = o.ikon.width, tw = s ? textW(s) + 3 : 0, x0 = Math.round(x + (w - iw - tw) / 2);
    g.drawImage(o.ikon, x0, Math.round(yy + (h - 2 - o.ikon.height) / 2));
    if (s) text(g, s, x0 + iw + 3, ty, { color: o.av ? '#4a443e' : tf, shadow: o.av ? null : sk });
  } else if (s) text(g, s, x + w / 2, ty, { align: 'c', color: o.av ? '#4a443e' : tf, shadow: o.av ? null : sk });
}
export function stapel(x, y, w, h, del, f = PAL.gul2, bak = PAL.plo4) {
  rect(x, y, w, h, PAL.kontur); rect(x + 1, y + 1, w - 2, h - 2, bak);
  const fw = Math.round((w - 2) * Math.max(0, Math.min(1, del)));
  rect(x + 1, y + 1, fw, h - 2, f);
  if (fw > 1) { rect(x + 1, y + 1, fw, 1, 'rgba(255,248,236,0.55)'); rect(x + 1, y + h - 2, fw, 1, 'rgba(42,28,30,0.22)'); }
  for (let i = 1; i < 5; i++) rect(x + Math.round(w * i / 5), y + 1, 1, h - 2, 'rgba(42,28,30,0.18)');   // delstreck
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
