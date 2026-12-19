// TCG Card Shop – butiken i Wickport som scen: väggen med hyllorna och dörren, vitrinen, kassadisken med ägaren och
// spelborden med grön filt. Bakgrunden (vägg, golv, möbler som inte ändras) ritas en gång per storlek och
// utbyggnadsläge i en egen canvas med window.ARK.Pix; det som rör sig ritas ovanpå varje bildruta.
// LAYOUT ger platserna som butik.js (kunderna) och main.js (tryckytorna) använder.
import { g, PAL, rect, px, skugga, bild, skriv, zon, prick, textW } from './skarm.js';
import { figur, AGARE, BITRADE } from './figurer.js';
import * as GR from './grafik.js';
import { S, harHylla, byggt, vitrinPlatser, ager, harInred, hetSerie, temaButik } from './lager.js';
import { T } from './sprak.js';
import { text } from './font.js';
import { KORT, ELEMENT, SALLSYNT, GLANSER } from './kort.js';

const A = () => window.ARK;
const hex = (c) => parseInt(c.slice(1), 16);

// små paket och kort för hyllan, vitrinen och pratbubblan, ritade i sin egen storlek (ingen nedskalning, pixelstil.md)
const sma = new Map();
function miniPaket(e, w = 9, h = 13) {
  const k = 'p' + e + w + 'x' + h;
  if (sma.has(k)) return sma.get(k);
  const P = A().Pix(w + 2, h + 2), r = ELEMENT[e].ramp.map(hex);
  P.rect(1, 1, w, h, r[1]); P.rect(1, 1, 1, h, r[0]); P.rect(w, 1, 1, h, r[2]);
  for (let x = 1; x <= w; x++) P.px(x, 1, x % 2 ? r[3] : r[2]);
  P.rect(1, h, w, 1, r[3]);
  if (h >= 11) { P.rect(3, 4, w - 4, Math.max(2, h - 9), 0xfff8ec); P.px(Math.floor(w / 2) + 1, 5, r[2]); }
  P.rect(2, h - 2, w - 2, 1, 0xf2b33d);
  P.kontur();
  const c = P.canvas(); sma.set(k, c); return c;
}
function miniKort(id) {
  const k = 'k' + id;
  if (sma.has(k)) return sma.get(k);
  const c0 = KORT[id], r = ELEMENT[c0.e].ramp.map(hex), glans = GLANSER(c0.sallsynt);
  const P = A().Pix(10, 13);
  P.rect(1, 1, 8, 11, glans ? (c0.sallsynt === 'legend' ? 0xf2b33d : 0xd8d0c0) : r[2]);
  P.rect(2, 2, 6, 5, r[4]); P.rect(3, 4, 4, 2, r[1]); P.px(4, 3, r[0]);
  P.rect(2, 8, 6, 2, 0xf6e6cf); P.px(8, 10, hex(SALLSYNT[c0.sallsynt].farg));
  P.kontur();
  const c = P.canvas(); sma.set(k, c); return c;
}

// ---------- platserna ----------
// scenen: x 0..w, y 0..h (relativt sy). Väggen är 96–150 bildpunkter hög, golvet tar resten (minst 150).
export const L = { sy: 0, w: 216, h: 260, fy: 110 };
export function layout(sy, w, h) {
  L.sy = sy; L.w = w; L.h = h; L.fy = Math.max(96, Math.min(150, h - 150));
  const F = h - L.fy;
  const hw = 40, gap = 4;
  L.hylla = [0, 1, 2, 3].map((i) => ({ x: 6 + i * (hw + gap), y: L.fy - 58, w: hw, h: 64 }));
  L.dorr = { x: w - 34, y: L.fy - 50, w: 26, h: 52 };
  L.vitrin = { x: 8, y: L.fy + 46, w: Math.min(104, w - 120), h: 30 };
  L.disk = { x: w - 92, y: L.fy + 44, w: 84, h: 34 };
  L.agare = { x: w - 44, y: L.fy + 46 };
  L.bord = [{ x: 12, y: L.fy + Math.max(106, F - 44), w: 72, h: 24 }, { x: 104, y: L.fy + Math.max(106, F - 44), w: 72, h: 24 }];
  L.ko = { x: w - 58, y: L.fy + 96 };
  L.gang = L.fy + 26;     // där kunderna går framför hyllorna
  // inredningens platser (rapporten s6): x och underkant. Längs kanterna och mellan borden, så att gångarna är fria.
  const by = L.bord[0].y, mitt = Math.round((L.fy + 100 + by) / 2);
  L.inred = {
    matta: { x: Math.round(w / 2 - 32), y: mitt + 9 },
    vaxt: { x: 2, y: by - 4 },
    soffa: { x: 4, y: L.fy + 126 },
    lampa: { x: w - 14, y: by + 22 },
    akvarium: { x: w - 42, y: L.fy + 142 },
    staty: { x: 84, y: by + 22 },
  };
  return L;
}

