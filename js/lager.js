// TCG Card Shop – det som sparas (localStorage) och butikens ekonomi: lager, hyllor, vitrin, kort, rykte, gåvor och köp.
import { SERIE, LADA, BYGG, INRED, KOP, GAVOR, rykteNiva, XP, PRISNIVA, prisFor, DUELL_VINSTER_PER_DAG, LIGA_VINSTER, NIVA, NIVA_RYKTE, nivaKost } from './data.js';
import { KORT, STARTLEK, serieKort, ANTAL, temaNu, temaKort, SERIE_ID, iAlbumet } from './kort.js';

const NYCKEL = 'tcgcardshop.spar';

function ny() {
  const kort = {};
  for (const id of STARTLEK) kort[id] = 1;
  return {
    v: 1, skapad: Date.now(), mynt: 500, xp: 0,
    lager: [0, 0, 0, 0, 0, 0, 0, 0],    // paket i lagret per serie (5 = expansionen, 6 Kristall, 7 Korall)
    pris: [1, 1, 1, 1, 1, 1, 1, 1],       // prisnivå per serie (0 lågt, 1 lagom, 2 högt)
    hyllor: [0, -1, -1, -1],            // vilken serie varje hylla visar (-1 = tom). Index 3 = Glanshyllan.
    bygg: {},
    kort, album: [...STARTLEK],         // kort = antal ex per id, album = alla kort man någonsin haft
    lek: [...STARTLEK],
    vitrin: [null, null, null, null, null],
    sidor: {}, omslag: '',
    niv: {},                             // förbättringarna: nyckel → nivå (balansrundan)
    inred: {},                           // inredningen på golvet: nyckel → tid när den köptes (s6)
    betyg: {}, gradering: null,          // graderade kort: id → betyg 1–10, och kortet hos graderaren { id, klar } (s4)
    byten: {},                          // mina skickade bytesbud: bid → { ge, vill, kod } (s3)
    handelse: { paket: 0, gava: '', uppdrag: { dag: '', start: 0, tagen: false } },   // månadens glansserie (s2)
    duell: { vinster: 0, forluster: 0, dag: '', idag: 0, utmanare: '', kvall: '', turn: null, pokaler: 0, forstaVinst: 0 },
    gava: { i: 0, sista: '' }, svit: { n: 0, sista: '', bast: 0, forlat: '' },
    sald: 0, intakt: 0, kunderGick: 0, oppnade: 0, borta: Date.now(),
    kop: { own: {}, tx: [] }, erbj: { lada: 0, ladaSedd: false, pase: false, hylla: false, parm: false, agare: false },
    guide: { steg: 0, klar: false },
    dagar: [], sessioner: 0, glada: 0, nick: '', ljud: { musik: 0.7, ljud: 1 }, sett: {},
    ab: Math.random() < 0.5 ? 'a' : 'b',   // G4: A/B-variant per installation (b får Startlådan redan i session 2)
  };
}
function lasIn() {
  try {
    const s = JSON.parse(localStorage.getItem(NYCKEL) || 'null');
    if (s && s.v === 1) {
      const b = ny();
      for (const k of Object.keys(b)) if (s[k] === undefined) s[k] = b[k];
      while (s.lager.length < SERIE_ID.length) s.lager.push(0);    // sparfiler från före expansionen och de nya serierna
      while (s.pris.length < SERIE_ID.length) s.pris.push(1);
      for (const k of ['duell', 'gava', 'svit', 'kop', 'erbj', 'guide', 'ljud', 'bygg', 'sidor', 'kort', 'handelse', 'byten', 'betyg', 'inred', 'niv']) s[k] = { ...b[k], ...(s[k] || {}) };
      return s;
    }
  } catch { /* trasig sparning: börja om */ }
  return null;
}
const lasad = lasIn();
export const S = lasad || ny();
export const nySpelare = !lasad;
let sparTimer = 0;
export function spara(direkt = false) {
  const gor = () => { try { localStorage.setItem(NYCKEL, JSON.stringify(S)); } catch { /* fullt */ } };
  if (direkt) { clearTimeout(sparTimer); gor(); return; }
  clearTimeout(sparTimer); sparTimer = setTimeout(gor, 300);
}
window.addEventListener?.('pagehide', () => { S.borta = Date.now(); spara(true); });

