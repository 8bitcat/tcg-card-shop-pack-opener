// TCG Card Shop – start, bildrutan och allt som binder ihop butiken, paketöppningen, duellerna, rutorna, ljudet och appen.
import { VERSION, WEB, APP_STORE_ID, BUNDLE, STATS_APP } from './config.js';
import { T, tal } from './sprak.js';
import { trabalk, lapp, g, V, PAL, anpassa, rect, px, bild, panel, skriv, textW, wrap, LINE, knapp, zon, zonerKlara, pekskarm, zonAv, stapel, prick, skaka, senastTryckt } from './skarm.js';
import * as GR from './grafik.js';
import { S, nySpelare, spara, markeraDag, speldagar, idag, ager, niva, rykte, geXp, geMynt, nyasteSerie, serieOppen, totaltLager,
  gavaKlar, taGava, laggTillKort, taBortKort, vitrinSalj, lekGiltig, bastaLeken, sidaKomplett, albumAntal, duellDag, fullBelonning,
  utmanareKlar, ladaErbjudande, svitNu, inkomstFaktor, byggt, kanNagotInredas, hetSerie, ladaPris, harKort, oppnaSerier, dubbletter, skickaGradering, graderingKlar, GRAD_PRIS, handelseNu, temaKomplett, temaGavaKlar, taTemaGava, kopTemaPaket, uppdragNu, taUppdrag, uppdragGer, passPoang, nyttPass, kanErbjuda, erbjudet, startVisad, permanentVisad, kanNagotForbattras, stamMynt, utmanarMynt, kvallMynt, gradTid } from './lager.js';
import { KOP, XP, LADA, UPPLAS, STAMKUNDER, BYGG, INRED, BYGGORDNING } from './data.js';
import { KORT, ELEMENT, GLANSER, FORSTA_PAKETET, TEMAN, oppnaTemaPaket, SERIE_ID, EXP, ANTAL } from './kort.js';
import { L, layout, ritaScen, dorrOppnas } from './scen.js';
import { B, butikHandelser, uppdateraButik, budKlart, krokSamlare, bortaForsaljning, flyttext } from './butik.js';
import { O, oppnaHandelser, startaOppning, ritaOppning } from './oppna.js';
import { nyDuell, motLek, slumpFran } from './duell.js';
import { DV, duellHandelser, visaDuell, ritaDuell } from './duellvy.js';
import { utseende, figur } from './figurer.js';
import { R, visa, ovanpa, stang, oppen, ritaRuta, handlingar, timmar } from './rutor.js';
import * as ljud from './ljud.js';
import { ritaGuide, guideTryck, guideHandelse, guideHandlingar, guideAktiv, guideSteg, startaOm } from './guide.js';
import { startShop, buy, restore, priceText, iButiken, synligt } from './shop.js';
import { startNotify, canAsk, askOnce, declineAsk, notisOn, setNotis } from './notify.js';
import { happyMoment } from './rate.js';
import { shareInvite, shareDrag } from './share.js';
import { vanner } from './vanner.js';
import { startaAppuppdatering, appinfo, vidAppinfo } from './appupdate.js';

startaAppuppdatering();           // inom 15 s, annars rullar Capgo tillbaka
const st8 = (h) => { try { window.stats8?.h(h); } catch { /* ingen statistik */ } };
try { window.stats8?.start(STATS_APP, { version: VERSION, befintlig: false, forsta: new Date(S.skapad).toISOString().slice(0, 10) }); } catch { /* ok */ }
if (!S.nick) {
  const a = ['Lucky', 'Shiny', 'Brave', 'Sunny', 'Cozy', 'Swift', 'Merry', 'Clever', 'Bold', 'Quiet', 'Happy', 'Golden'];
  const b = ['Collector', 'Dealer', 'Duelist', 'Trader', 'Keeper', 'Shopkeep', 'Holo', 'Booster', 'Binder', 'Ace'];
  S.nick = `${a[Math.floor(Math.random() * a.length)]} ${b[Math.floor(Math.random() * b.length)]} ${10 + Math.floor(Math.random() * 90)}`; spara();
}
// välkommen tillbaka (grundregel 15): en gåva efter 3, 7 eller 14 dagar borta
const borta = (() => { const sista = S.dagar[S.dagar.length - 1]; if (!sista || sista === idag()) return 0; return Math.round((new Date(idag() + 'T12:00') - new Date(sista + 'T12:00')) / 864e5); })();
markeraDag();
nyttPass();                       // före ritningen, som skriver S.borta
if (!S.sett.ab) { S.sett.ab = true; st8('ab_' + S.ab); spara(); }

const G = { var: 'butik', byten: { in: [], ut: [] }, flygMynt: [], iLuften: 0, visMynt: null, myntStuds: 0, toast: null, vanLista: [], topp: null, fler: [], info: '', duell: null, krok: null, tomT: 0, nivaKo: [] };
window.__G = G; window.__S = S; window.__R = R; window.__O = O; window.__DV = DV; window.__B = B;
const openUrl = (u) => { try { const Br = window.Capacitor?.Plugins?.Browser; if (Br?.open) Br.open({ url: u }); else window.open(u, '_blank'); } catch { window.open(u, '_blank'); } };
function toast(s, f = PAL.vit, o = {}) { G.toast = { s, f, t: performance.now(), d: 2.6, ...o }; }

// ---------- musiken ----------
const kvallNu = (d = new Date()) => d.getDay() === 5 && d.getHours() >= 17;
function musikNu() {
  if (G.var === 'duell') return ljud.musik('duell');
  if (G.var === 'oppna') return ljud.musik('oppna');
  ljud.musik(kvallNu() ? 'kvall' : 'butik');
}

// lappen när mynten inte räcker. Köpknappen räknas som passets enda erbjudande (balansrundan).
function ontOmMynt() {
  const kop = kanErbjuda() && permanentVisad() ? 'myntficka' : null;
  if (kop) erbjudet();
  toast(T(['Not enough coins yet.', 'Inte tillräckligt med mynt än.']), PAL.ora0, kop ? { d: 4, kop } : {});
}

// ---------- ryktet ----------
function nivaUpp(n) {
  if (!n) return;
  ljud.spela('levelup'); st8('rykte_' + n); window.balans8?.niva(n);
  const u = UPPLAS.find((x) => x.niva === n);
  if (u?.typ === 'serie') { S.erbj.paseVantar = u.e; spara(); }   // p5: Myntpåsen om kassan inte räcker till en låda
  const text = u ? (u.typ === 'serie' ? T(['The wholesaler now sells the {0}! New cards, new customers.', 'Grossisten säljer nu {0}! Nya kort och nya kunder.'], T(ELEMENT[u.e].serie)) : T(['New: {0}!', 'Nytt: {0}!'], T(u.namn)))
    : T(['Word is spreading in Wickport. More customers find your shop.', 'Ryktet sprids i Wickport. Fler kunder hittar din butik.']);
  // det nya som går att bygga och inreda på den här nivån (balansrundan)
  const nytt = [BYGG, INRED].flatMap((l) => Object.entries(l).filter(([k, b]) => b.rykte === n && k !== 'hall' && !byggt(k)).map(([, b]) => T(b.namn)));
  visa('beloning', { titel: T(['Reputation {0}!', 'Rykte {0}!'], n), ikon: 'rykte', text: nytt.length ? text + ' ' + T(['New in Build: {0}.', 'Nytt i Bygg ut: {0}.'], nytt.join(', ')) : text });
}

