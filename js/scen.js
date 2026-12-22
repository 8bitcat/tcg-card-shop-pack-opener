// TCG Card Shop – butiken i Wickport som scen: väggen med hyllorna och dörren, vitrinen, kassadisken med ägaren och
// spelborden med grön filt. Bakgrunden (vägg, golv, möbler som inte ändras) ritas en gång per storlek och
// utbyggnadsläge i en egen canvas med window.ARK.Pix; det som rör sig ritas ovanpå varje bildruta.
// LAYOUT ger platserna som butik.js (kunderna) och main.js (tryckytorna) använder.
import { g, PAL, rect, px, skugga, bild, skriv, zon, prick, textW } from './skarm.js';
import { figur, AGARE, BITRADE } from './figurer.js';
import * as GR from './grafik.js';
import * as M from './mobler.js';
import { S, harHylla, byggt, vitrinPlatser, ager, harInred, hetSerie, temaButik } from './lager.js';
import { T } from './sprak.js';
import { text } from './font.js';
import { KORT, ELEMENT, SALLSYNT, GLANSER, maskot } from './kort.js';

const A = () => window.ARK;
const { miniPaket, miniKort } = M;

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
    matta: { x: Math.round(w / 2 - 44), y: mitt + 16 },
    vaxt: { x: 2, y: by - 4 },
    soffa: { x: 4, y: L.fy + 126 },
    lampa: { x: w - 20, y: by + 22 },
    akvarium: { x: w - 42, y: L.fy + 142 },
    staty: { x: 84, y: by + 22 },
  };
  return L;
}