// ---------- bakgrunden ----------
let bakgrund = null, bakNyckel = '';
function ritaBakgrund() {
  const { w, h, fy } = L, P = A().Pix(w, h), PALA = A().PAL;
  // Vinterbutiken (rapporten p6, eget köp): blå tapet med snöflingor, snö utanför fönstret och en girlang över skylten
  const vinter = temaButik() === 'vinter';
  // tapet: varma sandränder (Drömgårdens sand-ramp) med en panel av trä nedtill
  for (let y = 0; y < fy; y++) for (let x = 0; x < w; x++) {
    const rand = (x % 12) < 6;
    P.px(x, y, vinter ? (rand ? 0x5a7aa8 : 0x4e6c98) : (rand ? 0xf2dca0 : 0xe2c27e));
  }
  for (let x = 0; x < w; x += 12) for (let y = 4; y < fy - 30; y += 10) {
    if (vinter) { P.px(x + 9, y, 0xd8e8f8); P.px(x + 8, y, 0x8aa8d0); P.px(x + 10, y, 0x8aa8d0); P.px(x + 9, y - 1, 0x8aa8d0); P.px(x + 9, y + 1, 0x8aa8d0); P.px(x + 3, y + 5, 0x3e5a84); }
    else { P.px(x + 9, y, 0xd8a868); P.px(x + 8, y, 0xfff4dc); P.px(x + 3, y + 5, 0xc8a062); }
  }
  P.rect(0, 0, w, 3, vinter ? 0x3e5a84 : 0xa46a3a); P.rect(0, 0, w, 1, vinter ? 0x5a7aa8 : 0xc98e52); P.rect(0, 3, w, 1, vinter ? 0x2e4468 : 0x7c4a2a);
  if (!vinter) P.rect(0, 4, w, 1, 0xc8a062);   // takfotslistens skugga på tapeten
  // panelen
  P.rect(0, fy - 28, w, 28, 0xa46a3a);
  for (let x = 0; x < w; x += 9) { P.rect(x, fy - 28, 1, 28, 0x7c4a2a); P.rect(x + 1, fy - 28, 1, 28, 0xc98e52); }
  P.rect(0, fy - 30, w, 2, 0xe8b878); P.rect(0, fy - 28, w, 1, 0x7c4a2a); P.rect(0, fy - 2, w, 2, 0x56321e);
  // golv: trägolv i plankor med fogar (ingen kontur på golvet)
  for (let y = fy; y < h; y++) for (let x = 0; x < w; x++) {
    const rad = Math.floor((y - fy) / 7), forsk = (rad * 23) % 31, fog = ((x + forsk) % 31) === 0, kant = (y - fy) % 7 === 0;
    let c = rad % 2 ? 0xc98e52 : 0xd09656;
    if (kant) c = 0xa46a3a; else if (fog) c = 0xa46a3a; else if ((y - fy) % 7 === 1) c = 0xe0a868;
    P.px(x, y, c);
  }
  // matta framför disken
  P.rect(w - 106, fy + 84, 96, 16, 0xa8442c); P.rect(w - 104, fy + 86, 92, 12, 0xd9643a); P.rect(w - 100, fy + 89, 84, 6, 0xf2b33d); P.rect(w - 98, fy + 90, 80, 4, 0xd9643a);
  // skylten på väggen (namnet på butiken)
  const sx = Math.round(w / 2 - 44);
  P.rect(sx, 8, 88, 16, 0x56321e); P.rect(sx + 1, 9, 86, 14, 0x7c4a2a); P.rect(sx + 1, 9, 86, 1, 0xc98e52); P.rect(sx + 1, 10, 1, 12, 0xa46a3a); P.rect(sx + 1, 22, 86, 1, 0x56321e);
  for (const [a, b] of [[2, 2], [85, 2], [2, 11], [85, 11]]) P.px(sx + a, 9 + b, 0xd8a030);   // mässingsskruvar
  P.skugga(sx + 44, 25, 42, 1, 0.18);
  P.rect(sx + 10, 4, 1, 5, 0x56321e); P.rect(sx + 77, 4, 1, 5, 0x56321e);
  // dörren med fönster och klocka
  const d = L.dorr;
  P.rect(d.x - 2, d.y - 2, d.w + 4, d.h + 2, 0x56321e);
  P.rect(d.x, d.y, d.w, d.h, 0xa46a3a); P.rect(d.x, d.y, 1, d.h, 0xc98e52); P.rect(d.x + d.w - 1, d.y, 1, d.h, 0x7c4a2a);
  P.rect(d.x + 4, d.y + 5, d.w - 8, 18, 0x6cc4e4); P.rect(d.x + 4, d.y + 5, d.w - 8, 1, 0xb8ecf4); P.rect(d.x + 12, d.y + 5, 1, 18, 0x56321e);
  P.px(d.x + 6, d.y + 8, 0xfff8ec); P.px(d.x + 7, d.y + 7, 0xfff8ec);
  P.rect(d.x + 4, d.y + 28, d.w - 8, 16, 0x7c4a2a); P.rect(d.x + 5, d.y + 29, d.w - 10, 14, 0x8c5a34);
  P.rect(d.x + d.w - 6, d.y + 26, 2, 3, 0xf2b33d);
  P.rect(d.x + d.w / 2 - 2, d.y - 6, 4, 4, 0xf2b33d); P.px(d.x + d.w / 2 - 1, d.y - 6, 0xfff0a0);
  // fönster på väggen (Wickports hamn utanför)
  if (w > 200) {
    const fx = L.hylla[3].x + 6, fyy = 30, fw = Math.min(34, L.dorr.x - fx - 8);
    if (fw > 18) {
      P.rect(fx - 2, fyy - 2, fw + 4, 26, 0x56321e); P.rect(fx, fyy, fw, 22, 0x6cc4e4); P.rect(fx, fyy + 14, fw, 8, 0x3e92c8);
      for (let x = 0; x < fw; x += 5) P.px(fx + x + 1, fyy + 16, 0xb8ecf4);
      P.rect(fx + 4, fyy + 8, 6, 6, 0xfff8ec); P.rect(fx + 6, fyy + 4, 1, 4, 0x56321e); P.rect(fx + 5, fyy + 5, 4, 3, 0xf6e6cf);
      if (vinter) {   // snö på taken och i luften
        P.rect(fx, fyy, fw, 14, 0xb8cce0); P.rect(fx, fyy + 14, fw, 8, 0xf4f8fc);
        P.rect(fx + 4, fyy + 8, 6, 6, 0xfff8ec); P.rect(fx + 3, fyy + 7, 8, 2, 0xffffff);
        for (const [a, b] of [[2, 2], [9, 4], [14, 1], [18, 6], [24, 3], [27, 9], [12, 10], [21, 12]]) if (a < fw) P.px(fx + a, fyy + b, 0xffffff);
      }
      P.rect(fx + Math.floor(fw / 2), fyy, 1, 22, 0x56321e); P.rect(fx, fyy + 11, fw, 1, 0x56321e);
    }
  }
  // dekor: affischer och växter
  if (byggt('dekor')) {
    for (const [x, f] of [[8, 0xd9643a], [L.hylla[1].x + 12, 0x3e92c8]]) { P.rect(x, 30, 16, 20, 0xfff8ec); P.rect(x + 1, 31, 14, 18, f); P.ellips(x + 8, 39, 4, 4, 0xf2b33d); P.rect(x + 3, 45, 10, 2, 0xfff8ec); }
    for (const x of [w - 104, 2]) { P.rect(x, fy + 30, 10, 8, 0xa8442c); P.rect(x, fy + 30, 10, 1, 0xd9643a); P.ellips(x + 5, fy + 24, 6, 6, 0x62ac5e); P.ellips(x + 3, fy + 22, 3, 3, 0x9ad67e); P.px(x + 7, fy + 20, 0x448a4c); }
  }
  // lampor i taket
  if (byggt('lampor')) for (const x of [Math.round(w * 0.25), Math.round(w * 0.6)]) { P.rect(x, 0, 1, 6, 0x56321e); P.rect(x - 4, 6, 9, 4, 0xf2b33d); P.rect(x - 4, 6, 9, 1, 0xfff0a0); P.rect(x - 2, 10, 5, 1, 0xfff8ec); }
  // turneringshallen: vimplar över borden och en pokalhylla
  if (byggt('hall')) {
    const vy = L.bord[0].y - 10;
    for (let x = 4; x < w - 4; x += 8) { P.px(x, vy, 0x56321e); P.rect(x + 1, vy, 7, 1, 0x56321e); const f = [0xd9643a, 0xf2b33d, 0x3e92c8, 0x62ac5e][(x / 8) % 4 | 0]; P.rect(x + 2, vy + 1, 4, 2, f); P.rect(x + 3, vy + 3, 2, 2, f); }
  }
  // pokalhyllan till vänster om skylten (rapporten s5): en pokal per vunnen fredagsturnering, högst fyra syns
  const pok = Math.min(4, S.duell?.pokaler || 0);
  if (pok) {
    const hx = Math.max(2, sx - 8 - pok * 11), hy = 22;
    P.rect(hx - 2, hy, pok * 11 + 3, 3, 0xa46a3a); P.rect(hx - 2, hy, pok * 11 + 3, 1, 0xc98e52); P.rect(hx - 2, hy + 3, pok * 11 + 3, 1, 0x56321e);
    P.rect(hx, hy + 4, 1, 2, 0x56321e); P.rect(hx + pok * 11 - 2, hy + 4, 1, 2, 0x56321e);
    for (let i = 0; i < pok; i++) {
      const x = hx + i * 11, y = hy - 12;
      P.rect(x, y, 9, 6, 0xc8862a); P.rect(x + 1, y, 7, 5, 0xf6d050); P.rect(x + 1, y, 2, 4, 0xfff0a0);
      P.px(x - 1, y + 1, 0xc8862a); P.px(x - 1, y + 2, 0xc8862a); P.px(x + 9, y + 1, 0xc8862a); P.px(x + 9, y + 2, 0xc8862a);
      P.rect(x + 3, y + 6, 3, 3, 0xc8862a); P.rect(x + 4, y + 6, 1, 3, 0xf6d050); P.rect(x + 1, y + 9, 7, 3, 0x8a5a20); P.rect(x + 2, y + 9, 5, 1, 0xc8862a);
    }
  }
  if (vinter) {   // girlang över skylten med kulor
    for (let x = sx - 6; x < sx + 94; x++) { const y = 26 + Math.round(Math.abs(Math.sin((x - sx) / 16 * Math.PI)) * 3); P.px(x, y, 0x2f6a3c); P.px(x, y + 1, 0x448a4a); if ((x - sx) % 4 === 0) P.px(x, y - 1, 0x62ac5e); }
    for (let i = 0; i < 6; i++) { const x = sx - 2 + i * 18, y = 26 + Math.round(Math.abs(Math.sin((x - sx) / 16 * Math.PI)) * 3) + 2; P.rect(x, y, 2, 2, i % 2 ? 0xf2b33d : 0xd9643a); P.px(x, y, 0xfff8ec); }
    // snö på dörrens överkant
    P.rect(L.dorr.x - 2, L.dorr.y - 3, L.dorr.w + 4, 2, 0xf4f8fc); P.px(L.dorr.x + 3, L.dorr.y - 1, 0xf4f8fc); P.px(L.dorr.x + 15, L.dorr.y - 1, 0xf4f8fc);
  }
  bakgrund = P.canvas();
  // skylten: butikens namn i guld (typsnittet ritar på canvasen)
  const gg = bakgrund.getContext('2d');
  text(gg, 'WICKPORT CARDS', Math.round(w / 2), 12, { align: 'c', color: '#f6d050' });
}