// ---------- paketöppningen ----------
function oppnaPaket(e, kort = null) {
  if (S.lager[e] <= 0) { visa('oppnaVal'); return; }
  S.lager[e]--; spara();
  startaOppning(e, kort);
  if (S.oppnade === 1) st8('forsta_paket');
  passPoang(1);
  G.var = 'oppna'; musikNu();
}
// glanspaketet ur månadens glansserie (rapporten s2)
function oppnaTema() {
  if (!(S.handelse.paket > 0)) { visa('handelse'); return; }
  const m = handelseNu().m;
  S.handelse.paket--; spara();
  startaOppning(TEMAN[m].e, oppnaTemaPaket(m), { tema: m });
  st8('handelse_paket_oppnat');
  passPoang(2);
  G.var = 'oppna'; musikNu();
}
// byten: hämta inkomna bud och svaren på mina egna. Ja ger mig kortet jag ville ha, nej eller för gammalt ger tillbaka mitt.
async function synkaByten() {
  const b = await vanner.byten();
  if (!b) return;
  G.byten = b;
  for (const u of b.ut) {
    const mitt = S.byten[u.bid];
    if (u.status === 'ny') continue;
    if (mitt) {
      if (u.status === 'ja') { laggTillKort([mitt.vill]); toast(T(['{0} accepted your trade! You got {1}.', '{0} tackade ja till bytet! Du fick {1}.'], u.namn, KORT[mitt.vill].namn), PAL.gul0); st8('byte_fick'); }
      else laggTillKort([mitt.ge]);
      delete S.byten[u.bid]; spara(true);
    }
    vanner.bytKlar(u.bid);
  }
  synkaDubb();
}
let dubbSkickat = '';
function synkaDubb() {
  const l = JSON.stringify(dubbletter().map((d) => d.id).sort((a, c) => a - c).slice(0, 80));
  if (l === dubbSkickat) return;
  vanner.dubb(JSON.parse(l)).then((r) => { if (r) dubbSkickat = l; });
}
function oppnaNagot() {
  const serier = SERIE_ID.filter((e) => S.lager[e] > 0);
  if (serier.length === 1) oppnaPaket(serier[0]); else visa('oppnaVal');
}
oppnaHandelser({
  st8, ljud: (n) => ljud.spela(n),
  delaDrag: async (id) => { st8('dela_drag'); const r = await shareDrag(id, vanner.kod()); if (r === 'kopierad') toast(T(['Copied! Paste it to a friend.', 'Kopierat! Klistra in det till en kompis.']), PAL.gul0); else if (r === 'delad') st8('dela_drag_klar'); },
  klar: (o) => {
    guideHandelse('oppnat');
    const glans = o.kort.some((id) => GLANSER(KORT[id].sallsynt));
    if (glans) { st8('glans_dragen'); happyMoment('glans', speldagar()); }
    // temasidan blev komplett (s2): 10 000 mynt
    if (o.tema != null && temaKomplett(o.tema) && !S.sidor['t' + o.tema]) {
      S.sidor['t' + o.tema] = Date.now(); geMynt(10000); st8('handelse_sida_klar');
      visa('beloning', { titel: T(['Album page complete!', 'Albumsidan är komplett!']), ikon: 'album', text: T(['All 15 cards of the {0}! The collectors\' club pays you {1} coins.', 'Alla 15 kort i {0}! Samlarklubben betalar dig {1} mynt.'], T(TEMAN[o.tema].namn), tal(10000)) });
    }
    // en sida i albumet blev komplett
    const e = o.e;
    if (o.tema == null && sidaKomplett(e) && !S.sidor[e]) {
      S.sidor[e] = Date.now(); const m = e === EXP ? 25000 : 2000 * (e + 1); geMynt(m); st8('sida_' + e);
      const upp = geXp(XP.sida); if (upp) G.nivaKo.push(upp);
      visa('beloning', { titel: T(['Album page complete!', 'Albumsidan är komplett!']), ikon: 'album', text: T(['All {2} cards of the {0}! The collectors\' club pays you {1} coins.', 'Alla {2} kort i {0}! Samlarklubben betalar dig {1} mynt.'], T(ELEMENT[e].serie), tal(m), e === EXP ? 75 : 15) });
    }
    if (o.upp) G.nivaKo.push(o.upp);
    // guidens första paket: tillbaka till butiken av sig själv, och samlaren kommer
    // guidens första paket: spelaren trycker själv på Till butiken (rapporten u5), och samlaren står redan där (m1)
    if (G.forsta) { G.forsta = false; G.forstaKlar = true; }
  },
  igen: () => (O.tema != null ? oppnaTema() : oppnaPaket(O.e)),
  tillbaka: () => { tillButiken(); if (G.forstaKlar) { G.forstaKlar = false; G.krok = krokSamlare(8, 300, true); } },
  lasta: () => guideAktiv() && !G.forstaKlar,
  baraTillbaka: () => !!G.forstaKlar,
});

function tillButiken() {
  O.aktiv = false; G.var = 'butik'; G.duell = null; musikNu();
  for (const n of G.nivaKo.splice(0)) nivaUpp(n);
  if (G.vantarKrok) { const k = G.vantarKrok; G.vantarKrok = null; visaBud(k); }
  if (canAsk() && !guideAktiv() && (S.duell.vinster + S.duell.forluster >= 1 || S.oppnade >= 3) && !S.sett.notisFragad) { S.sett.notisFragad = true; spara(); visa('notis'); }
  erbjudanden();
}

// ---------- samlarna ----------
function visaBud(k) {
  if (!k?.bud) return;
  if (k.bud.plats >= 0 && S.vitrin[k.bud.plats]?.id !== k.bud.id) { budKlart(k); return; }
  if (G.var !== 'butik') { G.vantarKrok = k; return; }
  k.steg = [{ typ: 'vanta', tid: 900 }];      // samlaren väntar medan spelaren funderar
  visa('bud', { k, krok: k.bud.plats < 0 });
}
function budSvar(k, salj) {
  const b = k.bud;
  if (salj) {
    let ok = false;
    if (b.plats < 0) { ok = taBortKort(b.id); if (ok) { const s = b.summa * inkomstFaktor(); S.mynt += s; S.intakt += s; spara(true); } }
    else ok = vitrinSalj(b.plats, b.summa);
    if (ok) {
      ljud.spela('kassa'); flyttext(L.vitrin.x + 40, L.vitrin.y - 4, '+' + tal(b.summa * inkomstFaktor()), PAL.gul1);
      const upp = geXp(XP.samlare); if (upp) nivaUpp(upp);
      st8(b.plats < 0 ? 'krok_salj' : 'samlare_salj');
    }
  } else st8(b.plats < 0 ? 'krok_behall' : 'samlare_nej');
  budKlart(k);
  if (b.plats < 0 && guideSteg() === null) erbjudanden();
}
butikHandelser({
  bitrade: (e) => { if (G.var === 'butik') { ljud.spela('box'); toast(T(['Your assistant ordered a box of the {0}.', 'Biträdet beställde en låda av {0}.'], T(ELEMENT[e].serie)), PAL.gul0); } },
  dorr: () => { if (G.var === 'butik') { ljud.spela('door'); dorrOppnas(); } },
  tomHylla: (e) => {
    const nu = performance.now();
    if (S.kunderGick >= 2 && !S.erbj.hylla && !ager('glanshylla')) { G.tomOchGick = true; setTimeout(erbjudanden, 2500); }   // p5
    if (G.var === 'butik' && !oppen() && nu - G.tomT > 20000) { G.tomT = nu; toast(totaltLager() === 0 ? T(['The shelves are empty. Tap Order to buy a box!', 'Hyllorna är tomma. Tryck på Beställ och köp en låda!']) : T(['A customer wanted the {0}, but the shelf is empty!', 'En kund ville ha {0}, men hyllan är tom!'], T(ELEMENT[e].serie)), PAL.ora0); }
  },
  salt: (r, upp) => { if (G.var === 'butik') ljud.spela('kassa'); if (S.sald === 1) st8('forsta_forsaljning'); if (upp) { if (G.var === 'butik') nivaUpp(upp); else G.nivaKo.push(upp); } },
  bud: (k) => {
    if (k.bud.plats < 0) { visaBud(k); return; }
    if (G.var === 'butik' && !oppen()) { ljud.spela('open'); toast(T(['A collector wants to buy a card. Tap the bubble!', 'En samlare vill köpa ett kort. Tryck på bubblan!']), PAL.gul0, { k, d: 4.5 }); }
  },
});

