// TCG Card Shop – kunderna, samlarna, stamkunderna, butiksbiträdet och ägaren i Drömgården-stilen (Carl 2026-12-19).
// Figurerna ritas av Drömgårdens figurmodul (folk.js = grafikstilar/dromgarden figur.js, ca 25 bildpunkter höga, stort
// huvud, ögon med glimt, rosa kind, ljus uppifrån vänster och sel-out-kontur) med 1 bildpunkt per pixel i spelets canvas.
// Riktning här: 0 framifrån, 1 bakifrån, 2 från sidan (höger; vänster = spegling). Bild: 0 står, 1–8 gångcykelns rutor.
import './folk.js';

// Varje figur läggs i en ruta med fast storlek och fötterna på samma rad, så att den inte hoppar när gången byter ruta.
const CW = 26, CH = 31, FOT = 29;

// urvalen: vardagskläder för en kortbutik (inga halmhattar, rustningar eller rymddräkter)
const HATT = [3, 3, 3, 3, 1, 2, 5, 22, 23, 21];          // Ingen ×4, Keps, Bandana, Ullmössa, Keps bakochfram, Pannband, Basker
const HATTF = [0, 1, 3, 4, 5, 6, 8];
const HAR = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 18, 20];
const HARF = [0, 1, 2, 2, 3, 3, 4, 5];
const TOPP = [1, 2, 4, 5, 14, 15, 17, 18, 19];            // Flanell, T-shirt, Stickad, Huvtröja, Randig, Jeansjacka, Kofta, Piké, College
const TOPPF = [0, 1, 2, 3, 4, 5, 6, 7, 9, 12, 13, 14, 15, 16];
const NER = [1, 1, 2, 3, 10, 11, 12, 14];                 // Jeans ×2, Kjol, Shorts, Mjukis, Manchester, Cargo, Veckad kjol
const NERF = [0, 1, 2, 5, 9, 10, 12];
const PRYL = [4, 4, 4, 16, 19, 3, 0];                     // kunder: Ryggsäck ×3, Axelväska, Hörlurar, Ingen, Halsduk

// ett utseende ur ett frö. typ: 'kund' (ryggsäck), 'samlare' (glasögon, väst/kofta), 'agare', 'bitrade'
export function utseende(fro, typ = 'kund') {
  let s = (fro * 2654435761) >>> 0;
  const r = (n) => { s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) >>> 0; return s % n; };
  const v = (a) => a[r(a.length)];
  const body = r(2);
  const L = { body, skin: r(5), hair: v(HAR), hcol: v(HARF), hat: v(HATT), hatc: v(HATTF), top: v(TOPP), tcol: v(TOPPF), bot: v(NER), bcol: v(NERF), acc: v(PRYL), typ };
  if (!body && (L.bot === 2 || L.bot === 14)) L.bot = 1;    // kjolarna mest på tjejerna, som i Drömgården
  if (typ === 'samlare') { L.acc = 2; L.top = [17, 7, 4][r(3)]; L.hat = [3, 21, 3][r(3)]; L.tcol = [15, 14, 12, 16][r(4)]; }
  return L;
}
export const AGARE = { body: 0, skin: 1, hair: 0, hcol: 2, hat: 3, hatc: 0, top: 0, tcol: 15, bot: 1, bcol: 1, acc: 1, typ: 'agare' };
export const BITRADE = { body: 1, skin: 3, hair: 4, hcol: 3, hat: 1, hatc: 1, top: 2, tcol: 2, bot: 1, bcol: 0, acc: 1, typ: 'bitrade' };

const cache = new Map();
export function figur(L, dir = 0, bildNr = 0) {
  const nyckel = [L.body, L.skin, L.hair, L.hcol, L.hat, L.hatc, L.top, L.tcol, L.bot, L.bcol, L.acc, dir, bildNr].join();
  let c = cache.get(nyckel);
  if (c) return c;
  if (cache.size > 400) cache.clear();
  // Drömgårdens riktningar: 0 ner, 1 upp, 2 vänster, 3 höger
  const fd = dir === 2 ? 3 : dir === 1 ? 1 : 0;
  const f = bildNr > 0 ? window.FIGUR.ruta(L, 'walk', fd, (bildNr - 1) % 8) : window.FIGUR.ruta(L, 'idle', fd, 0);
  c = document.createElement('canvas'); c.width = CW; c.height = CH;
  c.getContext('2d').drawImage(f.c, Math.round(CW / 2) - f.ox, FOT + 1 - f.oy);
  cache.set(nyckel, c);
  return c;
}
// fötternas rad i figurens ruta (för den som vill ställa figuren på en linje)
export const FIG = { B: CW, H: CH, FOT };