// ---------- bakgrunden ----------
let bakgrund = null, bakNyckel = '';
function ritaBakgrund() {
  const { w, h, fy } = L, P = A().Pix(w, h);
  // Vinterbutiken (rapporten p6, eget köp): blå tapet med snöflingor, snö utanför fönstret och en girlang över skylten
  const vinter = temaButik() === 'vinter', d = L.dorr, sx = Math.round(w / 2 - 46);
  M.rummet(P, w, h, fy, vinter);
  // fönstret mot hamnen, klockan och affischerna på väggen
  const fx = L.hylla[3].x + 8, fw = Math.min(40, d.x - fx - 12), fh = Math.min(38, fy - 58 - 36 - 16);
  if (fw > 18 && fh > 16) { M.fonster(P, fx, 36, fw, fh, vinter); M.ljusflack(P, fx - 8, fy + 14, fw + 6, 26, 0.7, 0.2); }
  M.ljusflack(P, d.x + 2, fy + 4, d.w - 4, 30, 0.5, 0.28);
  if (fy > 124) M.klocka(P, L.hylla[2].x + 24, 48);
  if (byggt('dekor')) {
    M.affisch(P, 12, 33, [0xffd08a, 0xf2934a, 0xd9643a, 0xa8402c, 0x6e2a24], 5);
    M.affisch(P, L.hylla[1].x + 8, 33, [0xb8ecf4, 0x6cc4e4, 0x3e92c8, 0x2a64a0, 0x1e3e6e], 4);
  }
  if (byggt('hall')) M.vimplar(P, 2, w - 2, 6);        // turneringshallen: vimplar i bågar under taket
  if (byggt('lampor')) { M.taklampa(P, 97, Math.min(40, fy - 84)); if (d.y > 74) M.taklampa(P, d.x + 13, d.y - 40); }
  M.skylten(P, sx, 7);
  M.dorren(P, d, vinter);
  // pokalhyllan till vänster om skylten (rapporten s5): en pokal per vunnen fredagsturnering, högst fyra syns
  const pok = Math.min(4, S.duell?.pokaler || 0);
  if (pok) M.pokalhylla(P, Math.max(5, sx - 8 - pok * 12), 24, pok);
  if (vinter) { M.girlang(P, sx - 4, sx + 96, 24); P.rect(d.x - 4, d.y - 6, d.w + 8, 3, 0xf4f8fc); P.rect(d.x - 2, d.y - 3, 5, 1, 0xf4f8fc); P.rect(d.x + 14, d.y - 3, 8, 1, 0xf4f8fc); }
  // golvet: mattan framför disken, turneringsmattan under borden, krukorna
  M.lopare(P, w - 106, fy + 83, 96, 17);
  if (byggt('hall')) M.lopare(P, 6, L.bord[0].y - 2, L.bord[1].x + 72, 38, [0xb884d8, 0x7a4ca8, 0x5e3a84, 0x3a2058]);
  if (byggt('dekor')) for (const x of [w - 108, 1]) { P.skugga(x + 7, fy + 40, 8, 2, 0.3); const K = A().Pix(16, 26); M.krukvaxt(K, 1, 1); K.kontur(); for (let j = 0; j < 26; j++) for (let i = 0; i < 16; i++) if (K.get(i, j) >= 0) P.px(x - 1 + i, fy + 15 + j, K.get(i, j)); }
  bakgrund = P.canvas();
  // affischernas varelser (klippta till ramen)
  if (byggt('dekor')) for (const [x, id] of [[12, maskot(0)], [L.hylla[1].x + 8, maskot(3)]]) { const bg = bakgrund.getContext('2d'), v = GR.varelse(id); bg.save(); bg.beginPath(); bg.rect(x + 3, 36, 18, 20); bg.clip(); bg.drawImage(v, Math.round(x + 12 - v.width / 2), 55 - v.height); bg.restore(); }
  // skylten: butikens namn i guld (typsnittet ritar på canvasen)
  text(bakgrund.getContext('2d'), 'WICKPORT CARDS', sx + 46, 12, { align: 'c', color: '#fadc68', shadow: '#1f3a28' });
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
    // dörröppningen: hamnen utanför, och dörrbladet som vrider sig mot gångjärnet till höger
    bild(M.utsikt(d.w, d.h - 1, temaButik() === 'vinter'), x, y);
    rect(x, y + d.h - 10, d.w, 9, '#c8a878'); rect(x, y + d.h - 10, d.w, 1, '#e8d0a0'); for (let i = 0; i < d.w; i += 6) rect(x + i, y + d.h - 9, 1, 8, '#a07c50');
    bild(M.dorrbladBild(bw, d.h), x + d.w - bw, y);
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
  if (nyckel !== bakNyckel) { bakNyckel = nyckel; ritaBakgrund(); }
  const sy = L.sy, fy = L.fy;
  bild(bakgrund, 0, sy);
  ritaDorr(sy);
  if (harInred('matta')) { const p = L.inred.matta; const m = GR.inred('matta'); bild(m, p.x, sy + p.y - m.height); }
  // hyllorna med paket
  for (let i = 0; i < 4; i++) {
    const hy = L.hylla[i], har = harHylla(i), x = hy.x, y = sy + hy.y;
    if (!har) {
      if (i < 3 && i === [0, 1, 2].findIndex((j) => !harHylla(j))) {
        bild(M.tomPlats(hy.w - 6, 54), x + 3, y + 8);
        zon('bygg_hylla', x, y, hy.w, hy.h, () => H.oppna?.('bygg'));
      }
      continue;
    }
    skugga(x + hy.w / 2, y + hy.h - 2, hy.w / 2 + 2, 3);
    bild(M.hylla(i === 3), x - 2, y - 4);
    const e = S.hyllor[i];
    if (e >= 0) {
      const n = S.lager[e], visa = Math.min(n, 9);
      for (let k = 0; k < visa; k++) {
        const r = Math.floor(k / 3), c = k % 3;
        bild(miniPaket(e), x + 3 + c * 11, y + 3 + r * 18);
      }
      if (n === 0) { skriv(T(['Empty', 'Tom']), x + hy.w / 2, y + 20, { align: 'c', color: PAL.ora0 }); skriv(T(['Order!', 'Beställ!']), x + hy.w / 2, y + 31, { align: 'c', color: PAL.gul0, shadow: PAL.kontur }); }
      // prislapp
      bild(M.prislapp(hy.w - 12), x + 5, y + hy.h + 1);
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
  bild(M.vitrin(v.w), x, y - 6);
  // korten under glaset: små kort (6×8) i elementets färg, glänsande blinkar
  const plats = Math.floor((v.w - 8) / 5);
  for (let i = 0; i < 5; i++) {
    const cx = x + 5 + i * plats, cy = y - 4;
    if (i >= n) { if (i === n && n < 5) { rect(cx + 2, cy + 5, 6, 5, PAL.plo4); rect(cx + 3, cy + 6, 4, 3, PAL.gul3); rect(cx + 3, cy + 3, 4, 1, PAL.sten1); px(cx + 2, cy + 4, PAL.sten1); px(cx + 7, cy + 4, PAL.sten1); } continue; }
    const vk = S.vitrin[i], guld = ager('glanshylla') && i === 0;
    rect(cx, cy + 12, 12, 2, guld ? PAL.gul1 : '#c08ac8'); rect(cx, cy + 14, 12, 1, guld ? PAL.gul4 : '#4e2858');   // kortstället
    if (!vk) { g.globalAlpha = 0.35; rect(cx + 1, cy + 1, 10, 11, PAL.plo4); g.globalAlpha = 1; rect(cx + 1, cy + 1, 10, 1, '#c08ac8'); rect(cx + 1, cy + 1, 1, 11, '#c08ac8'); rect(cx + 10, cy + 1, 1, 11, '#c08ac8'); continue; }
    bild(miniKort(vk.id), cx, cy - 2);
    if (Math.floor(t * 2 + i) % 5 === 0) { px(cx + 8, cy, PAL.vit); px(cx + 7, cy, PAL.gul0); px(cx + 9, cy, PAL.gul0); px(cx + 8, cy - 1, PAL.gul0); px(cx + 8, cy + 1, PAL.gul0); }
  }
  bild(M.glaset(v.w), x, y - 6);
  zon('vitrin', x, y - 4, v.w, v.h + 6, () => H.oppna?.('vitrin'));
}
// butiksbiträdet står vid hyllorna (rapporten s1)
function ritaInred(k, t) {
  const p = L.inred[k], b = GR.inred(k), x = p.x, y = L.sy + p.y - b.height;
  skugga(x + b.width / 2, L.sy + p.y - 1, Math.round(b.width / 2) - 1, 2);
  bild(b, x, y);
  if (k === 'akvarium') {
    // två fiskar som simmar fram och tillbaka, och en bubbla
    for (const [f, v, yy, c] of [[0, 0.7, 7, '#f6c040'], [2, 0.5, 12, '#f07a40']]) {
      const s = Math.sin(t * v + f), fx = x + 9 + Math.round((s * 0.5 + 0.5) * 16), hoger = Math.cos(t * v + f) > 0;
      rect(fx, y + yy, 3, 2, c); rect(hoger ? fx - 1 : fx + 3, y + yy, 1, 2, c);
    }
    const bt = (t * 0.8) % 1; px(x + 28, y + 15 - Math.round(bt * 10), '#e8fcff');
  }
  if (k === 'lampa') { g.save(); g.globalAlpha = 0.18 + 0.04 * Math.sin(t * 2); rect(x - 1, y + 13, 20, 4, '#fff0a0'); rect(x - 3, y + 17, 24, 5, '#fff0a0'); rect(x - 5, y + 22, 28, 4, '#fff0a0'); g.restore(); }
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
  bild(M.disk(d.w), x, y - 10);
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
    if (S.xp > 0) { bild(M.tomPlats(66, 24), x + 3, y + 2); zon('bygg_bord', x, y, b.w, b.h, () => H.oppna?.('bygg')); }
    return;
  }
  // en stamkund väntar på andra sidan bordet (duellen): stolen och figuren ritas först, så att bordet står framför
  const look = H.bordKund?.(i);
  bild(M.stol(), x + 50, y - 13);
  if (look) { const f = figur(look, 0, 0); bild(f, x + 46, y - 26 + (Math.floor(t * 1.5 + i) % 2)); }
  skugga(x + 36, y + 28, 36, 3);
  bild(M.bord(i), x - 1, y - 1);
  zon('bord' + i, x, y - 22, b.w, b.h + 22, () => H.oppna?.('duell'));
}