// ---------- duellerna ----------
const dagNr = () => Math.floor(new Date(idag() + 'T12:00').getTime() / 864e5);
const stamIndex = () => (dagNr() + S.duell.vinster) % STAMKUNDER.length;
const stamLook = (i) => utseende(5000 + i * 13, 'kund');
function utmanaren() {
  const fro = dagNr() * 7919, sl = slumpFran(fro), e = Math.floor(sl() * 5);
  const namn = ['Captain Rook', 'Madame Fizz', 'Old Barnaby', 'Lady Quill', 'Sir Pebble', 'Professor Hask', 'Nell Driftwood'][dagNr() % 7];
  return { fro, e, namn, look: utseende(9000 + dagNr(), 'samlare') };
}
function nastaKvall(nu = new Date()) {
  const d = new Date(nu); d.setHours(17, 0, 0, 0);
  let add = (5 - d.getDay() + 7) % 7;
  if (add === 0 && nu.getHours() >= 17) add = 7;
  d.setDate(d.getDate() + add);
  return d.getTime() - nu.getTime();
}
const kvallKlar = () => S.duell.kvall === idag();
// rapporten s5: fredagsturneringen. Fyra platser (du och tre stamkunder): semifinal och final enligt ett schema.
// Den andra semifinalen avgörs av slumpen. Vinnaren får en pokal på väggen; förlorar man får man börja om med en ny turnering.
function turNu() { const tu = S.duell.turn; return tu && tu.dag === idag() ? tu : null; }
function nyTurnering() {
  const gammal = turNu(), omg = gammal ? gammal.omg + 1 : 0, r = slumpFran(dagNr() * 31 + omg * 7 + 3);
  const fria = STAMKUNDER.map((_, i) => i), mot = [];
  while (mot.length < 3) mot.push(fria.splice(Math.floor(r() * fria.length), 1)[0]);
  S.duell.turn = { dag: idag(), omg, mot, andra: mot[r() < 0.5 ? 1 : 2], steg: 0, ut: null };
  return S.duell.turn;
}
const turSpelbar = (tu) => !tu || (tu.ut && tu.ut !== 'guld');
function turInfo() {
  const tu = turNu() || (kvallNu() ? nyTurnering() : null), namn = (i) => ({ namn: STAMKUNDER[i].namn, e: STAMKUNDER[i].e, figur: figur(stamLook(i), 0, 0) });
  return { tu, mot: tu ? tu.mot.map(namn) : null, andra: tu ? namn(tu.andra) : null, oppen: kvallNu(), klar: kvallKlar(), mynt: kvallMynt(), pokaler: S.duell.pokaler || 0 };
}
function duellVal() {
  const i = stamIndex(), st = STAMKUNDER[i];
  const ut = utmanaren();
  const om = nastaKvall(), dagar = Math.floor(om / 864e5);
  return {
    stamkund: { figur: figur(stamLook(i), 0, 0), namn: st.namn, e: st.e, beloning: fullBelonning() ? T(['Win: a pack + {0}', 'Vinst: ett paket + {0}'], tal(stamMynt())) : T(['Win: {0} coins', 'Vinst: {0} mynt'], 20) },
    utmanare: niva() < 2 ? { las: true } : { figur: figur(ut.look, 0, 0), namn: ut.namn, tema: T(['Plays {0}, tougher than the regulars', 'Spelar {0}, tuffare än stamkunderna'], T(ELEMENT[ut.e].namn)), mynt: utmanarMynt() },
    kvall: { oppen: kvallNu(), om: dagar ? T(['{0} d {1} h', '{0} d {1} h'], dagar, Math.floor(om / 36e5) % 24) : timmar(om), mynt: kvallMynt(), steg: turNu()?.steg || 0, ut: turNu()?.ut || null, klar: kvallKlar() },
  };
}
function duell(typ) {
  if (lekGiltig() < 8) bastaLeken();
  if (S.lek.length < 3) { toast(T(['You need at least 3 cards. Open a pack!', 'Du behöver minst 3 kort. Öppna ett paket!']), PAL.ora0); return; }
  duellDag();
  const n = niva();
  let mot, styrka, fro = Math.floor(Math.random() * 1e9);
  if (typ === 'utmanare') { const u = utmanaren(); mot = { namn: u.namn, e: u.e, look: u.look }; styrka = Math.min(0.95, 0.3 + n * 0.06); fro = u.fro + S.duell.forluster; }
  else if (typ === 'kvall') {
    if (kvallKlar()) { visa('turnering'); return; }
    const tu = turSpelbar(turNu()) ? nyTurnering() : turNu(), i = tu.steg === 0 ? tu.mot[0] : tu.andra;
    mot = { namn: STAMKUNDER[i].namn, e: STAMKUNDER[i].e, look: stamLook(i) }; styrka = Math.min(0.95, (tu.steg === 0 ? 0.4 : 0.6) + n * 0.03);
  }
  else { const i = stamIndex(); mot = { namn: STAMKUNDER[i].namn, e: STAMKUNDER[i].e, look: stamLook(i) }; styrka = Math.min(0.85, 0.08 + (n - 1) * 0.07); }
  // rapporten m3: första duellen visas steg för steg, och stamkunden spelar snällt tills spelaren har vunnit en gång
  const lar = typ === 'stamkund' && !S.duell.vinster, coach = lar && !(S.duell.forluster > 0) && !S.sett.coach;
  const D = nyDuell({ lek: S.lek.slice(), motLek: motLek(mot.e, styrka, slumpFran(fro + 1)), fro, styrka, snall: lar });
  G.duell = { typ, D, mot };
  visaDuell(D, mot, { coach });
  if (coach) { S.sett.coach = true; S.sett.regler = true; spara(); }
  G.var = 'duell'; musikNu();
  st8('duell_start_' + typ);
  if (!S.sett.regler) { S.sett.regler = true; spara(); visa('regler'); }
}
duellHandelser({
  ljud: (n) => ljud.spela(n), guide: (h) => guideHandelse(h), regler: () => visa('regler'),
  slut: () => duellSlut(),   // duellvyn ropar när banderollen «Du vann!» har visats
});
function veckaNr() { const d = new Date(idag() + 'T12:00'); const j = new Date(d.getFullYear(), 0, 1); return d.getFullYear() + '-' + Math.ceil(((d - j) / 864e5 + j.getDay() + 1) / 7); }
function duellSlut() {
  const { typ, D, mot } = G.duell || {};
  if (!D) return;
  if (G.duell.klar) return;
  G.duell.klar = true;
  const res = D.resultat, vann = res.vann, oavgjort = !!res.oavgjort;
  const rader = [], e = nyasteSerie();
  let mynt = 0, paket = 0, xp = vann ? XP.vinst : XP.forlust, text = '', igen = typ === 'stamkund', igenText = null;
  if (vann) {
    S.duell.vinster++; passPoang(3); if (!S.duell.forstaVinst) { S.duell.forstaVinst = Date.now(); st8('forsta_vinst'); }
    const v = S.duell.vecka?.v === veckaNr() ? S.duell.vecka : { v: veckaNr(), n: 0 }; v.n++; S.duell.vecka = v;
    vanner.rapportera({ dag: idag(), stjarnor: Math.min(99, v.n), tips: albumAntal(), streak: svitNu(), rang: niva() })?.catch?.(() => {});
    if (typ === 'stamkund') { if (fullBelonning()) { paket = 1; mynt = stamMynt(); S.duell.idag++; } else mynt = 20; text = T(['{0} shakes your hand. "Good game! Again tomorrow?"', '{0} skakar din hand. «Bra spelat! Igen i morgon?»'], mot.namn); igenText = T(['Next regular', 'Nästa stamkund']); }
    if (typ === 'utmanare') { paket = 1; mynt = utmanarMynt(); xp = XP.utmanare; S.duell.utmanare = idag(); text = T(['You beat today\'s challenger!', 'Du slog dagens utmanare!']); }
    if (typ === 'kvall') {
      const tu = turNu();
      if (tu && tu.steg === 0) { tu.steg = 1; igen = true; igenText = T(['To the final', 'Till finalen']); text = T(['{0} is out! In the final you meet {1}.', '{0} är ute! I finalen möter du {1}.'], mot.namn, STAMKUNDER[tu.andra].namn); }
      else { if (tu) { tu.steg = 2; tu.ut = 'guld'; } paket = LADA; mynt = kvallMynt(); xp = XP.kvall; S.duell.kvall = idag(); S.duell.pokaler = (S.duell.pokaler || 0) + 1; text = T(['Tournament champion! The trophy goes up on the wall.', 'Turneringens mästare! Pokalen hamnar på väggen.']); ljud.spela('cheer'); }
    }
    ljud.spela('win'); st8('duell_vinst_' + typ);
    if (S.duell.vinster >= 2) happyMoment('duell', speldagar());
  } else {
    S.duell.forluster++; mynt = 10;
    if (typ === 'kvall') {
      const tu = turNu(), final = tu && tu.steg === 1;
      if (tu) tu.ut = final ? 'silver' : 'ute';
      if (final) { mynt = 300; text = T(['Silver! {0} won the final. Try a new tournament!', 'Silver! {0} vann finalen. Prova en ny turnering!'], mot.namn); }
      else text = T(['Out in the semifinal. Start a new tournament!', 'Ute i semifinalen. Starta en ny turnering!']);
      igen = true; igenText = T(['New tournament', 'Ny turnering']);
    }
    else text = oavgjort ? T(['A draw! Nobody wins this time.', 'Oavgjort! Ingen vinner den här gången.']) : T(['Build a stronger deck from your best cards and try again.', 'Bygg en starkare lek av dina bästa kort och försök igen.']);
    if (typ === 'stamkund') igenText = T(['Rematch', 'Revansch']);
    if (typ === 'utmanare') { igen = true; igenText = T(['Rematch', 'Revansch']); }
    ljud.spela('lose'); st8('duell_forlust_' + typ);
  }
  if (paket) { S.lager[e] += paket; rader.push([T(['Packs', 'Paket']), `+${paket}`]); }
  if (mynt) { geMynt(mynt); rader.push([T(['Coins', 'Mynt']), '+' + tal(mynt)]); }
  const upp = geXp(xp); rader.push([T(['Reputation', 'Rykte']), '+' + xp]);
  if (upp) G.nivaKo.push(upp);
  spara(true);
  visa('duellslut', { res, rader, text, igen, igenText, typ });
}

