// TCG Card Shop – duellen (bara reglerna, ingen ritning; duellvy.js ritar). Carl 19 dec: «ge korten förmågor så man
// kan spela en match på riktigt där energi styr vilka kort du får lägga ut, och att man sen slåss turbaserat med
// korten och att de har HP».
//   · Två hjältar med liv (15; tuffare motståndare har upp till 21, lärduellens 10). Den som får ner
//     motståndarens hjälte till 0 vinner.
//   · Turvis. Varje tur får du en energi till (högst 5) och drar ett kort. Ett kort kostar sin siffra i energi.
//   · Lagda kort (högst 4 per sida) kan anfalla från nästa tur, en gång per tur: ett motståndarkort eller hjälten.
//     Två kort som slåss skadar varandra samtidigt. Kort med 0 liv försvinner.
//   · Elementcirkeln: ett kort gör +1 skada på ett kort med det element det slår.
//   · Varje kropp har en förmåga (kort.js FORMER): Snabb, Vakt, Vis vän, Sköld, Skojare, Pansar, Flock, Språng,
//     Gift och Smygare.
//   · Tar leken slut får hjälten trötthetsskada (1, 2, 3 …) i stället för ett kort, så duellen alltid tar slut.
import { KORT, slar, serieKort, statsAv } from './kort.js';

export const LIV = 15, LIV_LAR = 10, MAX_ENERGI = 5, MAX_BORD = 4, HAND_START = 3, MAX_HAND = 7, MAX_TUR = 40;