// ---------- dagar (telefonens lokala datum) ----------
export const idag = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export function markeraDag() {
  const d = idag();
  if (!S.dagar.includes(d)) { S.dagar.push(d); if (S.dagar.length > 60) S.dagar.shift(); }
  S.sessioner++;
  spara();
}
export const speldagar = () => S.dagar.length;

// ---------- svit: antal dagar med dagens gåva. En missad dag nollar aldrig något (balansrundan). ----------
export const svitNu = () => (S.svit.sista ? S.svit.n : 0);
function svitIdag() {
  const d = idag();
  if (S.svit.sista === d) return;
  S.svit.n = Math.max(S.svit.n, S.svit.bast) + 1;   // «bast»: den som förlorade sin svit före balansrundan får tillbaka den
  S.svit.sista = d; S.svit.bast = Math.max(S.svit.bast, S.svit.n);
}

// ---------- rykte ----------
export const rykte = () => rykteNiva(S.xp);
export const niva = () => rykteNiva(S.xp).niva;
// ger erfarenhet; svarar med den nya nivån om spelaren gick upp, annars 0
export function geXp(n) {
  const fore = niva();
  S.xp += Math.round(n);
  const efter = niva();
  spara();
  return efter > fore ? efter : 0;
}
export const serieOppen = (e) => niva() >= SERIE[e].rykte;
export const oppnaSerier = () => SERIE_ID.filter(serieOppen);
export const nyasteSerie = () => Math.max(...oppnaSerier());

// ---------- köp och mynt ----------
export const ager = (k) => !KOP[k]?.forbruk && (!!S.kop.own[k] || ((k === 'glanshylla') && !!S.kop.own.butiksagare));
export const inkomstFaktor = () => (ager('butiksagare') ? 2 : 1);
export function geMynt(n) { S.mynt += Math.round(n); spara(); }
export function geProdukt(k) {
  const p = KOP[k];
  if (!p) return false;
  if (p.pass) { passNu().betalt = true; S.kop.antal = (S.kop.antal || 0) + 1; spara(true); return true; }
  if (p.forbruk) { S.mynt += p.mynt; S.kop.antal = (S.kop.antal || 0) + 1; spara(true); return true; }
  const forst = !S.kop.own[k];
  S.kop.own[k] = Date.now();
  if (forst && p.mynt) S.mynt += p.mynt;
  if (k === 'startlada' && !S.omslag) S.omslag = 'glans';
  if ((k === 'glanshylla' || k === 'butiksagare') && S.hyllor[3] < 0) S.hyllor[3] = nyasteSerie();
  spara(true);
  return true;
}

// ---------- utbyggnaderna ----------
export const byggt = (k) => !!S.bygg[k] || (k === 'hall' && ager('butiksagare'));
export function kanBygga(k) { const b = BYGG[k]; return !byggt(k) && niva() >= b.rykte; }
// kortens baksida (p6): Stjärnryggarna om de är köpta och påslagna, annars holo med pärmen/butiksägaren
export const ryggNu = () => (ager('rygg') && S.sett?.rygg !== 'vanlig' ? 'stjarna' : !!(ager('samlarparm') || ager('butiksagare')));
// butikens tema (p6): Vinterbutiken om den är köpt och påslagen
export const temaButik = () => (ager('vintertema') && S.sett?.tema !== 'vanlig' ? 'vinter' : '');
export const harInred = (k) => !!S.inred?.[k];