// ---------- erbjudandena: en gång vid rätt tillfälle; sedan finns de kvar i butiken ----------
function erbjudanden() {
  if (guideAktiv() || oppen() || G.var !== 'butik' || !kanErbjuda()) return;
  const visaE = (k, d = {}) => { erbjudet(); st8('erbjudande_visat'); st8('erbj_' + k); visa('erbjudande', { k, ...d }); };
  if (ladaErbjudande() && !S.erbj.ladaSedd) { S.erbj.ladaSedd = true; spara(); return visaE('startlada', { skal: T(['A good start for new shop owners.', 'En bra start för nya butiksägare.']) }); }
  if (!startVisad()) return;
  // rapporten p5, som i konceptet: Glanshyllan när hyllan stått tom och kunder gått
  if (G.tomOchGick && niva() >= 3 && !S.erbj.hylla && !ager('glanshylla')) { G.tomOchGick = false; S.erbj.hylla = true; spara(); return visaE('glanshylla', { skal: T(['Customers left the empty shelf. A golden shelf draws a bigger crowd.', 'Kunder gick från den tomma hyllan. En guldhylla lockar fler.']) }); }
  // Myntpåsen när en ny serie öppnar men kassan inte räcker till en låda (mynten sist, efter ett permanent köp)
  if (permanentVisad()) { const e = S.erbj.paseVantar; if (e != null) { S.erbj.paseVantar = null; spara(); if (S.mynt < ladaPris(e)) return visaE('myntpase', { skal: T(['The {0} is here! A box costs {1} coins.', '{0} har kommit! En låda kostar {1} mynt.'], T(ELEMENT[e].serie), tal(ladaPris(e))) }); } }
  if (albumAntal() >= 50 && !S.erbj.parm && !ager('samlarparm')) { S.erbj.parm = true; spara(); return visaE('samlarparm', { skal: T(['50 cards in the album! The binder shows where the rest are.', '50 kort i albumet! Pärmen visar var resten finns.']) }); }
  // Butiksägaren när turneringshallen syns i Bygg ut men är låst
  if (G.hallSedd && niva() >= 5 && !S.erbj.agare && !ager('butiksagare')) { G.hallSedd = false; S.erbj.agare = true; spara(); return visaE('butiksagare', { skal: T(['The tournament hall is still locked. The Shop Owner opens it now.', 'Turneringshallen är fortfarande låst. Butiksägaren öppnar den direkt.']) }); }
}

// ---------- köpen ----------
async function kop(k) {
  if (ager(k)) return;
  st8('kop_tryck_' + k);
  if (!iButiken(k)) { ovanpa('info', { titel: T(KOP[k].namn), text: T(['Coming soon. This purchase opens in the App Store shortly.', 'Kommer snart. Köpet öppnar i App Store inom kort.']) }); return; }
  const r = await buy(k);
  if (r === 'ok') { st8(`kop:${k}:d${speldagar()}`); kopt(k); }
  else if (r === 'web') visa('info', { titel: T(['In the app', 'I appen']), text: T(['Purchases are made in the iPhone and iPad app.', 'Köpen görs i appen på iPhone och iPad.']) });
  else if (r === 'pending') toast(T(['Waiting for approval…', 'Väntar på godkännande …']));
  else if (r === 'error') toast(T(['The purchase did not go through.', 'Köpet gick inte igenom.']), PAL.rod0);
}
function kopt(k) {
  ljud.spela('kassa');
  if (R.namn === 'pass') { toast(T(['The pass track is open. Take your rewards!', 'Passpåret är öppet. Ta dina belöningar!']), PAL.gul0); return; }
  if (R.namn === 'erbjudande' || R.namn === 'butik') stang();
  visa('beloning', { titel: T(['Thank you!', 'Tack!']), ikon: 'gava', text: T(['{0} is yours. Enjoy the shop!', '{0} är din. Lycka till med butiken!'], T(KOP[k].namn)) });
}

