// TCG Card Shop – livet i butiken: kunder som kommer in, väljer paket på hyllan och betalar i kassan, samlare som
// tittar i vitrinen och lägger bud, och försäljningen medan spelaren är borta. Ritas av scen.js.
import { S, spara, salj, kopChans, harHylla, vitrinKort, kundFaktor, oppnaSerier, geXp, inkomstFaktor, fyllHyllor, bitradeBestall, totaltLager, kortVarde, byggt, serviceFaktor, budFaktor } from './lager.js';
import { KUND_TAKT, SAMLARE_TAKT, BORTA_MAX_H, XP } from './data.js';
import { KORT } from './kort.js';
import { L } from './scen.js';
import { utseende } from './figurer.js';

export const B = { kunder: [], flyt: [], nasta: 2, nastaSamlare: 18, id: 1, paus: false };
let H = {};
export const butikHandelser = (h) => { H = h; };
const st8 = (h) => { try { window.stats8?.h(h); } catch { /* ingen statistik */ } };
const FART = 26;    // bildpunkter per sekund

function nyKund(typ = 'kund', extra = {}) {
  const id = B.id++;
  const k = { id, typ, look: utseende(id * 7 + (typ === 'samlare' ? 3 : 0), typ), x: L.dorr.x + L.dorr.w / 2, y: L.fy + 2, dir: 0, bild: 0, steg: [], t: 0, bubbla: null, ...extra };
  B.kunder.push(k);
  return k;
}
// köa ett gå-mål (x, y), sedan en handling
function ga(k, x, y) { k.steg.push({ typ: 'ga', x: Math.round(x), y: Math.round(y) }); return k; }
function gor(k, typ, tid = 0, data = {}) { k.steg.push({ typ, tid, ...data }); return k; }

function planKund(k) {
  const oppna = oppnaSerier();
  const hyllor = [0, 1, 2, 3].filter((i) => harHylla(i) && S.hyllor[i] >= 0);
  // kunden vill helst ha något som står på en hylla, ibland en serie som inte finns där
  let i = hyllor.length && Math.random() < 0.85 ? hyllor[Math.floor(Math.random() * hyllor.length)] : -1;
  const e = i >= 0 ? S.hyllor[i] : oppna[Math.floor(Math.random() * oppna.length)];
  if (i < 0) i = 0;
  const hy = L.hylla[i];
  k.e = e; k.hylla = i;
  ga(k, k.x, L.gang); ga(k, hy.x + hy.w / 2 + (Math.random() * 10 - 5), L.gang);
  gor(k, 'titta', 1.3);
  gor(k, 'valj');
}
function planUt(k) { ga(k, k.x, L.gang + 2); ga(k, L.dorr.x + L.dorr.w / 2, L.gang); ga(k, L.dorr.x + L.dorr.w / 2, L.fy + 2); gor(k, 'ut'); }
function planSamlare(k) {
  const v = L.vitrin;
  ga(k, k.x, L.gang); ga(k, v.x + v.w / 2 + (Math.random() * 20 - 10), L.fy + 86);
  gor(k, 'titta', 1.6);
  gor(k, 'bud');
}

export function flyttext(x, y, s, farg) { B.flyt.push({ x, y, s, farg, t: 0 }); }

export function uppdateraButik(dt) {
  if (B.paus) return;
  // nya kunder
  B.nasta -= dt;
  const kunder = B.kunder.filter((k) => k.typ === 'kund').length;
  if (B.nasta <= 0) {
    B.nasta = KUND_TAKT / kundFaktor() * (0.6 + Math.random() * 0.8);
    if (kunder < (byggt('kassa2') ? 8 : 6)) { const k = nyKund('kund'); planKund(k); H.dorr?.(); }
  }
  B.nastaSamlare -= dt;
  if (B.nastaSamlare <= 0) {
    B.nastaSamlare = SAMLARE_TAKT * (byggt('klubb') ? 0.75 : 1) * (0.6 + Math.random() * 0.8);
    if (vitrinKort().length && !B.kunder.some((k) => k.typ === 'samlare')) { const k = nyKund('samlare'); planSamlare(k); H.dorr?.(); }
  }
  for (const k of B.kunder) steg(k, dt);
  B.kunder = B.kunder.filter((k) => !k.borta);
  for (const f of B.flyt) f.t += dt;
  B.flyt = B.flyt.filter((f) => f.t < 1.4);
  // butiken «är öppen»: tiden sparas så att försäljningen medan man är borta räknas från nu
  S.borta = Date.now();
}