// ---------- säsongspasset (rapporten p7, grundregel 14) ----------
// Tio steg per kalendermånad, 10 poäng per steg. Poäng: öppnat paket 1, glanspaket 2, vunnen duell 3.
// Gratisspåret har mynt och paket; det betalda (köpet «pass», gäller månaden det köps) har glanspaket, mer mynt och
// ett legendariskt kort ur månadens glansserie på steg 10.
export const PASS_STEG = 10, PASS_POANG = 10;
export const PASS_GRATIS = [{ mynt: 300 }, { paket: 1 }, { mynt: 500 }, { tema: 1 }, { mynt: 800 }, { paket: 2 }, { mynt: 1000 }, { tema: 1 }, { mynt: 1500 }, { tema: 2 }];
export const PASS_BETALT = [{ tema: 1 }, { mynt: 1500 }, { tema: 1 }, { mynt: 2500 }, { tema: 2 }, { mynt: 3000 }, { tema: 1 }, { mynt: 4000 }, { tema: 2 }, { legend: 1 }];
const manadNu = (t = Date.now()) => idag(t).slice(0, 7);
export function passNu() {
  if (!S.pass || S.pass.man !== manadNu()) S.pass = { man: manadNu(), p: 0, betalt: false, g: [], b: [] };
  return S.pass;
}
export const passSteg = () => Math.min(PASS_STEG, Math.floor(passNu().p / PASS_POANG));
export function passPoang(n) { const p = passNu(); p.p = Math.min(PASS_STEG * PASS_POANG, p.p + n); }
export const passKanTa = (spar, i) => { const p = passNu(); return i < passSteg() && !p[spar].includes(i) && (spar === 'g' || p.betalt); };
export const passNagotAttTa = () => { for (let i = 0; i < PASS_STEG; i++) if (passKanTa('g', i) || passKanTa('b', i)) return true; return false; };
// tar belöningen på steg i i spåret 'g' (gratis) eller 'b' (betalt); svarar med belöningen eller null
export function passTa(spar, i) {
  if (!passKanTa(spar, i)) return null;
  const b = (spar === 'g' ? PASS_GRATIS : PASS_BETALT)[i], p = passNu(), ut = { ...b };
  p[spar].push(i);
  if (b.mynt) S.mynt += b.mynt;
  if (b.paket) S.lager[nyasteSerie()] += b.paket;
  if (b.tema) S.handelse.paket = (S.handelse.paket | 0) + b.tema;
  if (b.legend) { const m = temaNu(), id = temaKort(m).find((c) => c.sallsynt === 'legend').id; laggTillKort([id]); ut.id = id; }
  spara(true);
  return ut;
}
// ---------- förbättringarna (balansrundan): nivåer utan slut, högst tre per ryktesnivå ----------
export const nivaAv = (k) => S.niv?.[k] | 0;
export const nivaTak = (k) => Math.min(NIVA[k].max || 999, niva() < NIVA_RYKTE ? 0 : niva() * 3);
export const nivaProcent = (k, n = nivaAv(k)) => n * NIVA[k].per;
const plus = (k) => 1 + nivaProcent(k) / 100;
export const kanForbattra = (k) => nivaAv(k) < nivaTak(k);
export const kanNagotForbattras = () => Object.keys(NIVA).some((k) => kanForbattra(k) && S.mynt >= nivaKost(k, nivaAv(k)));
export function forbattra(k) {
  const c = nivaKost(k, nivaAv(k));
  if (!kanForbattra(k) || S.mynt < c) return false;
  S.mynt -= c; S.niv[k] = nivaAv(k) + 1; spara(true);
  return true;
}
// det som gäller i butiken medan man är där
export const serviceFaktor = () => plus('service') * (byggt('stjarna') ? 1.25 : 1);
export const budFaktor = () => plus('samlare');
export const duellMynt = (n) => Math.round(n * plus('duellpris'));
export const utmanarMynt = () => duellMynt((300 + niva() * 40) * (byggt('affisch') ? 2 : 1));
export const stamMynt = () => duellMynt(40 + niva() * 15);
export const kvallMynt = () => duellMynt(1500 * (byggt('hall') ? 2 : 1));
export const nyttKortXp = () => XP.nyttKort * (byggt('lashorna') ? 2 : 1);
export const temaPris = () => (byggt('glansavtal') ? 450 : TEMA_PRIS);
export const gradTid = () => (byggt('express') ? GRAD_TID / 2 : GRAD_TID);
export const kanInreda = (k) => !harInred(k) && niva() >= INRED[k].rykte;
export const kanNagotInredas = () => Object.keys(INRED).some((k) => kanInreda(k) && S.mynt >= INRED[k].kost);
export function inreda(k) {
  if (!kanInreda(k) || S.mynt < INRED[k].kost) return false;
  S.mynt -= INRED[k].kost; S.inred[k] = Date.now(); spara(true);
  return true;
}
export function bygg(k) {
  const b = BYGG[k];
  if (!kanBygga(k) || S.mynt < b.kost) return false;
  S.mynt -= b.kost; S.bygg[k] = Date.now();
  if (k === 'hylla2' && S.hyllor[1] < 0) S.hyllor[1] = oppnaSerier().find((e) => !S.hyllor.includes(e)) ?? 0;
  if (k === 'hylla3' && S.hyllor[2] < 0) S.hyllor[2] = oppnaSerier().find((e) => !S.hyllor.includes(e)) ?? 0;
  spara(true);
  return true;
}
// hyllorna som finns: index 0–2 vanliga, 3 = Glanshyllan
export const harHylla = (i) => i === 0 || (i === 1 && byggt('hylla2')) || (i === 2 && byggt('hylla3')) || (i === 3 && ager('glanshylla'));
export const vitrinPlatser = () => 2 + (byggt('vitrin3') ? 1 : 0) + (byggt('vitrin4') ? 1 : 0) + (ager('startlada') ? 1 : 0);
export function kundFaktor() {
  let f = 1 + (niva() - 1) * 0.03;
  for (const k of Object.keys(BYGG)) if (byggt(k)) f += BYGG[k].kunder || 0;
  for (const k of Object.keys(INRED)) if (harInred(k)) f += INRED[k].kunder;
  if (ager('glanshylla')) f += 0.5;
  return f;
}