// ---------- möblerna ----------
const mobler = new Map();
function hyllaBild(guld) {
  const k = 'hylla' + guld;
  if (mobler.has(k)) return mobler.get(k);
  const P = A().Pix(40, 64), t = guld ? [0xfff0a0, 0xf6d050, 0xc8862a, 0x8a5a20] : [0xe8b878, 0xc98e52, 0xa46a3a, 0x7c4a2a];
  P.rect(0, 0, 40, 62, t[2]); P.rect(0, 0, 40, 2, t[0]); P.rect(0, 0, 2, 62, t[1]); P.rect(38, 0, 2, 62, t[3]);
  P.rect(3, 4, 34, 54, guld ? 0x7c4a2a : 0x56321e); P.rect(3, 4, 34, 1, guld ? 0x56321e : 0x3e2416);
  for (const y of [20, 38, 56]) { P.rect(2, y, 36, 3, t[1]); P.rect(2, y, 36, 1, t[0]); P.rect(2, y + 2, 36, 1, t[3]); }
  P.rect(0, 59, 40, 3, t[3]);
  P.kontur();
  const c = P.canvas(); mobler.set(k, c); return c;
}
function vitrinBild(n) {
  const k = 'vitrin' + n;
  if (mobler.has(k)) return mobler.get(k);
  const w = L.vitrin.w, P = A().Pix(w, 30);
  P.rect(0, 10, w, 20, 0xa46a3a); P.rect(0, 10, w, 2, 0xe8b878); P.rect(0, 28, w, 2, 0x56321e);
  for (let x = 6; x < w - 4; x += 16) { P.rect(x, 15, 10, 9, 0x7c4a2a); P.rect(x, 15, 10, 1, 0x56321e); P.rect(x + 1, 23, 9, 1, 0xc98e52); }
  // glasskivan
  P.rect(0, 0, w, 11, 0xb8e4f4); P.rect(1, 1, w - 2, 9, 0x8fd0ea); P.rect(1, 1, w - 2, 1, 0xe8f8fc);
  for (let i = 0; i < 3; i++) P.px(4 + i, 3 + i, 0xfff8ec);
  P.kontur();
  const c = P.canvas(); mobler.set(k, c); return c;
}
function diskBild() {
  const k = 'disk' + L.disk.w;
  if (mobler.has(k)) return mobler.get(k);
  const w = L.disk.w, P = A().Pix(w, 34);
  // disken: brädor i trä med speglade fyllningar (ljus uppifrån vänster), mörk sockel
  P.rect(0, 8, w, 26, 0xa46a3a); P.rect(0, 8, 1, 24, 0xc98e52); P.rect(w - 1, 8, 1, 24, 0x7c4a2a); P.rect(0, 32, w, 2, 0x56321e);
  for (let x = 4; x < w - 4; x += 12) { P.rect(x, 13, 8, 15, 0x7c4a2a); P.rect(x + 1, 14, 6, 13, 0x96643c); P.rect(x + 1, 14, 6, 1, 0x74482c); P.rect(x + 1, 26, 6, 1, 0xb98450); P.rect(x + 7, 14, 1, 13, 0xb98450); }
  P.rect(0, 4, w, 5, 0xc98e52); P.rect(0, 4, w, 1, 0xe8b878); P.rect(0, 8, w, 1, 0x7c4a2a);
  // kassaapparaten
  P.rect(6, -0 + 0, 20, 5, 0xd8d0c0);
  P.rect(5, 0, 22, 5, 0x8a8278); P.rect(6, 0, 20, 4, 0xd8d0c0); P.rect(8, 1, 8, 2, 0x62ac5e); P.rect(18, 1, 6, 1, 0xf2b33d);
  P.kontur();
  const c = P.canvas(); mobler.set(k, c); return c;
}
function bordBild(n, las) {
  const k = 'bord' + n + las;
  if (mobler.has(k)) return mobler.get(k);
  const P = A().Pix(72, 28);
  if (las) {
    P.rect(4, 8, 64, 14, 0xc98e52); for (let x = 6; x < 66; x += 6) P.px(x, 14, 0x7c4a2a);
  } else {
    P.rect(2, 4, 68, 16, 0x7c4a2a); P.rect(4, 5, 64, 13, 0x448a4c); P.rect(4, 5, 64, 1, 0x62ac5e); P.rect(4, 17, 64, 1, 0x2e6a3c);
    for (const x of [10, 30, 42, 58]) { P.rect(x - 2, 9, 5, 7, 0xfff8ec); P.rect(x - 1, 10, 3, 5, x < 36 ? 0xd9643a : 0x3e92c8); }
    P.rect(6, 20, 3, 7, 0x56321e); P.rect(63, 20, 3, 7, 0x56321e);
  }
  P.kontur();
  const c = P.canvas(); mobler.set(k, c); return c;
}

