// TCG Card Shop – kunderna, samlarna, stamkunderna och butiksägaren som små pixelfigurer (ca 24 bildpunkter höga,
// stort huvud, ögon med vit glimt, rosa kind). Ritade i platta ytor med ljus uppifrån vänster och sel-out-kontur
// (window.ARK.Pix(...).kontur()). Riktning: 0 framifrån, 1 bakifrån, 2 från sidan (höger; vänster = spegling).
// Bild: 0 står, 1 och 2 går. Kunder bär ryggsäck och kortpärm, samlare en väst och en lupp.
const CW = 16, CH = 26;
const HUD = [[0xffe0c0, 0xf4c098, 0xd8986e], [0xffe8d8, 0xf6d2c0, 0xdaa898], [0xf0b880, 0xd8945c, 0xb0703c], [0xc88a5c, 0xa86a40, 0x804c2c], [0x8c5a3c, 0x6c4028, 0x4c2c1c]];
const HAR = [[0xffb85c, 0xe8822e, 0xb4541e], [0xffe9a0, 0xf2c860, 0xc89438], [0xb88458, 0x8a5a34, 0x5e3a20], [0x6a6478, 0x46405a, 0x2c2840], [0xff9a8c, 0xe85a5c, 0xb0303e], [0xf2f0ec, 0xcfccd4, 0xa09cac], [0x7a5040, 0x523428, 0x34201c]];
const TROJA = [[0xffb0a0, 0xec6a58, 0xc0403c], [0xa8e4b8, 0x62c084, 0x3a9462], [0xffe9a0, 0xf6cc5c, 0xd89e38], [0xb8d8ff, 0x78a8ec, 0x4a78c8], [0xe0b8f0, 0xb884d8, 0x8a58b0], [0xffd0a0, 0xf6a04a, 0xd07428], [0xd8c8b8, 0xb0a090, 0x847468], [0xb98aa6, 0x7a4f6a, 0x5c3a52]];
const BYXOR = [[0x8fbcf2, 0x5a90dc, 0x3d6cb8], [0xa8b4c8, 0x74829c, 0x4e5a74], [0xd8b088, 0xb48658, 0x8a603a], [0x7a6a78, 0x4e4252, 0x342a3a], [0x8ed8a0, 0x52ac70, 0x347e52]];
const VASKA = [[0xd8a070, 0xa8703c, 0x744826], [0x8ed8a0, 0x52ac70, 0x347e52], [0xff9c84, 0xe05a4a, 0xb03a3a], [0x8fbcf2, 0x5a90dc, 0x3d6cb8]];
const SKOR = [0x7c4a2a, 0x56321e];
const VIT = 0xfff8ec, OGA = 0x2a1a26;

// ett utseende ur ett frö: { hud, har, harTyp, troja, byxor, vaska, keps, typ }
export function utseende(fro, typ = 'kund') {
  let s = (fro * 2654435761) >>> 0;
  const r = (n) => { s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) >>> 0; return s % n; };
  return { hud: r(HUD.length), har: r(HAR.length), harTyp: r(4), troja: r(TROJA.length), byxor: r(BYXOR.length), vaska: r(VASKA.length), keps: r(5) === 0, typ };
}
export const AGARE = { hud: 1, har: 2, harTyp: 1, troja: 7, byxor: 3, vaska: 0, keps: false, typ: 'agare' };