// ---------- grossisten och hyllan ----------
export const ladaPris = (e) => Math.round(SERIE[e].inkop * LADA * (1 - nivaProcent('avtal') / 100));
// butiksbiträdet (rapporten s1): när hyllorna är tomma beställer det en låda av hylla 1:s serie (annars den senaste öppna)
export function bitradeBestall() {
  if (!byggt('bitrade')) return -1;
  const oppna = SERIE_ID.filter((e) => serieOppen(e));
  const e = S.hyllor[0] >= 0 && serieOppen(S.hyllor[0]) ? S.hyllor[0] : oppna[oppna.length - 1];
  if (e == null || !kopLada(e)) return -1;
  S.bitradeLador = (S.bitradeLador || 0) + 1;
  return e;
}
export function kopLada(e) {
  const c = ladaPris(e);
  if (!serieOppen(e) || S.mynt < c) return false;
  S.mynt -= c; S.lager[e] += LADA;
  if (!S.hyllor.some((h, i) => harHylla(i) && h === e)) { const tom = S.hyllor.findIndex((h, i) => harHylla(i) && (h < 0 || S.lager[h] <= 0)); if (tom >= 0) S.hyllor[tom] = e; }
  spara(true);
  return true;
}
// en tom hylla (serien slut i lagret) får själv en serie som finns i lagret och inte redan står på en annan hylla
export function fyllHyllor() {
  let andrat = false;
  for (let i = 0; i < 4; i++) {
    if (!harHylla(i)) continue;
    const e = S.hyllor[i];
    if (e >= 0 && S.lager[e] > 0) continue;
    const ny = SERIE_ID.filter((x) => S.lager[x] > 0 && !S.hyllor.some((h, j) => j !== i && harHylla(j) && h === x)).sort((a, b) => S.lager[b] - S.lager[a])[0];
    if (ny != null) { S.hyllor[i] = ny; andrat = true; }
  }
  if (andrat) spara();
  return andrat;
}
export const hyllPris = (e) => prisFor(e, S.pris[e]);
export const kopChans = (e) => Math.min(0.98, PRISNIVA[S.pris[e]].kop + (hetSerie() === e ? 0.15 : 0));
// en kund köper från hylla i: svarar med { antal, summa } eller null om hyllan är tom. faktor = serviceFaktor() i butiken, 1 när man är borta
export function salj(i, onskat, faktor = 1) {
  const e = S.hyllor[i];
  if (e == null || e < 0 || S.lager[e] <= 0) return null;
  const antal = Math.min(onskat, S.lager[e]);
  const summa = Math.round(antal * hyllPris(e) * inkomstFaktor() * faktor);
  S.lager[e] -= antal; S.mynt += summa; S.sald += antal; S.intakt += summa;
  spara();
  return { antal, summa, e };
}
export const totaltLager = () => S.lager.reduce((a, b) => a + b, 0);