// ---------- rutornas handlingar ----------
function oppna(namn, data = {}) {
  if (namn === 'gava' && guideSteg() === 'gratis') { const res = taGava(); if (res) { st8('gava'); G.forsta = true; oppnaPaket(res.e, FORSTA_PAKETET); } return; }
  // en tom hylla när hela lagret är slut leder till grossisten (rapporten u1)
  if (namn === 'hylla' && totaltLager() === 0) { visa('lager'); return; }
  visa(namn, data);
}
handlingar({
  ljud: (n) => ljud.spela(n),
  handelse: { nu: handelseNu, oppna: () => { stang(); oppnaTema(); },
    gava: () => { if (taTemaGava()) { ljud.spela('box'); st8('handelse_gava'); toast(T(['A free Glimmer pack!', 'Ett gratis glanspaket!']), PAL.gul0); } },
    uppdrag: () => { if (taUppdrag()) { ljud.spela('box'); st8('handelse_uppdrag'); toast(uppdragGer() > 1 ? T(['+{0} Glimmer pack(s)', '+{0} glanspaket'], uppdragGer()) : T(['Task done: a Glimmer pack!', 'Uppdraget klart: ett glanspaket!']), PAL.gul0); } },
    kop: () => { if (kopTemaPaket()) { ljud.spela('kassa'); st8('handelse_kop'); } else { skaka(senastTryckt()); ljud.spela('warn'); ontOmMynt(); } },
    uppdragNu, gavaKlar: temaGavaKlar },
  visad: (namn, d) => {
    st8('ruta_' + namn);
    // rapporten p3: varifrån butiken öppnades (nav = knappen Köp, mynt = myntsaldot uppe till vänster)
    if (namn === 'butik') { st8('butik_oppnad'); st8('butik_oppnad_' + (d?.kalla || 'annat')); }
    if (namn === 'album') ljud.spela('page');
    if (namn === 'vanner') { vanner.lista(idag()).then((l) => { G.vanLista = (l?.vanner || []); }).catch(() => {}); synkaByten(); }
    if (namn === 'topp') { G.topp = null; vanner.topp(idag()).then((t) => { G.topp = t || { topp: [], cachad: true }; }).catch(() => { G.topp = { topp: [], cachad: true }; }); }
    if (namn === 'fler') hamtaFler();
  },
  stangd: (namn, d) => {
    if (namn === 'bygg' && d?.hallSedd) G.hallSedd = true; if (['butik', 'duellslut', 'bygg', 'lager', 'album', 'beloning'].includes(namn) && G.var === 'butik') setTimeout(erbjudanden, 50); },
  oppnaPaket: (e) => oppnaPaket(e),
  kopteLada: (e) => { ljud.spela('box'); if (guideSteg() === 'lager' && R.namn === 'lager') stang(); st8('lada_' + e); if (S.sett.forstaLada !== true) { S.sett.forstaLada = true; st8('forsta_lada'); } toast(T(['{0} packs of the {1} in stock!', '{0} paket av {1} i lager!'], LADA, T(ELEMENT[e].serie)), PAL.gul0); },
  saknas: (s) => {
    ljud.spela('warn');
    if (s) { toast(s, PAL.ora0); return; }
    // mynten räcker inte (rapporten a8): knappen skakar, myntet blinkar rött och lappen visar Myntfickan
    skaka(senastTryckt());
    st8('mynt_saknas'); window.balans8?.valutaSlut();
    // rapporten p1: hos grossisten och i Bygg ut visas Myntfickan som erbjudande en gång om dagen, annars lappen
    if ((R.namn === 'lager' || R.namn === 'bygg') && S.guide.klar && S.erbj.fickaDag !== idag() && kanErbjuda() && permanentVisad()) {
      S.erbj.fickaDag = idag(); erbjudet(); st8('erbjudande_visat'); st8('erbj_myntficka_saknas');
      setTimeout(() => ovanpa('erbjudande', { k: 'myntficka', skal: T(['Short on coins? The Coin Pocket gets the shop going again.', 'Ont om mynt? Myntfickan sätter fart på butiken igen.']) }), 420);
      return;
    }
    ontOmMynt();
  },
  passTagen: (b) => {
    ljud.spela(b.legend ? 'holo' : 'coins'); st8('pass_tagen');
    if (b.legend) visa('beloning', { titel: T(['Legendary!', 'Legendariskt!']), ikon: 'kalender', text: T(['{0} is in your album.', '{0} ligger i ditt album.'], T(KORT[b.id].namn)) });
    else toast(b.mynt ? T(['+{0} coins', '+{0} mynt'], tal(b.mynt)) : b.paket ? T(['+{0} pack(s) in stock', '+{0} paket i lagret'], b.paket) : T(['+{0} Glimmer pack(s)', '+{0} glanspaket'], b.tema), PAL.gul0);
  },
  inredd: (k) => { ljud.spela('build'); st8('inred_' + k); toast(T(['It is in the shop. More customers will come!', 'Den står i butiken. Fler kunder kommer!']), PAL.gul0); },
  forbattrat: (k) => { ljud.spela('build'); st8('forb_' + k); },
  byggt: (k) => { ljud.spela('build'); st8('bygg_' + k); toast(T(['Built!', 'Byggt!']), PAL.gul0); },
  saltDub: (r) => { ljud.spela('coins'); toast(T(['Sold {0} cards: +{1}', 'Sålde {0} kort: +{1}'], r.antal, tal(r.summa)), PAL.gul0); st8('dubbletter_salda'); },
  toast: (s) => toast(s, PAL.gul0),
  budSvar, duellVal, turInfo, duell: (typ) => duell(typ),
  duellIgen: (d) => duell(d.typ), tillButiken,
  gava: () => {
    const res = taGava(); if (!res) return;
    ljud.spela('gift'); st8('gava');
    const text = res.mynt ? T(['{0} free packs of the {1} and {2} coins!', '{0} gratispaket av {1} och {2} mynt!'], res.paket, T(ELEMENT[res.e].serie), tal(res.mynt)) : T(['{0} free pack(s) of the {1}!', '{0} gratispaket av {1}!'], res.paket, T(ELEMENT[res.e].serie));
    visa('beloning', { titel: T(['Free pack!', 'Gratispaket!']), bild: GR.paket(res.e, 0), text, knapp: T(['Open it!', 'Öppna det!']), sedan: () => oppnaPaket(res.e) });
  },
  pris: (k) => priceText(k), synligt, kop,
  aterstall: async () => { const n = await restore(false); if (n === 'web') toast(T(['Purchases are made in the app.', 'Köpen görs i appen.'])); else if (n === 'error') toast(T(['Could not reach the App Store.', 'Kunde inte nå App Store.']), PAL.rod0); else toast(n ? T(['Purchases restored!', 'Köpen återställda!']) : T(['No purchases to restore.', 'Inga köp att återställa.'])); },
  nollstall: async () => { const r = await vanner.nollstall(); toast(r.ok ? T(['Friend code erased. You got a new one.', 'Kompiskoden är raderad. Du har fått en ny.']) : T(['No connection right now.', 'Inget nät just nu.'])); st8('kod_nollstalld'); },
  minKod: () => vanner.kod(), bjudIn: () => { const k = vanner.kod(); if (k) { st8('bjud_in'); shareInvite(k); } else toast(T(['No connection right now.', 'Inget nät just nu.'])); },
  vanLista: () => G.vanLista,
  gradera: (id) => { if (skickaGradering(id)) { ljud.spela('box'); st8('gradering_skickad'); toast(byggt('express') ? T(['Sent to the grader. Back in {0} minutes.', 'Skickat till graderaren. Tillbaka om {0} minuter.'], gradTid() / 60e3) : T(['Sent to the grader. Back in 1 hour.', 'Skickat till graderaren. Tillbaka om 1 timme.']), PAL.gul0); } else { skaka(senastTryckt()); ljud.spela('warn'); ontOmMynt(); } },
  // byten (rapporten s3)
  byte: {
    in: () => G.byten.in, dubbletter: () => dubbletter().filter((d) => d.id < 1000).map((d) => d.id),
    skicka: async (v, ge, vill) => {
      if (!dubbletter().some((d) => d.id === ge)) return;
      const r = await vanner.byt(v.kod, ge, vill);
      if (r?.ok) { taBortKort(ge); S.byten[r.bid] = { ge, vill, kod: v.kod }; spara(true); st8('byte_skickat'); toast(T(['Trade offer sent to {0}.', 'Bytesbudet skickat till {0}.'], v.namn), PAL.gul0); synkaDubb(); }
      else toast(r?.fel === 'manga' ? T(['You already have 5 offers waiting.', 'Du har redan 5 bud som väntar.']) : T(['No connection right now.', 'Inget nät just nu.']), PAL.rod0);
    },
    svara: async (b, ja) => {
      if (ja && !dubbletter().some((d) => d.id === b.vill)) { toast(T(['You no longer have a spare {0}.', 'Du har inte längre något extra {0}.'], KORT[b.vill].namn), PAL.rod0); return; }
      if (!(await vanner.bytSvar(b.bid, ja))) { toast(T(['No connection right now.', 'Inget nät just nu.']), PAL.rod0); return; }
      G.byten.in = G.byten.in.filter((x) => x.bid !== b.bid);
      if (ja) { taBortKort(b.vill); laggTillKort([b.ge]); ljud.spela('shine'); st8('byte_ja'); toast(T(['Trade done! You got {0}.', 'Bytet är klart! Du fick {0}.'], KORT[b.ge].namn), PAL.gul0); synkaDubb(); }
      else st8('byte_nej');
    },
  },
  laggTill: async (kod) => { const r = await vanner.laggTill(kod); if (r?.ok) { G.vanLista = r.vanner || G.vanLista; toast(T(['Friend added!', 'Kompis tillagd!']), PAL.gul0); st8('van_tillagd'); } else toast({ kod: T(['No one has that code.', 'Ingen har den koden.']), egen: T(['That is your own code.', 'Det är din egen kod.']), full: T(['Your friend list is full.', 'Kompislistan är full.']) }[r?.fel] || T(['No connection right now.', 'Inget nät just nu.']), PAL.rod0); },
  topp: () => G.topp,
  vaxlaMusik: () => { ljud.vaxlaMusik(); musikNu(); }, vaxlaLjud: () => ljud.vaxlaLjud(),
  notisPa: () => notisOn(), vaxlaNotis: () => setNotis(!notisOn()),
  guide: () => { startaOm(gavaKlar() ? 0 : 2); st8('guide_omstart'); },
  betyg: () => { st8('betyg_lank'); openUrl(`https://apps.apple.com/app/id${APP_STORE_ID}?action=write-review`); },
  lank: (k) => openUrl(WEB + (k === 'privacy' ? 'privacy.html' : 'support.html')),
  versionsrad: () => G.info || `TCG Card Shop ${VERSION}`,
  flerLista: () => G.fler, oppnaApp: (a) => { st8('fler_spel_tryck'); openUrl(a.url); },
  notisJa: () => { askOnce(); }, notisNej: () => declineAsk(),
});
guideHandlingar({ st8, klar: () => { toast(T(['Your shop is open. Good luck!', 'Din butik är öppen. Lycka till!']), PAL.gul0); }, hoppad: () => { G.forsta = false; } });