// ---------- ritningen ----------
// kunder: lista från butik.js med { x, y, dir, bild, look, bubbla, kat }
// dörren öppnas och klockan svänger när en kund kommer in (rapporten a6). main.js anropar dorrOppnas() med plinget.
let dorrT = -9;
export function dorrOppnas() { dorrT = performance.now() / 1000; }
function ritaDorr(sy) {
  const a = performance.now() / 1000 - dorrT;
  if (a < 0 || a > 1.1) return;
  const d = L.dorr, x = d.x, y = sy + d.y;
  // öppen 0–0,15 s, står öppen till 0,7 s, stängs till 0,9 s; bredden i jämna steg om 2 bildpunkter
  const o = a < 0.15 ? a / 0.15 : a < 0.7 ? 1 : Math.max(0, 1 - (a - 0.7) / 0.2);
  if (o > 0) {
    const bw = Math.max(2, Math.round(d.w * (1 - 0.8 * o) / 2) * 2);
    // dörröppningen: kvällsljus och hamnen utanför
    rect(x, y, d.w, d.h, '#f6d9a0'); rect(x, y, d.w, 20, '#9ad0e8'); rect(x, y + 20, d.w, 6, '#5a8ab0');
    rect(x, y + d.h - 8, d.w, 8, '#c8862a'); rect(x, y, d.w, 1, '#56321e');
    // dörrbladet vrider sig mot gångjärnet till höger
    const bx = x + d.w - bw;
    rect(bx, y, bw, d.h, '#a46a3a'); rect(bx, y, 1, d.h, '#c98e52'); rect(bx + bw - 1, y, 1, d.h, '#7c4a2a');
    if (bw > 6) { rect(bx + 2, y + 5, bw - 4, 18, '#6cc4e4'); rect(bx + 2, y + 5, bw - 4, 1, '#b8ecf4'); }
  }
  // klockan plingar: små ljudstreck på båda sidor som blinkar i takt och tystnar
  if (a < 0.8 && Math.floor(a * 10) % 2 === 0) {
    const kx = x + d.w / 2, ky = y - 4, f = '#fff8ec';
    px(kx - 5, ky - 2, f); px(kx - 6, ky - 3, f); px(kx - 5, ky + 1, f); px(kx - 6, ky + 2, f);
    px(kx + 4, ky - 2, f); px(kx + 5, ky - 3, f); px(kx + 4, ky + 1, f); px(kx + 5, ky + 2, f);
  }
}
export function ritaScen(t, kunder, H = {}) {
  const nyckel = [L.w, L.h, byggt('dekor'), byggt('lampor'), byggt('hall'), Math.min(4, S.duell?.pokaler || 0), temaButik()].join();
  if (nyckel !== bakNyckel) { bakNyckel = nyckel; mobler.clear(); ritaBakgrund(); }
  const sy = L.sy, fy = L.fy;
  bild(bakgrund, 0, sy);
  ritaDorr(sy);
  if (harInred('matta')) { const p = L.inred.matta; bild(GR.inred('matta'), p.x, sy + p.y - 18); }
  // hyllorna med paket
  for (let i = 0; i < 4; i++) {
    const hy = L.hylla[i], har = harHylla(i), x = hy.x, y = sy + hy.y;
    if (!har) {
      if (i < 3 && i === [0, 1, 2].findIndex((j) => !harHylla(j))) {
        rect(x + 4, y + 16, hy.w - 8, 34, 'rgba(42,28,30,0.22)');
        skriv('+', x + hy.w / 2, y + 28, { align: 'c', color: PAL.gul1 });
        zon('bygg_hylla', x, y, hy.w, hy.h, () => H.oppna?.('bygg'));
      }
      continue;
    }
    skugga(x + hy.w / 2, y + hy.h - 2, hy.w / 2 + 2, 3);
    bild(hyllaBild(i === 3), x, y);
    const e = S.hyllor[i];
    if (e >= 0) {
      const n = S.lager[e], visa = Math.min(n, 9);
      for (let k = 0; k < visa; k++) {
        const r = Math.floor(k / 3), c = k % 3;
        bild(miniPaket(e), x + 3 + c * 11, y + 6 + r * 18);
      }
      if (n === 0) { skriv(T(['Empty', 'Tom']), x + hy.w / 2, y + 20, { align: 'c', color: PAL.ora0 }); skriv(T(['Order!', 'Beställ!']), x + hy.w / 2, y + 31, { align: 'c', color: PAL.gul0, shadow: PAL.kontur }); }
      // prislapp
      rect(x + 6, y + hy.h + 2, hy.w - 12, 9, PAL.gr0); rect(x + 6, y + hy.h + 2, hy.w - 12, 1, PAL.vit);
      rect(x + 6, y + hy.h + 10, hy.w - 12, 1, PAL.gr3);
      skriv(String(n), x + hy.w / 2, y + hy.h + 3, { align: 'c', color: n ? PAL.ink : PAL.ora3 });
      if (n === 0 && Math.floor(t * 2) % 2) prick(x + hy.w - 4, y + 4);
      // den heta serien (s7): en röd lapp «HET» som gungar lite ovanför hyllan
      if (e === hetSerie()) {
        const lt = T(['HOT', 'HET']), lw = textW(lt) + 6, lx = Math.round(x + hy.w / 2 - lw / 2), ly = y - 8 + Math.round(Math.sin(t * 3));
        rect(lx - 1, ly - 1, lw + 2, 10, PAL.kontur); rect(lx, ly, lw, 8, '#d9643a'); rect(lx, ly, lw, 1, '#f28a5a');
        skriv(lt, lx + 3, ly, { color: '#fff8ec' });
      }
    } else skriv(T(['Empty', 'Tom']), x + hy.w / 2, y + 26, { align: 'c', color: PAL.gr2 });
    zon('hylla' + i, x, y, hy.w, hy.h + 10, () => H.oppna?.('hylla', { i }));
  }
  // det som står på golvet ritas bakifrån och fram (y)
  const saker = [];
  saker.push({ y: fy + 76, rita: () => ritaVitrin(t, H) });
  saker.push({ y: fy + 78, rita: () => ritaDisk(t, H) });
  if (byggt('bitrade')) saker.push({ y: fy + 8, rita: () => ritaBitrade(t) });
  for (let i = 0; i < 2; i++) saker.push({ y: L.bord[i].y + 26, rita: () => ritaBord(i, t, H) });
  for (const k of ['vaxt', 'soffa', 'lampa', 'akvarium', 'staty']) if (harInred(k)) saker.push({ y: L.inred[k].y, rita: () => ritaInred(k, t) });
  for (const k of kunder) saker.push({ y: k.y, rita: () => ritaKund(k, t, H) });
  saker.sort((a, b) => a.y - b.y);
  for (const s of saker) s.rita();
  // pratbubblorna sist, så att ingen figur framför täcker dem
  for (const k of kunder) if (k.bubbla && k.topp != null) ritaBubbla(k.x, k.topp - 2, k.bubbla, t, k, H);
}
function ritaKund(k, t, H) {
  const c = figur(k.look, k.dir === 3 ? 2 : k.dir, k.bild);
  const x = Math.round(k.x - c.width / 2), y = Math.round(L.sy + k.y - c.height + 1);
  skugga(k.x, L.sy + k.y, 6, 2);
  bild(c, x, y, k.dir === 3);
  k.topp = y;
}
// pratbubbla: 'paket' (vill köpa e), 'glad', 'arg' (tom hylla), 'bud' (samlaren vill köpa ett kort, tryck)
function ritaBubbla(cx, by, b, t, k, H) {
  // samlarens bud (rapporten m6): större bubbla som studsar, med ett mynt i, så att den syns i butiken
  const bud = b.typ === 'bud', w = bud ? 18 : 16, h = bud ? 16 : 13, x = Math.round(cx - w / 2), y = Math.round(by - h - (bud ? Math.round(Math.abs(Math.sin(t * 5)) * 4) : 0));
  rect(x + 1, y, w - 2, h, PAL.kontur); rect(x, y + 1, w, h - 2, PAL.kontur); rect(x + 1, y + 1, w - 2, h - 2, b.typ === 'bud' ? PAL.gul0 : PAL.vit);
  rect(x + 6, y + h, 3, 1, PAL.kontur); px(x + 7, y + h + 1, PAL.kontur); px(x + 7, y + h - 1, b.typ === 'bud' ? PAL.gul0 : PAL.vit);
  if (b.typ === 'paket') bild(miniPaket(b.e, 6, 8), x + 4, y + 1);
  else if (b.typ === 'glad') { rect(x + 5, y + 4, 1, 2, PAL.ink); rect(x + 10, y + 4, 1, 2, PAL.ink); rect(x + 5, y + 8, 6, 1, PAL.ink); px(x + 4, y + 7, PAL.ink); px(x + 11, y + 7, PAL.ink); }
  else if (b.typ === 'arg') { rect(x + 5, y + 4, 2, 1, PAL.ora3); rect(x + 9, y + 4, 2, 1, PAL.ora3); rect(x + 5, y + 9, 6, 1, PAL.ora3); px(x + 4, y + 10, PAL.ora3); px(x + 11, y + 10, PAL.ora3); }
  else if (bud) {
    g.drawImage(GR.ikon('mynt'), x + 3, y + 2);
    if (Math.floor(t * 4) % 3 === 0) { px(x + 13, y + 2, PAL.vit); px(x + 12, y + 3, PAL.vit); px(x + 14, y + 3, PAL.vit); px(x + 13, y + 4, PAL.vit); }
    k.bubblaPos = { x: x + w / 2, y: y + h + 2 };
    zon('bud' + k.id, x - 6, y - 6, w + 12, h + 20, () => H.bud?.(k), { ljud: 'open', nyp: 6 });
  }
  else if (b.typ === 'mynt') { const ik = GR.ikon('mynt'); g.drawImage(ik, x + 2, y + 1); }
}
function ritaVitrin(t, H) {
  const v = L.vitrin, x = v.x, y = L.sy + v.y, n = vitrinPlatser();
  skugga(x + v.w / 2, y + v.h, v.w / 2 + 2, 3);
  bild(vitrinBild(n), x, y);
  // korten under glaset: små kort (6×8) i elementets färg, glänsande blinkar
  const plats = Math.floor((v.w - 8) / 5);
  for (let i = 0; i < 5; i++) {
    const cx = x + 6 + i * plats, cy = y + 2;
    if (i >= n) { if (i === n && n < 5) { px(cx + 3, cy + 3, PAL.bla2); } continue; }
    const vk = S.vitrin[i];
    if (!vk) { rect(cx, cy, 10, 7, 'rgba(255,248,236,0.35)'); continue; }
    bild(miniKort(vk.id), cx - 1, cy - 2);
    if (ager('glanshylla') && i === 0) { rect(cx - 1, cy + 10, 11, 2, PAL.gul2); }
    if (Math.floor(t * 2 + i) % 5 === 0) px(cx + 6, cy + 1, PAL.vit);
  }
  zon('vitrin', x, y - 4, v.w, v.h + 6, () => H.oppna?.('vitrin'));
}
// butiksbiträdet står vid hyllorna (rapporten s1)
function ritaInred(k, t) {
  const p = L.inred[k], b = GR.inred(k), x = p.x, y = L.sy + p.y - b.height;
  skugga(x + b.width / 2, L.sy + p.y - 1, Math.round(b.width / 2) - 1, 2);
  bild(b, x, y);
  if (k === 'akvarium') {
    // två fiskar som simmar fram och tillbaka, och en bubbla
    for (const [f, v, yy, c] of [[0, 0.7, 9, '#f2b33d'], [2, 0.5, 12, '#d9643a']]) {
      const s = Math.sin(t * v + f), fx = x + 8 + Math.round((s * 0.5 + 0.5) * 14), hoger = Math.cos(t * v + f) > 0;
      rect(fx, y + yy, 3, 2, c); rect(hoger ? fx - 1 : fx + 3, y + yy, 1, 2, c);
    }
    const bt = (t * 0.8) % 1; px(x + 20, y + 14 - Math.round(bt * 9), '#b8ecf4');
  }
  if (k === 'lampa') { g.save(); g.globalAlpha = 0.18 + 0.04 * Math.sin(t * 2); rect(x - 6, y + 9, 24, 14, '#fff0a0'); g.restore(); }
}
function ritaBitrade(t) {
  if (!byggt('bitrade')) return;
  const n = [0, 1, 2, 3].filter((i) => harHylla(i)).length, h = L.hylla[Math.max(0, Math.min(3, n))];
  const x = Math.round(h.x + 10), y = L.sy + L.fy + 8, fb = figur(BITRADE, 0, 0);
  skugga(x, y, 6, 2);
  const fx = x - fb.width / 2, fy = y - fb.height + 1;
  bild(fb, fx, fy);   // grön keps och förkläde, så att biträdet skiljer sig från kunderna
}
function ritaDisk(t, H) {
  const d = L.disk, x = d.x, y = L.sy + d.y;
  // ägaren bakom disken
  const a = L.agare, fb = figur(AGARE, 0, 0);
  bild(fb, a.x - fb.width / 2, L.sy + a.y - fb.height + 6 + (Math.floor(t * 1.2) % 2 ? 0 : 1) * 0);
  skugga(x + d.w / 2, y + d.h, d.w / 2 + 2, 3);
  bild(diskBild(), x, y);
  // dagens gratispaket på disken
  if (H.gavaKlar?.()) {
    const p = GR.paket(H.nyaste?.() ?? 0, 0), gx = x + d.w - 26, gy = y - 10 - (Math.floor(t * 2) % 2);
    bild(p, gx, gy);
    const fri = T(['FREE', 'GRATIS']), fw = Math.max(34, textW(fri) + 4); rect(gx + 16 - fw / 2, gy + 17, fw, 9, PAL.ora2); skriv(fri, gx + 16, gy + 18, { align: 'c', color: PAL.vit });
    zon('gratispaket', gx - 4, gy - 4, 40, 34, () => H.oppna?.('gava'), { ljud: 'open' });
  }
  zon('disk', x, y - 6, d.w - 30, d.h + 6, () => H.oppna?.('kassa'));
}
function ritaBord(i, t, H) {
  const b = L.bord[i], las = i === 1 && !byggt('bord2'), x = b.x, y = L.sy + b.y;
  if (las) {
    if (S.xp > 0) { rect(x + 20, y + 4, 32, 18, 'rgba(42,28,30,0.16)'); skriv('+', x + 36, y + 8, { align: 'c', color: PAL.gul1 }); zon('bygg_bord', x, y, b.w, b.h, () => H.oppna?.('bygg')); }
    return;
  }
  skugga(x + 36, y + 26, 34, 3);
  bild(bordBild(i, false), x, y);
  // en stamkund väntar vid bordet (duellen)
  const look = H.bordKund?.(i);
  if (look) { const f = figur(look, 0, 0); bild(f, x + 50, y - 20 + (Math.floor(t * 1.5 + i) % 2)); }
  zon('bord' + i, x, y - 22, b.w, b.h + 22, () => H.oppna?.('duell'));
}