// ---------- korten ----------
export const antalAv = (id) => S.kort[id] | 0;
export const harKort = (id) => S.album.includes(id);
// ---------- gradering (rapporten s4): ett glans- eller legendariskt kort hos graderaren i en timme ----------
export const GRAD_TID = 3600e3, GRAD_PRIS = 150;
export const betygFaktor = (b) => (b >= 10 ? 5 : b === 9 ? 3 : b === 8 ? 2 : b === 7 ? 1.5 : b === 6 ? 1.2 : 1);
// rapporten s7: marknaden. Varje serie får ett dagspris (80–125 % av det vanliga) och en av de öppna serierna är «het»
// (150 %, och kunderna köper gärnare dess paket). Samma för alla spelare samma dag; ändras vid midnatt.
export const dagIndex = (t = Date.now()) => Math.floor(new Date(idag(t) + 'T12:00').getTime() / 864e5);
const hashTal = (a) => { let x = Math.imul(a | 0, 2654435761) >>> 0; x ^= x >>> 13; x = Math.imul(x, 1274126177) >>> 0; x ^= x >>> 16; return (x >>> 0) / 4294967296; };
export function hetSerie(dn = dagIndex()) { const o = oppnaSerier(); return o.length >= 2 ? o[Math.floor(hashTal(dn * 13 + 7) * o.length)] : -1; }
export function marknad(e, dn = dagIndex()) {
  if (e == null || e < 0 || e >= SERIE_ID.length) return 1;
  if (hetSerie(dn) === e) return 1.5;
  return Math.round((0.8 + hashTal(dn * 31 + e * 101 + 5) * 0.45) * 20) / 20;
}
const mk = (id) => (KORT[id].tema != null ? 1 : marknad(KORT[id].serie));
export const dubVarde = (id) => Math.max(1, Math.round(KORT[id].varde * mk(id)));
export const kortVarde = (id) => Math.round(KORT[id].varde * mk(id) * (S.betyg[id] ? betygFaktor(S.betyg[id]) : 1));
export const kanGraderas = (id) => !!KORT[id] && (KORT[id].sallsynt === 'glans' || KORT[id].sallsynt === 'legend') && (S.kort[id] | 0) > 0 && !S.betyg[id] && !S.gradering;
export function skickaGradering(id) {
  if (!kanGraderas(id) || S.mynt < GRAD_PRIS) return false;
  S.mynt -= GRAD_PRIS; S.gradering = { id, klar: Date.now() + gradTid() }; spara(true);
  return true;
}
const BETYG_VIKT = [[10, 5], [9, 15], [8, 25], [7, 25], [6, 15], [5, 8], [4, 4], [3, 2], [2, 0.6], [1, 0.4]];
export function graderingKlar(slump = Math.random) {
  const gr = S.gradering;
  if (!gr || Date.now() < gr.klar) return null;
  let r = slump() * 100, b = 7;
  for (const [v, w] of BETYG_VIKT) { if (r < w) { b = v; break; } r -= w; }
  S.gradering = null;
  if ((S.kort[gr.id] | 0) > 0) S.betyg[gr.id] = b;
  spara(true);
  return { id: gr.id, b };
}
export const albumAntal = () => S.album.filter(iAlbumet).length;
// ---------- månadens glansserie (rapporten s2, grundregel 11) ----------
export const TEMA_PRIS = 600, UPPDRAG_PAKET = 15;
export function handelseNu(nu = new Date()) {
  const slut = new Date(nu.getFullYear(), nu.getMonth() + 1, 1).getTime();
  return { m: temaNu(nu), slut, kvar: slut - nu.getTime(), nyckel: `${nu.getFullYear()}-${nu.getMonth() + 1}` };
}
export const temaAntal = (m) => temaKort(m).filter((c) => S.album.includes(c.id)).length;
export const temaKomplett = (m) => temaAntal(m) === 15;
export const temaGavaKlar = () => S.handelse.gava !== idag();
export function taTemaGava() { if (!temaGavaKlar()) return false; S.handelse.gava = idag(); S.handelse.paket = (S.handelse.paket | 0) + 1; spara(true); return true; }
export function kopTemaPaket() { if (S.mynt < temaPris()) return false; S.mynt -= temaPris(); S.handelse.paket = (S.handelse.paket | 0) + 1; spara(true); return true; }
// dagens uppdrag: sälj 15 paket i dag → ett glanspaket
export function uppdragNu() {
  const u = S.handelse.uppdrag;
  if (u.dag !== idag()) { u.dag = idag(); u.start = S.sald; u.tagen = false; spara(); }
  return { gjort: Math.min(UPPDRAG_PAKET, S.sald - u.start), mal: UPPDRAG_PAKET, tagen: u.tagen };
}
export const uppdragGer = () => (byggt('tavla') ? 2 : 1);
export function taUppdrag() { const u = uppdragNu(); if (u.tagen || u.gjort < u.mal) return false; S.handelse.uppdrag.tagen = true; S.handelse.paket = (S.handelse.paket | 0) + uppdragGer(); spara(true); return true; }
// lägger korten i samlingen; svarar med de id som var nya i albumet
export function laggTillKort(ids) {
  const nya = [];
  for (const id of ids) {
    S.kort[id] = (S.kort[id] | 0) + 1;
    if (!S.album.includes(id)) { S.album.push(id); nya.push(id); }
  }
  spara(true);
  return nya;
}
export function taBortKort(id, n = 1) {
  if ((S.kort[id] | 0) < n) return false;
  S.kort[id] -= n;
  if (S.kort[id] <= 0) { delete S.kort[id]; delete S.betyg[id]; S.lek = S.lek.filter((x) => x !== id || S.kort[x]); }
  spara(true);
  return true;
}
// dubbletter: allt utöver ett ex per kort (och utöver korten i leken och vitrinen)
export function dubbletter() {
  const ut = [];
  for (const [id, n] of Object.entries(S.kort)) {
    const i = +id, iVitrin = S.vitrin.filter((v) => v && v.id === i).length;
    const kvar = n - 1 - iVitrin;
    if (kvar > 0) ut.push({ id: i, n: kvar });
  }
  return ut;
}
export function saljDubbletter() {
  let summa = 0, antal = 0;
  for (const { id, n } of dubbletter()) { summa += dubVarde(id) * n; antal += n; S.kort[id] -= n; }
  summa = Math.round(summa * inkomstFaktor() * plus('sortering'));
  S.mynt += summa;
  spara(true);
  return { summa, antal };
}
// en serie i albumet är komplett
export const sidaKomplett = (e) => serieKort(e).every((c) => S.album.includes(c.id));
export const sidaAntal = (e) => serieKort(e).filter((c) => S.album.includes(c.id)).length;
export { ANTAL };