// «Fler spel från 8bitcat» (regel 3): App Store-listan från appar.8bitcat.io, reserv utan nät
const RESERV = [
  ['6818844405', 'Pixelcity: Life Sim'], ['6844266864', 'Add & Conquer'], ['6845627013', 'Kurvkungen'], ['6845551031', 'Survive the Sea'],
  ['6843474604', 'Moon Dust Inc'], ['6843512242', 'Last Fire: Survive the Night'], ['6839119728', 'Smartphone Empire: Tycoon'],
  ['6840295031', 'Imperium: Laws & Nations'], ['6843678986', '2011 Jupiter Incident Lite'], ['6846817380', 'Tinker Lane'],
];
const flerUrl = (id) => `https://apps.apple.com/app/id${id}?pt=129555837&ct=tcgcardshop-flerspel&mt=8`;
async function hamtaFler() {
  if (G.fler.length) return;
  const reserv = RESERV.map(([id, namn]) => ({ id, namn, ikon: `img/more/${id}.jpg`, url: flerUrl(id) }));
  let lista = reserv;
  try { const l = await window.flerspel8?.hamta({ app: STATS_APP, bundle: BUNDLE, reserv }); if (l?.length) lista = l; } catch { /* reserven */ }
  G.fler = lista.filter((a) => String(a.id) !== String(APP_STORE_ID)).map((a) => { const b = new Image(); b.src = a.ikon || `img/more/${a.id}.jpg`; return { ...a, url: flerUrl(a.id), bild: b }; });
}