function steg(k, dt) {
  k.t += dt;
  const s = k.steg[0];
  if (!s) return;
  if (s.typ === 'ga') {
    const dx = s.x - k.x, dy = s.y - k.y, d = Math.hypot(dx, dy);
    if (d < 1) { k.x = s.x; k.y = s.y; k.steg.shift(); k.bild = 0; return; }
    const v = Math.min(d, FART * dt);
    k.x += dx / d * v; k.y += dy / d * v;
    k.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 3) : (dy > 0 ? 0 : 1);
    k.bild = 1 + (Math.floor(k.t * 11) % 8);   // Drömgårdens gångcykel: 8 rutor, 11 bilder/s
    return;
  }
  k.bild = 0;
  if (s.tid > 0) {
    if (s.start == null) { s.start = k.t; borja(k, s); }
    if (k.t - s.start < s.tid) return;
  } else borja(k, s);
  k.steg.shift();
}
function borja(k, s) {
  switch (s.typ) {
    case 'titta': k.dir = 1; k.bubbla = k.typ === 'kund' ? { typ: 'paket', e: k.e } : null; break;
    case 'valj': {
      k.bubbla = null;
      if (!(S.lager[S.hyllor[k.hylla]] > 0)) { fyllHyllor(); if (S.lager[k.e] <= 0) k.e = S.hyllor[k.hylla]; }
      const e = S.hyllor[k.hylla];
      if (e !== k.e || e < 0 || S.lager[e] <= 0) {
        k.bubbla = { typ: 'arg' }; S.kunderGick++; st8('kund_gick');   // rapporten p3
        { const be = totaltLager() === 0 ? bitradeBestall() : -1; if (be >= 0) H.bitrade?.(be); else H.tomHylla?.(k.e); }
        setTimeout(() => { k.bubbla = null; }, 1200);
        planUt(k);
        break;
      }
      if (Math.random() > kopChans(e)) { planUt(k); break; }   // för dyrt i dag
      k.antal = 1 + (Math.random() < (byggt('klippkort') ? 0.55 : 0.35) ? 1 : 0) + (Math.random() < (byggt('klippkort') ? 0.25 : 0.12) ? 1 : 0);
      const ko = B.kunder.filter((x) => x.iKo).length;
      k.iKo = true;
      ga(k, k.x, L.gang + 4); ga(k, L.ko.x - ko * 12, L.ko.y);
      gor(k, 'betala', 0.8);
      break;
    }
    case 'betala': {
      k.dir = 2;
      const r = salj(k.hylla, k.antal, serviceFaktor());
      k.iKo = false;
      if (r) {
        if (S.lager[r.e] === 0) st8('hylla_tom');   // rapporten p3: kunden tog det sista paketet i serien
        k.bubbla = { typ: 'glad' }; setTimeout(() => { k.bubbla = null; }, 900);
        flyttext(L.disk.x + 20, L.disk.y - 4, '+' + r.summa, '#f6d050');
        const upp = geXp(XP.paket * r.antal);
        H.salt?.(r, upp);
      }
      planUt(k);
      break;
    }
    case 'bud': {
      const vk = vitrinKort();
      if (!vk.length) { planUt(k); break; }
      // samlaren väljer gärna det dyraste kortet
      vk.sort((a, b) => kortVarde(b.id) - kortVarde(a.id));
      const v = vk[Math.random() < 0.65 ? 0 : Math.floor(Math.random() * vk.length)];
      const r = Math.random(), f = r < (byggt('auktion') ? 0.2 : 0.1) ? 2.2 : 0.9 + Math.random() * 0.8;
      k.bud = { plats: v.plats, id: v.id, summa: Math.max(5, Math.round(kortVarde(v.id) * f * budFaktor())) };
      k.dir = 0; k.bubbla = { typ: 'bud' };
      gor(k, 'vanta', 25);
      planUt(k);
      H.bud?.(k, true);
      break;
    }
    case 'krok': k.dir = 0; k.bubbla = { typ: 'bud' }; H.bud?.(k, true); break;
    case 'vanta': break;
    case 'ut': k.borta = true; break;
  }
}
// samlaren fick svar (såld eller nej): gå ut
export function budKlart(k) { k.bubbla = null; k.steg = []; planUt(k); }
// guidens samlare: kommer in direkt och bjuder på ett kort spelaren har (kroken)
export function krokSamlare(id, summa, direkt = false) {
  const k = nyKund('samlare');
  k.bud = { plats: -1, id, summa };
  // direkt (guidens första paket, rapporten m1): samlaren står redan vid disken och bjuder på en gång
  if (direkt) { k.x = L.disk.x - 10; k.y = L.fy + 90; gor(k, 'krok', 300); return k; }
  ga(k, k.x, L.gang); ga(k, L.disk.x - 10, L.fy + 90);
  gor(k, 'krok', 600);
  return k;
}

// ---------- medan spelaren var borta ----------
export function bortaForsaljning() {
  const sek = Math.min(BORTA_MAX_H * 3600, Math.max(0, (Date.now() - (S.borta || Date.now())) / 1000));
  fyllHyllor();
  if (sek < 120) return null;
  const hyllor = [0, 1, 2, 3].filter((i) => harHylla(i) && S.hyllor[i] >= 0);
  if (!hyllor.length) return { sek, antal: 0, summa: 0 };
  const alla = Math.floor(sek / (KUND_TAKT / kundFaktor()) * 0.5);
  let kunder = alla, antal = 0, summa = 0, j = 0, slut = -1, lador = 0;
  while (kunder-- > 0) {
    const i = hyllor[j++ % hyllor.length], e = S.hyllor[i];
    if (S.lager[e] <= 0) {
      fyllHyllor();
      if (hyllor.every((h) => S.lager[S.hyllor[h]] <= 0)) {
        // biträdet beställer högst tre lådor medan spelaren är borta (rapporten s1)
        if (lador < 3 && bitradeBestall() >= 0) { lador++; fyllHyllor(); continue; }
        slut = alla - kunder - 1; break;
      }
      continue;
    }
    if (Math.random() > kopChans(e)) continue;
    const r = salj(i, 1 + (Math.random() < 0.3 ? 1 : 0));
    if (r) { antal += r.antal; summa += r.summa; }
  }
  if (antal) geXp(XP.paket * antal * 0.5);
  S.borta = Date.now(); spara(true);
  // när hyllorna tog slut (sekunder in i bortatiden) och hur många kunder som gick tomhänta efter det (rapporten u2)
  const slutSek = slut >= 0 ? Math.round(sek * slut / Math.max(1, alla)) : -1;
  const gick = slut >= 0 ? Math.round((alla - slut) * 0.6) : 0;
  return { sek, antal, summa, inkomst: inkomstFaktor(), slutSek, gick, lador };
}