// ---------- leken (8 kort, ett ex av varje) ----------
export const LEK_STORLEK = 8;
export function bastaLeken() {
  const ager_ = Object.keys(S.kort).map(Number).filter((id) => S.kort[id] > 0);
  ager_.sort((a, b) => (KORT[b].kraft - KORT[b].kost * 0.6) - (KORT[a].kraft - KORT[a].kost * 0.6));
  // blanda kostnaderna: minst tre kort som kostar 1
  const ettor = ager_.filter((id) => KORT[id].kost === 1).slice(0, 3);
  const rest = ager_.filter((id) => !ettor.includes(id)).slice(0, LEK_STORLEK - ettor.length);
  S.lek = [...ettor, ...rest].slice(0, LEK_STORLEK);
  spara();
}
export function lekGiltig() { S.lek = S.lek.filter((id) => (S.kort[id] | 0) > 0); return S.lek.length; }

// ---------- vitrinen ----------
export function vitrinLagg(plats, id) {
  if (plats >= vitrinPlatser() || S.vitrin[plats]) return false;
  const iVitrin = S.vitrin.filter((v) => v && v.id === id).length;
  if ((S.kort[id] | 0) - iVitrin <= 0) return false;
  S.vitrin[plats] = { id, t: Date.now() };
  spara(true);
  return true;
}
export function vitrinTa(plats) { S.vitrin[plats] = null; spara(true); }
export const vitrinKort = () => S.vitrin.slice(0, vitrinPlatser()).map((v, i) => (v ? { ...v, plats: i } : null)).filter(Boolean);
// en samlare köper kortet på plats p för summan
export function vitrinSalj(p, summa) {
  const v = S.vitrin[p];
  if (!v) return false;
  S.vitrin[p] = null;
  delete S.betyg[v.id];   // exet i vitrinen är det graderade
  taBortKort(v.id);
  S.mynt += summa * inkomstFaktor(); S.intakt += summa * inkomstFaktor();
  spara(true);
  return true;
}