// ---------- butikens skärm: överst mynt, rykte och album, sedan scenen och längst ner fem knappar ----------
const NAV_H = 40, HUD_H = 26, TB_H = 22;
const NAV = [
  ['lager', 'lager', ['Order', 'Beställ'], () => visa('lager')],
  ['oppna', 'oppna', ['Open', 'Öppna'], () => oppnaNagot()],
  ['duell', 'duell', ['Duel', 'Duell'], () => visa('duell')],
  ['album', 'album', ['Album', 'Album'], () => visa('album', { e: Math.max(0, nyasteSerie()) })],
  ['butik', 'diamant', ['Buy', 'Köp'], () => visa('butik', { kalla: 'nav' })],
];
const VERKTYG = [
  ['bygg', 'butik', ['Build', 'Bygg ut'], () => visa('bygg')],
  ['vanner', 'vanner', ['Friends', 'Kompisar'], () => visa('vanner')],
  ['topp', 'topp', ['Top list', 'Topplista'], () => visa('topp')],
];
function ritaButik(t) {
  const sy = V.top + HUD_H + TB_H, navY = V.H - V.bot - NAV_H, h = Math.max(250, navY - sy);
  if (L.sy !== sy || L.w !== V.W || L.h !== h) layout(sy, V.W, h);
  rect(0, 0, V.W, V.H, PAL.plo4);
  ritaScen(t, B.kunder, {
    oppna, bud: (k) => visaBud(k), gavaKlar, nyaste: nyasteSerie,
    bordKund: (i) => (i === 0 ? stamLook(stamIndex()) : niva() >= 2 && !utmanareKlar() ? utmanaren().look : null),
  });
  // flytande siffror (försäljning)
  for (const f of B.flyt) {
    const y = Math.round(L.sy + f.y - f.t * 16); skriv(f.s, Math.round(f.x), y, { align: 'c', color: f.farg, shadow: PAL.kontur });
    if (!f.mynt && f.s[0] === '+') { f.mynt = true; skickaMynt(f.x, L.sy + f.y, Number(String(f.s).replace(/[^0-9]/g, '')) || 0, t); }
  }
  if (S.guide.klar) ritaVimpel(t, sy);
  // marknaden (s7): en gång om dagen berättar butiken vilken serie som är het
  if (S.guide.klar && !oppen() && !G.toast && S.sett.hetDag !== idag()) { const he = hetSerie(); S.sett.hetDag = idag(); if (he >= 0) { toast(T(['{0} is hot today! Customers buy more and its cards are worth 50% more.', '{0} är het i dag! Kunderna köper mer och korten är värda 50 % mer.'], T(ELEMENT[he].serie)), PAL.ora0, { d: 5 }); st8('het_serie'); } }
  if (S.gradering && !oppen() && Math.floor(t) % 2 === 0) { const g2 = graderingKlar(); if (g2) { ljud.spela('holo'); st8('gradering_klar'); visa('graderat', g2); } }
  ritaGolvrad(t, sy, h);
  // verktygsraden under HUD: bygg ut, kompisar, topplista (med text, rapporten u1)
  const ty = V.top + HUD_H;
  trabalk(0, ty, V.W, TB_H, true);
  const tw = Math.floor((V.W - 8) / VERKTYG.length);
  VERKTYG.forEach(([id, ik, namn, f], i) => {
    const s = T(namn), x = 4 + i * tw, w = tw - 2, med = textW(s) + 19 <= w;
    knapp('vagg_' + id, x + 1, ty + 2, w, TB_H - 4, s, f, { farg: 'papp', ikon: med ? GR.ikon(ik) : null, nyp: 3 });
    if (id === 'bygg' && (kanNagotByggas() || (kanNagotInredas() && !S.sett.inredSett) || (kanNagotForbattras() && !S.sett.forbSett))) prick(x + w - 2, ty + 3);
    if (id === 'vanner' && G.byten.in.length) prick(x + w - 2, ty + 3);
  });
  ritaHud(t);
  ritaNav(t, navY);
  ritaFlygMynt(t);
}
// mynt som flyger till räknaren vid försäljning och bud (rapporten a2). Räknaren väntar in mynten, räknar upp och studsar.
function skickaMynt(x, y, summa, t) {
  if (!summa) return;
  const n = Math.min(6, 2 + Math.floor(Math.log10(summa + 1)));
  for (let i = 0; i < n; i++) G.flygMynt.push({ x, y, t0: t + i * 0.07, v: i === n - 1 ? summa - Math.floor(summa / n) * (n - 1) : Math.floor(summa / n), dx: (Math.random() - 0.5) * 30 });
  G.iLuften += summa;
}
function ritaFlygMynt(t) {
  const tx = 12, ty = V.top + 13, ik = GR.ikon('mynt');
  G.flygMynt = G.flygMynt.filter((m) => {
    const a = (t - m.t0) / 0.6;
    if (a >= 1) { G.iLuften = Math.max(0, G.iLuften - m.v); G.myntStuds = t; return false; }
    if (a < 0) return true;
    const e = a * a * (3 - 2 * a), cx = m.x + m.dx, cy = m.y - 50;
    const x = (1 - e) ** 2 * m.x + 2 * (1 - e) * e * cx + e * e * tx, y = (1 - e) ** 2 * m.y + 2 * (1 - e) * e * cy + e * e * ty;
    bild(ik, Math.round(x - 6), Math.round(y - 6));
    return true;
  });
}
// siffran i räknaren: räknar upp mot saldot minus det som fortfarande flyger
function visatSaldo(t) {
  if (G.var !== 'butik' && G.flygMynt.length) { G.flygMynt = []; G.iLuften = 0; }
  const mal = S.mynt - G.iLuften;
  if (G.visMynt == null || mal < G.visMynt) G.visMynt = mal;
  else if (mal > G.visMynt) G.visMynt = Math.min(mal, G.visMynt + Math.max(1, Math.ceil((mal - G.visMynt) * 0.18)));
  return G.visMynt;
}
// dagens saker på golvet: gratispaketet, duellkvällen och närmaste albumsida (rapporten u1)
function nastaFredag() {
  const d = new Date(); const m = new Date(d); m.setHours(17, 0, 0, 0);
  let add = (5 - d.getDay() + 7) % 7; if (add === 0 && d >= m) add = 7;
  m.setDate(d.getDate() + add); return m.getTime() - d.getTime();
}
const kortTid = (ms) => { const h = Math.floor(ms / 3600e3); return h >= 24 ? `${Math.floor(h / 24)} d ${h % 24} h` : `${h} h ${Math.floor(ms / 60000) % 60} min`; };
// vimpeln för månadens glansserie, uppe till höger på väggen (rapporten s2)
function ritaVimpel(t, sy) {
  // smal nog att inte nå skylten (W 195 → x ≥ 131); långa temanamn bryts på två rader
  const h = handelseNu(), tm = TEMAN[h.m], dagar = Math.max(1, Math.ceil(h.kvar / 864e5));
  const w = 60, x = V.W - w - 4, y = sy + 4, rader = wrap(T(tm.namn), w - 4), hh = rader.length * LINE + 13;
  // en vimpel i tyg på en mässingsstång, med guldkant och två flikar nertill
  rect(x + 1, y, w - 2, hh + 1, PAL.kontur); rect(x + 2, y + 1, w - 4, hh - 1, tm.ramp[3]);
  for (let i = 0; i < 6; i++) { const b = Math.round((w / 2 - 1) * (1 - i / 6)); rect(x + 1, y + hh + i, b, 1, PAL.kontur); rect(x + w - 1 - b, y + hh + i, b, 1, PAL.kontur); if (b > 2) { rect(x + 2, y + hh + i, b - 2, 1, tm.ramp[3]); rect(x + w + 1 - b - 1, y + hh + i, b - 2, 1, tm.ramp[3]); } }
  rect(x + 2, y + 2, 1, hh + 1, PAL.gul2); rect(x + w - 3, y + 2, 1, hh + 1, PAL.gul3); rect(x + 4, y + 2, 1, hh, tm.ramp[2]);
  rect(x - 1, y - 1, w + 2, 4, PAL.kontur); rect(x, y, w, 2, PAL.gul2); rect(x, y, w, 1, PAL.gul0);
  for (let i = 0; i < 4; i++) { const gx = x + 4 + ((i * 17 + Math.floor(t * 3) * 7) % (w - 8)), gy = y + 3 + ((i * 5 + Math.floor(t * 3)) % (hh - 6)); px(gx, gy, PAL.vit); }
  rader.forEach((s, i) => skriv(s, x + w / 2, y + 3 + i * LINE, { align: 'c', color: PAL.vit, shadow: PAL.kontur }));
  skriv(T(['{0} d left', '{0} d kvar'], dagar), x + w / 2, y + 3 + rader.length * LINE, { align: 'c', color: tm.ramp[0] });
  if (temaGavaKlar() || (uppdragNu().gjort >= uppdragNu().mal && !uppdragNu().tagen) || S.handelse.paket > 0) prick(x + w - 2, y + 1);
  zon('vimpel', x, y, w, hh, () => visa('handelse'));
}
function ritaGolvrad(t, sy, h) {
  const y = sy + h - 18, bw = Math.floor((V.W - 8) / 3);
  const midnatt = new Date(); midnatt.setHours(24, 0, 0, 0);
  // närmaste ofullständiga albumsida
  let bast = null;
  for (const e of oppnaSerier()) { const tot = e === EXP ? 75 : 15, n = S.album.filter((id) => KORT[id].serie === e && KORT[id].tema == null).length; if (n < tot && (!bast || n / tot > bast.n / bast.tot)) bast = { e, n, tot }; }
  const chips = [
    gavaKlar() ? ['golv_gava', 'gava', T(['Take it!', 'Ta det!']), () => oppna('gava'), 'gul']
      : ['golv_gava', 'gava', kortTid(midnatt - Date.now()), () => visa('gava'), 'papp'],
    kvallNu() && !kvallKlar() ? ['golv_duell', 'duell', T(['Tonight!', 'I kväll!']), () => visa('duell'), 'gul']
      : ['golv_duell', 'duell', kortTid(nastaFredag()), () => visa('duell'), 'papp'],
    bast ? ['golv_album', 'album', `${bast.n}/${bast.tot}`, () => visa('album', { e: bast.e }), 'papp'] : ['golv_album', 'album', `${albumAntal()}/${ANTAL}`, () => visa('album', { e: 0 }), 'papp'],
  ];
  chips.forEach(([id, ik, s, f, farg], i) => knapp(id, 4 + i * bw + 1, y, bw - 2, 16, s, f, { farg, ikon: textW(s) + 19 <= bw - 2 ? GR.ikon(ik) : null, nyp: 2 }));
}
const kanNagotByggas = () => BYGGORDNING.some((k) => !byggt(k) && niva() >= BYGG[k].rykte && S.mynt >= BYGG[k].kost);
function ritaHud(t) {
  const y = V.top;
  trabalk(0, 0, V.W, y + HUD_H);
  // mynt och rykte på pergamentlappar, som Drömgårdens HUD
  const studs = t - G.myntStuds < 0.15 ? 2 : 0;
  lapp(3, y + 3, 64, 20);
  bild(GR.ikon('mynt'), 6, y + 7 - studs);
  skriv(tal(visatSaldo(t)), 21, y + 9 - studs, { color: studs ? PAL.ora2 : PAL.ink });
  zon('hud_mynt', 2, y + 2, 70, 22, () => visa('butik', { kalla: 'mynt' }));
  // rykte
  const rk = rykte(), rx = Math.round(V.W / 2 - 34);
  lapp(rx - 3, y + 3, 72, 20);
  bild(GR.ikon('rykte'), rx, y + 4);
  skriv(String(rk.niva), rx + 15, y + 5, { color: PAL.ink });
  stapel(rx + 15, y + 15, 50, 5, rk.del, PAL.gul2, PAL.gr3);
  zon('hud_rykte', rx - 2, y + 2, 70, 22, () => visa('rykte'));
  // menyn (inställningar, guiden, språk, köp) med text
  const ms = T(['Menu', 'Meny']), mw = Math.min(64, textW(ms) + 23);
  knapp('hud_install', V.W - mw - 3, y + 3, mw, 20, ms, () => visa('install'), { farg: 'plo', ikon: GR.ikon('install'), nyp: 3 });
}
function ritaNav(t, y) {
  trabalk(0, y, V.W, V.H - y);
  const n = NAV.length, bw = Math.floor((V.W - 8) / n);
  NAV.forEach(([id, ik, namn, f], i) => {
    const x = 4 + i * bw;
    knapp('nav_' + id, x + 1, y + 3, bw - 2, NAV_H - 6, '', f, { farg: id === 'butik' ? 'ora' : id === 'oppna' ? 'gul' : 'papp', nyp: 2 });
    const ic = GR.ikon(ik, true);
    bild(ic, x + Math.floor((bw - ic.width) / 2), y + 4);
    const s = T(namn);
    skriv(s, x + bw / 2, y + 21, { align: 'c', color: id === 'butik' ? PAL.vit : PAL.ink });
    if (id === 'oppna' && totaltLager() > 0) { const s2 = String(Math.min(99, totaltLager())), w = textW(s2) + 5; rect(x + bw - w - 2, y + 1, w, 9, PAL.kontur); rect(x + bw - w - 1, y + 2, w - 2, 7, PAL.ora2); skriv(s2, x + bw - 2 - w / 2, y + 2, { align: 'c', color: PAL.vit }); }
    if (id === 'album') { const s2 = `${albumAntal()}/${ANTAL}`, w = textW(s2) + 5; rect(x + bw - w - 2, y + 1, w, 9, PAL.kontur); rect(x + bw - w - 1, y + 2, w - 2, 7, PAL.plo2); skriv(s2, x + bw - 2 - w / 2, y + 2, { align: 'c', color: PAL.vit }); }
    if (id === 'duell' && ((niva() >= 2 && !utmanareKlar()) || (kvallNu() && !kvallKlar()))) prick(x + bw - 6, y + 4);
  });
}