const cache = new Map();
export function figur(L, dir = 0, bildNr = 0) {
  const nyckel = JSON.stringify(L) + dir + bildNr;
  let c = cache.get(nyckel);
  if (c) return c;
  const P = window.ARK.Pix(CW, CH);
  const hud = HUD[L.hud], har = HAR[L.har], tr = TROJA[L.troja], by = BYXOR[L.byxor], va = VASKA[L.vaska];
  const gang = bildNr === 0 ? 0 : bildNr === 1 ? 1 : -1, bob = bildNr === 0 ? 0 : 1;
  const y0 = 1 - bob + 1;   // huvudets överkant
  const sida = dir === 2, bak = dir === 1;
  // ---- ben och skor ----
  const benY = y0 + 18;
  if (sida) {
    const fram = gang, bakb = -gang;
    P.rect(6 + bakb, benY, 3, 4, by[2]); P.rect(6 + bakb, benY + 4, 4, 2, SKOR[1]);
    P.rect(7 + fram, benY, 3, 4, by[1]); P.px(7 + fram, benY, by[0]); P.rect(7 + fram, benY + 4, 4, 2, SKOR[0]);
  } else {
    const vl = gang > 0 ? -1 : 0, hl = gang < 0 ? -1 : 0;
    P.rect(4, benY + vl, 3, 4, by[1]); P.px(4, benY + vl, by[0]); P.rect(4, benY + 4 + vl, 3, 2, SKOR[0]);
    P.rect(9, benY + hl, 3, 4, by[2]); P.rect(9, benY + 4 + hl, 3, 2, SKOR[1]);
    P.rect(7, benY, 2, 2, by[2]);
  }
  // ---- ryggsäck (syns bakifrån och från sidan) ----
  if (L.typ === 'kund' && (bak || sida)) {
    if (bak) { P.rect(4, y0 + 11, 8, 7, va[1]); P.rect(4, y0 + 11, 8, 1, va[0]); P.rect(4, y0 + 17, 8, 1, va[2]); P.rect(6, y0 + 14, 4, 2, va[2]); P.px(7, y0 + 14, va[0]); }
    else { P.rect(2, y0 + 11, 3, 7, va[1]); P.px(2, y0 + 11, va[0]); P.rect(2, y0 + 17, 3, 1, va[2]); }
  }
  // ---- kropp ----
  const kx = sida ? 5 : 3, kw = sida ? 6 : 10;
  P.rect(kx, y0 + 11, kw, 7, tr[1]);
  P.rect(kx, y0 + 11, kw, 1, tr[0]); P.rect(kx, y0 + 11, 1, 6, tr[0]);
  P.rect(kx + kw - 1, y0 + 12, 1, 6, tr[2]); P.rect(kx, y0 + 17, kw, 1, tr[2]);
  if (L.typ === 'samlare' && !bak) { P.rect(kx + 1, y0 + 12, 2, 5, 0x5c3a52); if (!sida) P.rect(kx + kw - 3, y0 + 12, 2, 5, 0x5c3a52); }
  if (L.typ === 'agare' && !bak) { P.rect(kx + 2, y0 + 13, kw - 4, 5, 0xf6e6cf); P.rect(kx + 2, y0 + 13, kw - 4, 1, VIT); if (!sida) P.px(kx + kw - 4, y0 + 15, 0xf2b33d); }
  if (L.typ === 'kund' && !bak && !sida) { P.px(kx + 1, y0 + 12, va[2]); P.px(kx + kw - 2, y0 + 12, va[2]); }
  // ---- armar och händer ----
  const arm = (x, sv, fram) => { const dy = fram ? gang : -gang; P.rect(x, y0 + 12 + (sida ? dy * 0 : 0), 2, 4, sv ? tr[2] : tr[1]); P.rect(x, y0 + 16, 2, 2, sv ? hud[1] : hud[0]); };
  if (sida) {
    // kortpärmen under armen (kunder) eller luppen (samlare)
    arm(7 + gang, false, true);
    if (L.typ === 'kund') { P.rect(9, y0 + 13, 3, 5, 0x3d6cb8); P.px(9, y0 + 13, 0x8fbcf2); P.rect(11, y0 + 13, 1, 5, 0x284a88); }
    if (L.typ === 'samlare') { P.rect(10, y0 + 13, 3, 3, 0xd8c8ac); P.px(11, y0 + 14, 0xb8e4f4); P.px(11, y0 + 16, 0x7c4a2a); P.px(12, y0 + 17, 0x7c4a2a); }
  } else {
    arm(1, false, true); arm(13, true, false);
    if (L.typ === 'kund' && !bak) { P.rect(12, y0 + 14, 3, 5, 0x3d6cb8); P.px(12, y0 + 14, 0x8fbcf2); P.rect(14, y0 + 15, 1, 4, 0x284a88); }
  }
  // ---- huvud ----
  const hx = sida ? 3 : 2, hw = sida ? 11 : 12;
  P.rect(hx + 1, y0, hw - 2, 11, hud[1]); P.rect(hx, y0 + 1, hw, 9, hud[1]);
  P.rect(hx + 1, y0 + 1, hw - 3, 1, hud[0]); P.rect(hx, y0 + 2, 1, 6, hud[0]);
  P.rect(hx + hw - 1, y0 + 3, 1, 6, hud[2]); P.rect(hx + 2, y0 + 10, hw - 4, 1, hud[2]);
  // hår
  const hs = har;
  if (bak) { P.rect(hx, y0, hw, 9, hs[1]); P.rect(hx + 1, y0, hw - 3, 1, hs[0]); P.rect(hx + hw - 2, y0 + 2, 2, 7, hs[2]); if (L.harTyp >= 2) P.rect(hx + 2, y0 + 9, hw - 4, L.harTyp === 3 ? 4 : 2, hs[1]); }
  else if (sida) {
    P.rect(hx, y0, hw, 3, hs[1]); P.rect(hx, y0, 4, 8, hs[1]); P.rect(hx + 1, y0, hw - 4, 1, hs[0]); P.rect(hx, y0 + 3, 1, 5, hs[2]);
    if (L.harTyp >= 2) P.rect(hx - 1, y0 + 5, 2, L.harTyp === 3 ? 7 : 4, hs[1]);
    if (L.harTyp === 1) P.rect(hx + hw - 3, y0 + 3, 2, 1, hs[1]);
  } else {
    P.rect(hx, y0, hw, 3, hs[1]); P.rect(hx + 1, y0, hw - 3, 1, hs[0]);
    P.rect(hx, y0 + 3, 2, L.harTyp >= 2 ? 7 : 4, hs[1]); P.rect(hx + hw - 2, y0 + 3, 2, L.harTyp >= 2 ? 7 : 4, hs[2]);
    if (L.harTyp === 1) { P.rect(hx + 3, y0 + 3, 4, 1, hs[1]); }
    if (L.harTyp === 3) { P.rect(hx - 1, y0 + 6, 2, 6, hs[1]); P.rect(hx + hw - 1, y0 + 6, 2, 6, hs[2]); }
    if (L.harTyp === 0) P.px(hx + 6, y0 - 1, hs[1]);
  }
  // keps
  if (L.keps) {
    const kc = [0xff9c84, 0xe8604c, 0xc23e3a];
    if (bak) { P.rect(hx, y0 - 1, hw, 3, kc[1]); P.rect(hx + 1, y0 - 1, hw - 3, 1, kc[0]); }
    else if (sida) { P.rect(hx, y0 - 1, hw - 1, 3, kc[1]); P.rect(hx + 1, y0 - 1, hw - 4, 1, kc[0]); P.rect(hx + hw - 1, y0 + 2, 3, 1, kc[2]); }
    else { P.rect(hx, y0 - 1, hw, 3, kc[1]); P.rect(hx + 1, y0 - 1, hw - 3, 1, kc[0]); P.rect(hx + 1, y0 + 2, hw - 2, 1, kc[2]); }
  }
  // ansikte
  if (!bak) {
    const oy = y0 + 5;
    if (sida) { P.rect(hx + 7, oy, 1, 2, OGA); P.px(hx + 7, oy, VIT); P.rect(hx + 6, oy + 3, 2, 1, 0xf08070); P.px(hx + 9, oy + 3, hud[2]); }
    else {
      P.rect(hx + 3, oy, 2, 2, OGA); P.rect(hx + hw - 5, oy, 2, 2, OGA); P.px(hx + 3, oy, VIT); P.px(hx + hw - 5, oy, VIT);
      P.rect(hx + 2, oy + 3, 2, 1, 0xf2a090); P.rect(hx + hw - 4, oy + 3, 2, 1, 0xf2a090);
      P.rect(hx + 5, oy + 3, 2, 1, 0xa8323c);
      if (L.typ === 'samlare') { P.ram(hx + 2, oy - 1, 4, 4, 0x5c3a52); P.ram(hx + hw - 6, oy - 1, 4, 4, 0x5c3a52); P.px(hx + 6, oy, 0x5c3a52); P.px(hx + 7, oy, 0x5c3a52); }
    }
  }
  P.kontur();
  c = P.canvas();
  cache.set(nyckel, c);
  return c;
}
export const FIG = { B: CW, H: CH };