// ---------- dagens gåva (gratispaket på disken) ----------
export const gavaKlar = () => S.gava.sista !== idag();
export function taGava() {
  if (!gavaKlar()) return null;
  svitIdag();
  const gv = GAVOR[S.gava.i % 7], e = nyasteSerie();
  const bonus = Math.min(1, Math.max(0, svitNu() - 1) * 0.1);
  const mynt = Math.round(gv.mynt * (1 + bonus));
  const paket = gv.paket + (byggt('gavobord') ? 1 : 0);
  S.lager[e] += paket; S.mynt += mynt;
  const dagNr = S.gava.i % 7;
  S.gava.i = (S.gava.i + 1) % 7; S.gava.sista = idag();
  spara(true);
  return { dag: dagNr, paket, e, mynt };
}

// ---------- dueller ----------
export function duellDag() { if (S.duell.dag !== idag()) { S.duell.dag = idag(); S.duell.idag = 0; } }
export const fullBelonning = () => { duellDag(); return S.duell.idag < (byggt('liga') ? LIGA_VINSTER : DUELL_VINSTER_PER_DAG); };
export const utmanareKlar = () => S.duell.utmanare === idag();

// ---------- erbjudanden ----------
// Startlådan (startpaketet, G2): efter första vunna duellen, från session 3 (variant b: session 2). Den ligger kvar
// i Köp till samma pris, så den har ingen klocka (balansrundan).
export function ladaErbjudande() {
  if (ager('startlada')) return false;
  if (!S.erbj.lada && (S.duell.vinster + S.duell.forluster) >= 1 && S.sessioner >= (S.ab === 'b' ? 2 : 3)) { S.erbj.lada = Date.now(); spara(); }
  return !!S.erbj.lada;
}
// högst ett erbjudande per spelpass, alla sorter räknade (balansrundan). Ett nytt pass börjar efter 30 minuter borta.
export function nyttPass() { if (!S.erbj.pass || !(Date.now() - S.borta < 30 * 60e3)) { S.erbj.pass = Date.now(); spara(); } }
export const kanErbjuda = () => !(S.erbj.visat >= S.erbj.pass);
export function erbjudet() { S.erbj.visat = Date.now(); spara(); }
// ordningen: Startlådan först, sedan ett permanent köp och sist mynten
export const startVisad = () => !!S.erbj.ladaSedd || ager('startlada');
export const permanentVisad = () => startVisad() && (S.erbj.hylla || S.erbj.parm || S.erbj.agare || ['glanshylla', 'samlarparm', 'butiksagare'].some(ager));