// ---------- pekskärmen ----------
// priset är valt i guiden: stäng hyllan, annars står rutan kvar utan guide och bara köpknappen «Beställ en låda» lockar
function tryckt(id) {
  const prisValt = guideSteg() === 'hylla' && R.namn === 'hylla' && id.startsWith('pris_');
  guideTryck(id);
  if (prisValt) stang();
}
pekskarm({ tryck: tryckt, ljud: (n) => { ljud.vacka(); ljud.spela(n); }, sparning: () => ljud.vacka() });

// ---------- appen i bakgrunden ----------
document.addEventListener('visibilitychange', () => {
  ljud.tyst(document.hidden);
  if (document.hidden) { S.borta = Date.now(); spara(true); return; }
  nyttPass();
  const res = bortaForsaljning();
  if (res && !guideAktiv() && res.sek > 600) { visa('bort', { res }); if (res.antal) st8('borta_forsaljning'); }
});
startShop((k) => { if (k) kopt(k); });
startNotify((djup) => { if (G.var !== 'butik') return; if (djup === 'vanner') visa('vanner'); else if (djup === 'duell') visa('duell'); else if (djup === 'lager') visa('lager'); else if (gavaKlar()) visa('gava'); });
const visaInfo = () => appinfo().then((i) => { G.info = `TCG Card Shop ${i.spel}` + (i.app ? ` · app ${i.app}` : '') + (i.vantar ? ` · ${T(['update ready', 'uppdatering klar'])}` : ''); }).catch(() => {});
vidAppinfo(visaInfo); visaInfo();
if (nySpelare) st8('ny_spelare');
// försäljningen medan spelaren var borta, och välkommen tillbaka
{
  const res = nySpelare ? null : bortaForsaljning();
  if (res && !guideAktiv()) { visa('bort', { res }); if (res.antal) st8('borta_forsaljning'); }
  if (borta >= 3 && !nySpelare) {
    const gava = borta >= 14 ? 1500 : borta >= 7 ? 800 : 400, e = nyasteSerie();
    S.mynt += gava; S.lager[e] += 1; spara(true); st8('valkommen_tillbaka');
    visa('beloning', { titel: T(['Welcome back!', 'Välkommen tillbaka!']), ikon: 'gava', text: T(['Your regulars missed you! A welcome-back gift: {0} coins and a free pack.', 'Stamkunderna har saknat dig! En välkommen-tillbaka-gåva: {0} mynt och ett gratispaket.'], tal(gava)) });
  }
  if (!guideAktiv()) setTimeout(erbjudanden, 400);
}
window.__visa = visa; window.__stang = stang; window.__V = V; window.__zon = zonAv; window.__duell = (typ) => duell(typ); window.__duellSlut = () => duellSlut(); window.__nivaUpp = (n) => nivaUpp(n); window.__oppna = (e, k) => oppnaPaket(e, k);

// ---------- bildrutan ----------
let forra = performance.now();
function ritaToast(nu) {
  const tt = G.toast;
  if (!tt) return;
  const a = (nu - tt.t) / 1000;
  if (a > tt.d) { G.toast = null; return; }
  const delar = wrap(tt.s, V.W - 36), rader = delar.length;
  const w = Math.min(V.W - 20, textW(tt.s) + 20), x = Math.round((V.W - w) / 2), y = (G.var === 'duell' ? V.top + 34 : V.H - V.bot - NAV_H - 16 - rader * 11) + Math.round(Math.max(0, 0.15 - a) * 60);
  if (tt.kop && !S.kop.own?.[tt.kop]) {
    // lappen med Myntfickan: text överst, köpknapp under (pris från App Store)
    const kw = Math.min(V.W - 20, 176), kx = Math.round((V.W - kw) / 2), ky = V.H - V.bot - NAV_H - 50;
    panel(kx, ky, kw, 44, 'mork');
    skriv(tt.s, V.W / 2, ky + 6, { align: 'c', color: tt.f });
    knapp('toast_kop', kx + 6, ky + 18, kw - 12, 20, T(KOP[tt.kop].namn) + ' · ' + (priceText(tt.kop) || KOP[tt.kop].usd), () => { G.toast = null; kop(tt.kop); }, { farg: 'gron', ikon: GR.ikon('mynt'), ljud: 'tap' });
    return;
  }
  panel(x, y, w, 10 + rader * 11, 'mork');
  // lappen pekar på samlarens bubbla (rapporten m6): en prickad linje från lappen upp till bubblan
  const bp = tt.k?.bubbla?.typ === 'bud' && G.var === 'butik' ? tt.k.bubblaPos : null;
  if (bp && bp.y < y) {
    const nx = Math.round(Math.max(x + 8, Math.min(x + w - 8, bp.x))), n = Math.max(1, Math.floor((y - bp.y) / 4)), fas = Math.floor(nu / 120) % 2;
    for (let i = 1; i < n; i++) { if ((i + fas) % 2) continue; const f = i / n; rect(Math.round(nx + (bp.x - nx) * f), Math.round(y - (y - bp.y) * f), 2, 2, PAL.gul1); }
    for (let i = 0; i < 3; i++) rect(nx - 2 + i, y - 1 - i, 5 - i * 2, 1, PAL.kontur);
  }
  delar.forEach((s, i) => skriv(s, V.W / 2, y + (rader === 1 ? 6 : 5) + i * 11, { align: 'c', color: tt.f }));
}
function bildruta(nu) {
  const dt = Math.min(0.1, (nu - forra) / 1000); forra = nu;
  const t = nu / 1000;
  uppdateraButik(dt);
  if (!document.hidden) window.balans8?.tick(dt);
  if (G.var === 'oppna') ritaOppning(t, dt);
  else if (G.var === 'duell') ritaDuell(t, dt);
  else ritaButik(t);
  ritaRuta(t);
  ritaGuide({ var: G.var, ruta: R.namn }, t);
  ritaToast(nu);
  zonerKlara();
  requestAnimationFrame(bildruta);
}
anpassa();
addEventListener('resize', anpassa);
musikNu();
requestAnimationFrame(bildruta);
// App Store-händelsen (s2) länkar till ?open=handelse: öppna månadens glansserie direkt för den som klarat guiden
// (väntar tills startens egna rutor, t.ex. dagens gåva, är stängda; högst en minut)
try {
  if (new URLSearchParams(location.search).get('open') === 'handelse' && S.guide.klar) {
    let n = 0; const h = setInterval(() => { if (++n > 120) clearInterval(h); else if (!oppen() && G.var === 'butik') { clearInterval(h); visa('handelse'); } }, 500);
  }
} catch { /* ok */ }
// byten (s3): kolla inkomna bud strax efter start och var femte minut i butiken
setTimeout(() => { if (!nySpelare) synkaByten(); }, 6000);
setInterval(() => { if (G.var === 'butik') synkaByten(); }, 300000);