function blanda(a, slump) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(slump() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export function slumpFran(fro) { let s = fro >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// motståndarens lek: 8 kort ur elementet e (och lite av nästa), starkare ju högre styrka (0–1)
export function motLek(e, styrka, slump = Math.random) {
  const egna = serieKort(e), andra = serieKort((e + 3) % 5);
  const ut = [];
  const steg = () => { const p3 = 0.05 + styrka * 0.45, p2 = 0.3 + styrka * 0.25; const r = slump(); return r < p3 ? 3 : r < p3 + p2 ? 2 : 1; };
  for (let i = 0; i < 8; i++) {
    const pool = (i < 6 ? egna : andra).filter((c) => c.steg === steg() && !ut.includes(c.id));
    const c = pool.length ? pool[Math.floor(slump() * pool.length)] : (i < 6 ? egna : andra).find((x) => !ut.includes(x.id));
    if (c) ut.push(c.id);
  }
  // minst tre kort som kostar 1, annars händer inget de första turerna
  const ettor = ut.filter((id) => KORT[id].kost === 1).length;
  for (let k = ettor; k < 3; k++) { const i = ut.findIndex((id) => KORT[id].kost > 1); const ny = (i < 6 ? egna : andra).find((c) => c.kost === 1 && !ut.includes(c.id)); if (i >= 0 && ny) ut[i] = ny.id; }
  return ut;
}

// ---------- läget ----------
// ny duell. o = { lek, motLek, fro, styrka, snall }
export function nyDuell(o) {
  const slump = slumpFran(o.fro ?? (Math.random() * 1e9));
  const sida = (lek, liv, hand) => { const l = blanda(lek, slump); return { lek: l.slice(hand), hand: l.slice(0, hand), bord: [], liv, max: liv, energi: 0, maxEnergi: 0, trott: 0 }; };
  const D = { tur: 0, vem: 'jag', laget: 'spel', uid: 1, styrka: o.styrka ?? 0.5, slump, snall: !!o.snall,
    jag: sida(o.lek, LIV, HAND_START), mot: sida(o.motLek, o.snall ? LIV_LAR : LIV + Math.round((o.styrka ?? 0.5) * 6), HAND_START + 1), logg: [] };
  borja(D, 'jag', false);
  return D;
}
export const andra = (s) => (s === 'jag' ? 'mot' : 'jag');
const nyttKort = (D, id) => { const st = statsAv(id), f = KORT[id].form; return { uid: D.uid++, id, atk: st.atk, liv: st.liv, max: st.liv, redo: false, skold: f === 'mal', smyg: f === 'katt' }; };

// anfallet just nu (Flock räknas varje gång)
export function anfall(D, s, k) {
  let a = k.atk;
  if (KORT[k.id].form === 'hjort') a += D[s].bord.filter((x) => x !== k).length;
  return Math.max(0, a);
}
const harVakt = (D, s) => D[s].bord.some((k) => KORT[k.id].form === 'bjorn' && !k.smyg);

// en tur börjar: energin växer, ett kort dras, korten på bordet blir redo
function borja(D, s, dra = true) {
  D.vem = s; D.tur++;
  const p = D[s];
  p.maxEnergi = Math.min(MAX_ENERGI, p.maxEnergi + 1); p.energi = p.maxEnergi;
  const ev = [];
  if (dra) {
    if (p.lek.length) { const id = p.lek.shift(); if (p.hand.length < MAX_HAND) p.hand.push(id); ev.push({ typ: 'drar', s, id }); }
    else { p.trott++; p.liv -= p.trott; ev.push({ typ: 'trott', s, n: p.trott }); kollaSlut(D); }
  }
  for (const k of p.bord) k.redo = true;
  kollaSlut(D);
  return ev;
}

// ---------- skada ----------
// skadar ett kort; svarar med hur mycket som gick in
function skadaKort(D, s, k, n, kalla) {
  if (n <= 0) return 0;
  if (k.skold) { k.skold = false; return 0; }
  if (KORT[k.id].form === 'krabba') n = Math.max(0, n - 1);
  if (n <= 0) return 0;
  k.liv -= n;
  if (kalla && KORT[kalla.id].form === 'orm') k.liv = Math.min(k.liv, 0);
  return n;
}
function stad(D, ev) {
  for (const s of ['jag', 'mot']) {
    const doda = D[s].bord.filter((k) => k.liv <= 0);
    for (const k of doda) ev.push({ typ: 'dor', s, uid: k.uid, id: k.id });
    D[s].bord = D[s].bord.filter((k) => k.liv > 0);
  }
  kollaSlut(D);
}
function kollaSlut(D) {
  if (D.laget !== 'spel') return;
  const j = D.jag.liv <= 0, m = D.mot.liv <= 0;
  if (!j && !m && D.tur <= MAX_TUR) return;
  D.laget = 'slut';
  const vann = j || m ? (m && !j) : D.jag.liv > D.mot.liv;
  const oavgjort = (j && m) || (!j && !m && D.jag.liv === D.mot.liv);
  D.resultat = { vann: vann && !oavgjort, oavgjort, jagLiv: Math.max(0, D.jag.liv), motLiv: Math.max(0, D.mot.liv), turer: Math.ceil(D.tur / 2) };
}

// ---------- att lägga ut ----------
export function kanSpela(D, s, id) {
  const p = D[s];
  return D.laget === 'spel' && D.vem === s && p.hand.includes(id) && KORT[id].kost <= p.energi && p.bord.length < MAX_BORD;
}
// lägger ut kortet och gör förmågan som sker när det läggs. Svarar med händelserna (för ritningen).
export function spela(D, s, id) {
  if (!kanSpela(D, s, id)) return null;
  const p = D[s], o = D[andra(s)], f = KORT[id].form;
  p.hand.splice(p.hand.indexOf(id), 1); p.energi -= KORT[id].kost;
  const k = nyttKort(D, id);
  if (f === 'odla') k.redo = true;                          // Snabb
  p.bord.push(k);
  const ev = [{ typ: 'spela', s, uid: k.uid, id }];
  if (f === 'uggla') for (const x of p.bord) if (x !== k) { x.atk += 1; ev.push({ typ: 'buff', s, uid: x.uid }); }   // Vis vän
  if (f === 'rav') {                                        // Skojare: 2 skada på det starkaste motståndarkortet
    const mal = o.bord.filter((x) => !x.smyg).sort((a, b) => anfall(D, andra(s), b) - anfall(D, andra(s), a) || b.liv - a.liv)[0];
    if (mal) { const n = skadaKort(D, andra(s), mal, 2, k); ev.push({ typ: 'skada', s: andra(s), uid: mal.uid, n, fran: k.uid }); }
    else { o.liv -= 2; ev.push({ typ: 'hjalteskada', s: andra(s), n: 2, fran: k.uid }); }
  }
  stad(D, ev);
  D.logg.push(ev);
  return ev;
}

// ---------- att anfalla ----------
export function kanAnfalla(D, s, uid) {
  const k = D[s].bord.find((x) => x.uid === uid);
  return !!k && D.laget === 'spel' && D.vem === s && k.redo && anfall(D, s, k) > 0;
}
// vad kortet får anfalla: uid:n på motståndarens kort och 'hjalte'
export function malFor(D, s, uid) {
  if (!kanAnfalla(D, s, uid)) return [];
  const k = D[s].bord.find((x) => x.uid === uid), o = andra(s);
  const synliga = D[o].bord.filter((x) => !x.smyg);
  if (harVakt(D, o)) {
    const vakter = synliga.filter((x) => KORT[x.id].form === 'bjorn').map((x) => x.uid);
    return KORT[k.id].form === 'groda' ? [...vakter, 'hjalte'] : vakter;   // Språng hoppar över vakten till hjälten
  }
  return [...synliga.map((x) => x.uid), 'hjalte'];
}
export function skadaMot(D, s, k, mal) {
  const n = anfall(D, s, k);
  return n + (mal && slar(KORT[k.id].e, KORT[mal.id].e) ? 1 : 0);
}
export function anfallMed(D, s, uid, malId) {
  if (!malFor(D, s, uid).includes(malId)) return null;
  const o = andra(s), k = D[s].bord.find((x) => x.uid === uid);
  k.redo = false; k.smyg = false;                           // Smygare syns när den har anfallit
  const ev = [{ typ: 'anfall', s, uid, mal: malId }];
  if (malId === 'hjalte') {
    const n = anfall(D, s, k); D[o].liv -= n;
    ev.push({ typ: 'hjalteskada', s: o, n, fran: uid });
  } else {
    const m = D[o].bord.find((x) => x.uid === malId);
    const ut = skadaMot(D, s, k, m), in_ = skadaMot(D, o, m, k);
    const n1 = skadaKort(D, o, m, ut, k), n2 = skadaKort(D, s, k, in_, m);
    ev.push({ typ: 'skada', s: o, uid: m.uid, n: n1, fran: uid, fordel: slar(KORT[k.id].e, KORT[m.id].e) });
    ev.push({ typ: 'skada', s, uid: k.uid, n: n2, fran: m.uid, fordel: slar(KORT[m.id].e, KORT[k.id].e) });
  }
  stad(D, ev);
  D.logg.push(ev);
  return ev;
}

// spelaren trycker «Avsluta tur»: motståndarens tur börjar (motSteg spelar den ett drag i taget)
export function slutaTur(D) {
  if (D.laget !== 'spel' || D.vem !== 'jag') return null;
  return borja(D, 'mot');
}

// ---------- motståndaren ----------
// ett drag i taget, så att ritningen hinner visa vad som händer. Svarar med händelserna, eller med
// [{typ:'tur'}] när motståndaren är klar (då har spelarens tur börjat).
export function motSteg(D) {
  if (D.laget !== 'spel' || D.vem !== 'mot') return null;
  const p = D.mot, snall = D.snall;
  // 1. lägga ut: dyraste kortet som går (den snälla lägger bara ett billigt kort per tur)
  const spelbara = p.hand.filter((id) => kanSpela(D, 'mot', id));
  const lagda = D.logg.filter((e) => e[0]?.typ === 'spela' && e[0].s === 'mot' && e[0].tur === D.tur).length;
  if (spelbara.length && !(snall && lagda >= 1)) {
    const id = snall ? spelbara.sort((a, b) => KORT[a].kost - KORT[b].kost || statsAv(a).atk - statsAv(b).atk)[0]
      : spelbara.sort((a, b) => KORT[b].kost - KORT[a].kost || (statsAv(b).atk + statsAv(b).liv) - (statsAv(a).atk + statsAv(a).liv) || (D.slump() - 0.5))[0];
    const ev = spela(D, 'mot', id); ev[0].tur = D.tur;
    return ev;
  }
  // 2. anfalla: varje redo kort, det starkaste först
  const redo = p.bord.filter((k) => kanAnfalla(D, 'mot', k.uid)).sort((a, b) => anfall(D, 'mot', b) - anfall(D, 'mot', a));
  if (redo.length) {
    const k = redo[0], mal = malFor(D, 'mot', k.uid);
    if (snall) {                                            // lärduellen: anfaller bara ibland, och då hjälten
      if (D.slump() < 0.5 || !mal.includes('hjalte')) { k.redo = false; return [{ typ: 'vila', s: 'mot', uid: k.uid }]; }
      return anfallMed(D, 'mot', k.uid, 'hjalte');
    }
    const ja = anfall(D, 'mot', k), redoSumma = redo.reduce((a, x) => a + anfall(D, 'mot', x), 0);
    // hotet mot motståndarens egen hjälte: hur mycket spelarens bord slår nästa tur
    const hot = D.jag.bord.reduce((a, x) => a + anfall(D, 'jag', x), 0), fara = hot >= p.liv * 0.5 ? 1.6 : 1;
    const varde = (x, s) => anfall(D, s, x) * 2 + x.liv * 0.8 + (x.skold ? 1 : 0);
    const val = mal.map((m) => {
      if (m === 'hjalte') return { m, v: (redoSumma >= D.jag.liv ? 100 : 0) + ja * (1.1 + D.styrka * 0.6) * (D.jag.liv <= 6 ? 1.5 : 1) };
      const t = D.jag.bord.find((x) => x.uid === m), ut = skadaMot(D, 'mot', k, t), in_ = skadaMot(D, 'jag', t, k);
      const dodar = !t.skold && (ut - (KORT[t.id].form === 'krabba' ? 1 : 0) >= t.liv || (KORT[k.id].form === 'orm' && ut > 0));
      const dor = !k.skold && (in_ - (KORT[k.id].form === 'krabba' ? 1 : 0) >= k.liv || (KORT[t.id].form === 'orm' && in_ > 0));
      return { m, v: (dodar ? varde(t, 'jag') * fara * (0.6 + D.styrka) : ut * 0.3) - (dor ? varde(k, 'mot') * 0.8 : in_ * 0.2) };
    }).map((x) => ({ ...x, v: x.v + (D.slump() - 0.5) * (1 - D.styrka) * 6 }));
    val.sort((a, b) => b.v - a.v);
    return anfallMed(D, 'mot', k.uid, val[0].m);
  }
  // 3. klar: spelarens tur
  const ev = borja(D, 'jag');
  return [{ typ: 'tur' }, ...ev];
}
