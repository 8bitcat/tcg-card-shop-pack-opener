// TCG Card Shop – alla rutor och menyer, ritade som kortpapp i plommonram med guldhörn (skarm.js panel/band/knapp).
// En ruta i taget; nästa i kön visas när den förra stängs. main.js ger handlingarna (H), så att modulerna inte
// importerar varandra i cirkel. All grafik ritas i sin egen storlek (en bildpunkt överallt, pixelstil.md).
import { g, V, PAL, rect, px, panel, band, knapp, zon, skriv, stycke, textW, wrap, LINE, stapel, pek, zonAntal, klippZoner, bild, prick, cell } from './skarm.js';
import * as GR from './grafik.js';
import { S, spara, ager, niva, rykte, serieOppen, ladaPris, kopLada, hyllPris, kanBygga, byggt, bygg, vitrinPlatser, vitrinLagg, vitrinTa,
  albumAntal, temaAntal, temaPris, gradTid, nivaAv, nivaTak, nivaProcent, kanForbattra, kanNagotForbattras, forbattra, kortVarde, kanGraderas, GRAD_PRIS, harKort, antalAv, dubbletter, saljDubbletter, sidaAntal, sidaKomplett, bastaLeken, LEK_STORLEK, gavaKlar, svitNu, utmanareKlar, nyasteSerie, totaltLager, passNu, passSteg, passKanTa, passTa, passNagotAttTa, PASS_STEG, PASS_POANG, PASS_GRATIS, PASS_BETALT, marknad, hetSerie, dubVarde, dagIndex, harInred, inreda, kanNagotInredas } from './lager.js';
import { SERIE, LADA, PRISNIVA, BYGG, BYGGORDNING, NIVA, NIVAORDNING, nivaKost, INRED, INREDORDNING, KOP, KOPORDNING, GAVOR, UPPLAS, prisFor } from './data.js';
import { KORT, ELEMENT, SALLSYNT, FORMER, ODDS, ANTAL, serieKort, GLANSER, TEMAN, temaKort, TEMA_ODDS, TEMA_START, SERIE_ID, EXP, statsAv } from './kort.js';
import { T, tal, SPRAKLISTA, SPRAK, sprakNamn, bytSprak } from './sprak.js';

export const R = { namn: null, data: null, ko: [], t0: 0, box: null, stanger: null, yttre: 0 };
let H = {};
export const handlingar = (h) => { H = h; };
export function visa(namn, data = {}) {
  if (R.namn) { R.ko.push([namn, data]); return; }
  R.namn = namn; R.data = data; R.t0 = performance.now(); H.ljud?.('open');
  H.visad?.(namn, data);
}
export function ovanpa(namn, data = {}) { if (R.namn) R.ko.unshift([R.namn, R.data]); R.namn = null; visa(namn, data); }
export function stang() {
  const var_ = R.namn, d = R.data;
  // stängningen (rapporten a5): spara rutans bild och krymp den på 0,15 s
  try { if (R.box && g.canvas) { const c = document.createElement('canvas'); c.width = g.canvas.width; c.height = g.canvas.height; c.getContext('2d').drawImage(g.canvas, 0, 0); R.stanger = { c, box: R.box, t0: performance.now() }; } } catch { R.stanger = null; }
  R.namn = null; R.data = null; R.box = null;
  H.stangd?.(var_, d);
  const n = R.ko.shift();
  if (n) visa(n[0], n[1]);
}
export const oppen = () => !!R.namn;
// timmar och minuter
export const timmar = (ms) => { const m = Math.max(0, Math.floor(ms / 60000)); return `${Math.floor(m / 60)} h ${m % 60} min`; };

// ---------- byggstenar ----------
function dimma(a = 0.55) { if (R.yttre) a = Math.max(0, 1 - (1 - a) / (1 - R.yttre)); g.globalAlpha = a; rect(0, 0, V.W, V.H, PAL.plo4); g.globalAlpha = 1; zon('dimma', 0, 0, V.W, V.H, null, { ljud: null }); }
function ram(w, h, titel, o = {}) {
  dimma(o.dimma ?? 0.55);
  w = Math.min(w, V.W - 10); h = Math.min(h, V.H - V.top - V.bot - 20);
  const x = Math.round((V.W - w) / 2), y = Math.max(V.top + 12, Math.round((V.H - h) / 2) + (o.ner || 0));
  zon('ram', x, y, w, h, null, { ljud: null, nyp: 0 });
  R.box = { x: x - 3, y: y - 14, w: w + 6, h: h + 18 };
  panel(x, y, w, h, o.typ || 'papp');
  if (titel) band(V.W / 2, y - 7, titel, o.bandFarg);
  if (o.stang !== false) { knapp('stang', x + w - 19, y - 6, 17, 16, '', () => stang(), { farg: 'ora', ljud: 'close', nyp: 8 }); kryss(x + w - 11, y + 1); }
  return { x, y, w, h, ix: x + 10, iy: y + 16, iw: w - 20 };
}
// betygsetiketten på ett graderat kort (s4): guldbricka med siffran nere till vänster
function betygEtikett(x, y, b) { rect(x + 1, y + 44, 14, 10, PAL.kontur); rect(x + 2, y + 45, 12, 8, b >= 9 ? PAL.gul2 : PAL.gr0); skriv(String(b), x + 8, y + 45, { align: 'c', color: PAL.ink }); }
function kryss(cx, cy) { for (let i = -2; i <= 2; i++) { px(cx + i, cy + i, PAL.vit); px(cx + i, cy - i, PAL.vit); } }
const ink = PAL.ink, ink2 = PAL.ink2;
function rulla(x, y, w, h, total) {
  const d = R.data, max = Math.max(0, total - h);
  d.sy = Math.max(0, Math.min(max, d.sy || 0));
  if (max > 0 && pek.ner && pek.drag && pek.x0 >= x && pek.x0 < x + w && pek.y0 >= y && pek.y0 < y + h) {
    if (d.sy0 == null) d.sy0 = d.sy;
    d.sy = Math.max(0, Math.min(max, d.sy0 - (pek.y - pek.y0))); pek.rullar = true;
  } else if (!pek.ner) d.sy0 = null;
  g.save(); g.beginPath(); g.rect(x - 4, y, w + 8, h); g.clip();
  return { dy: -Math.round(d.sy), fran: zonAntal(), x, y, w, h, max };
}
function rullaSlut(r) {
  g.restore();
  klippZoner(r.fran, r.y, r.y + r.h);
  if (r.max > 0) {
    const d = R.data, lh = Math.max(12, Math.round(r.h * r.h / (r.h + r.max))), ly = r.y + Math.round((r.h - lh) * (d.sy / r.max));
    rect(r.x + r.w + 3, r.y, 2, r.h, PAL.gr2); rect(r.x + r.w + 3, ly, 2, lh, PAL.plo1);
  }
}
function rad(x, y, w, h, markerad = false) { cell(x, y, w, h, markerad ? PAL.gul0 : PAL.gr0, PAL.gr4); }
const mynt = () => GR.ikon('mynt');
const kanKopa = (c) => S.mynt >= c;
// ett nät av 48×64-kort med rullning. o.rita(id, x, y), o.tryck(id)
function kortNat(r, y0, h, lista, o = {}) {
  const kol = Math.max(1, Math.floor((r.iw + 4) / 52)), gap = kol > 1 ? Math.floor((r.iw - kol * 48) / (kol - 1)) : 0;
  const radH = 68, total = Math.ceil(lista.length / kol) * radH;
  const RR = rulla(r.ix, y0, r.iw, h, total);
  lista.forEach((id, i) => {
    const x = r.ix + (i % kol) * (48 + gap), y = y0 + Math.floor(i / kol) * radH + RR.dy;
    if (y > y0 + h || y + 64 < y0) return;
    o.rita(id, x, y);
    if (o.tryck) zon('nat_' + id, x, y, 48, 64, () => o.tryck(id));
  });
  rullaSlut(RR);
}
function guldRam(x, y, w, h, f = PAL.gul2) { rect(x - 1, y - 1, w + 2, 2, f); rect(x - 1, y + h - 1, w + 2, 2, f); rect(x - 1, y, 2, h, f); rect(x + w - 1, y, 2, h, f); }

// rutorna poppar in och ut på 0,15 s (rapporten a5): en ram som växer från mitten i jämna steg om 2 bildpunkter,
// så att pixlarna aldrig skalas. Dimman tonar in utanför.
const POP = 150;
const lugnUt = (a) => 1 - (1 - a) ** 2;
function popKlipp(e) {
  const hw = Math.ceil(V.W / 2 * e / 2) * 2, hh = Math.ceil((V.H / 2) * e / 2) * 2;
  g.beginPath(); g.rect(Math.round(V.W / 2) - hw, Math.round(V.H / 2) - hh, hw * 2, hh * 2); g.clip();
}
export function ritaRuta(t) {
  const nu = performance.now();
  if (!R.namn) {
    const st = R.stanger;
    if (!st) return;
    const a = (nu - st.t0) / POP;
    if (a >= 1) { R.stanger = null; return; }
    const e = 1 - lugnUt(a);
    const sk = g.canvas.width / V.W, b = st.box;
    g.save(); popKlipp(Math.max(0.05, e));
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(st.c, Math.round(b.x * sk), Math.round(b.y * sk), Math.round(b.w * sk), Math.round(b.h * sk), Math.round(b.x * sk), Math.round(b.y * sk), Math.round(b.w * sk), Math.round(b.h * sk));
    g.restore();
    return;
  }
  R.stanger = null;
  const f = RUTA[R.namn];
  if (!f) return;
  const a = (nu - R.t0) / POP;
  if (a >= 1) { f(R.data || {}, t); return; }
  const e = 0.35 + 0.65 * lugnUt(Math.max(0, a));
  R.yttre = 0.55 * lugnUt(Math.max(0, a));
  g.globalAlpha = R.yttre; rect(0, 0, V.W, V.H, PAL.plo4); g.globalAlpha = 1;
  g.save(); popKlipp(e);
  try { f(R.data || {}, t); } finally { g.restore(); R.yttre = 0; }
}

const RUTA = {
  // ===== en hylla: vilken serie och vilket pris =====
  hylla(d) {
    const i = d.i, r = ram(236, 298, i === 3 ? T(KOP.glanshylla.namn) : T(['Shelf {0}', 'Hylla {0}'], i + 1));
    let y = r.iy;
    skriv(T(['Series on this shelf', 'Serie på hyllan']), r.ix, y, { color: ink2 }); y += 11;
    const bw = Math.floor((r.iw - 6) / 4);
    for (let e = 0; e < SERIE_ID.length; e++) {
      const x = r.ix + (e % 4) * (bw + 2), oppnad = serieOppen(e), vald = S.hyllor[i] === e;
      if (e === 4) y += 36;
      knapp('hs_' + e, x, y, bw, 32, '', () => {
        if (!oppnad) return H.saknas?.(T(['Unlocks at reputation {0}', 'Låses upp vid rykte {0}'], SERIE[e].rykte));
        S.hyllor[i] = e; spara(); H.ljud?.('shelf');
      }, { farg: vald ? 'gul' : oppnad ? 'papp' : 'gra' });
      if (oppnad) { const l = GR.lada(e); bild(l, x + Math.floor((bw - l.width) / 2), y + 4); }
      else bild(GR.ikon('las'), x + Math.floor(bw / 2) - 6, y + 9);
    }
    y += 38;
    const e = S.hyllor[i];
    if (e < 0) { stycke(T(['Pick a series for the shelf.', 'Välj en serie till hyllan.']), r.ix, y, r.iw, { color: ink2, align: 'c' }); return; }
    skriv(T(ELEMENT[e].serie), r.ix, y, { color: ink });
    skriv(T(['{0} in stock', '{0} i lager'], S.lager[e]), r.ix + r.iw, y, { align: 'r', color: S.lager[e] ? PAL.filt3 : PAL.ora3 }); y += 14;
    skriv(T(['Price per pack', 'Pris per paket']), r.ix, y, { color: ink2 }); y += 11;
    const pw = Math.floor((r.iw - 4) / 3);
    PRISNIVA.forEach((p, n) => {
      const x = r.ix + n * (pw + 2), vald = S.pris[e] === n;
      knapp('pris_' + n, x, y, pw, 30, '', () => { S.pris[e] = n; spara(); }, { farg: vald ? 'gul' : 'papp' });
      skriv(T(p.namn), x + pw / 2, y + 4, { align: 'c', color: ink });
      skriv(tal(prisFor(e, n)), x + pw / 2, y + 15, { align: 'c', color: PAL.gul4 });
    });
    y += 36;
    stycke(T(['Low price: almost everyone buys. High price: fewer buy, but each sale earns more.', 'Lågt pris: nästan alla köper. Högt pris: färre köper, men varje köp ger mer.']), r.ix, y, r.iw, { color: ink2 });
    const c = ladaPris(e);
    knapp('hylla_lada', r.ix, r.y + r.h - 36, r.iw, 24, T(['Order a box ({0} packs): {1}', 'Beställ en låda ({0} paket): {1}'], LADA, tal(c)), () => { if (kopLada(e)) H.kopteLada?.(e); else H.saknas?.(); }, { farg: kanKopa(c) ? 'gron' : 'gra', ljud: null });
  },

  // ===== grossisten =====
  lager() {
    const r = ram(240, Math.min(V.H - V.top - V.bot - 24, 400), T(['Wholesaler', 'Grossisten']), { bandFarg: PAL.tra3 });
    let y = r.iy;
    // texten överst bara när alla åtta serierna får plats under den
    const intro = T(['A box has {0} packs. Customers buy them from the shelves, and you can open packs yourself.', 'En låda har {0} paket. Kunderna köper dem från hyllorna, och du kan öppna paket själv.'], LADA);
    const odds = wrap(T(['Last card in every pack: Rare {0}%, Shiny {1}%, Legendary {2}%. Packs are bought with coins only.', 'Sista kortet i varje paket: Sällsynt {0} %, Glans {1} %, Legendarisk {2} %. Paket köps bara med mynt.'], 70, 22, 8), r.iw).length * LINE + 12;
    const plats = (yy) => Math.floor((r.y + r.h - yy - odds) / SERIE_ID.length) - 3;
    if (plats(y + wrap(intro, r.iw).length * LINE + 3) >= 25) y += stycke(intro, r.ix, y, r.iw, { color: ink2 }) + 3;
    const h = Math.max(22, Math.min(36, plats(y))), tat = h < 32;
    for (let e = 0; e < SERIE_ID.length; e++) {
      const oppnad = serieOppen(e), c = ladaPris(e);
      rad(r.ix - 2, y, r.iw + 4, h);
      if (oppnad) bild(GR.lada(e), r.ix, y + Math.floor((h - 24) / 2)); else bild(GR.ikon('las'), r.ix + 12, y + Math.floor(h / 2) - 6);
      skriv(T(ELEMENT[e].serie), r.ix + 40, y + 3, { color: oppnad ? ink : PAL.ink3 });
      if (oppnad) {
        // med åtta serier blir raderna låga: lager och hyllpris på samma rad
        if (tat) { const l = T(['In stock: {0}', 'I lager: {0}'], S.lager[e]); skriv(l, r.ix + 40, y + 13, { color: ink2 }); skriv(tal(hyllPris(e)), r.ix + 44 + textW(l), y + 13, { color: PAL.gul4 }); }
        else {
          skriv(T(['In stock: {0}', 'I lager: {0}'], S.lager[e]), r.ix + 40, y + 13, { color: ink2 });
          skriv(T(['Shelf price {0}', 'Hyllpris {0}'], tal(hyllPris(e))), r.ix + 40, y + 23, { color: PAL.gul4 });
        }
        knapp('lada_' + e, r.ix + r.iw - 62, y + Math.floor((h - 20) / 2), 62, 20, tal(c), () => { if (kopLada(e)) H.kopteLada?.(e); else H.saknas?.(); }, { farg: kanKopa(c) ? 'gron' : 'gra', ikon: mynt(), ljud: null });
      } else skriv(T(['Reputation {0}', 'Rykte {0}'], SERIE[e].rykte), r.ix + 40, y + 14, { color: PAL.ora3 });
      y += h + 3;
    }
    stycke(T(['Last card in every pack: Rare {0}%, Shiny {1}%, Legendary {2}%. Packs are bought with coins only.', 'Sista kortet i varje paket: Sällsynt {0} %, Glans {1} %, Legendarisk {2} %. Paket köps bara med mynt.'], Math.round(ODDS.sallsynt * 100), Math.round(ODDS.glans * 100), Math.round(ODDS.legend * 100)), r.ix, y + 2, r.iw, { color: PAL.gr4, align: 'c' });
  },

  // ===== välj vilket paket som öppnas =====
  oppnaVal() {
    const serier = SERIE_ID.filter((e) => S.lager[e] > 0);
    const r = ram(220, 64 + Math.max(1, serier.length) * 34, T(['Open a pack', 'Öppna ett paket']));
    let y = r.iy;
    if (!serier.length) {
      stycke(T(['No packs in stock. Order a box from the wholesaler.', 'Inga paket i lagret. Beställ en låda hos grossisten.']), r.ix, y, r.iw, { color: ink2, align: 'c' });
      knapp('till_lager', r.ix, r.y + r.h - 34, r.iw, 22, T(['Wholesaler', 'Grossisten']), () => { stang(); visa('lager'); }, { farg: 'gron' });
      return;
    }
    for (const e of serier) {
      knapp('oppna_' + e, r.ix, y, r.iw, 30, '', () => { stang(); H.oppnaPaket?.(e); }, { farg: 'papp', ljud: null });
      bild(GR.lada(e), r.ix + 4, y + 3);
      skriv(T(ELEMENT[e].serie), r.ix + 46, y + 5, { color: ink });
      skriv(T(['{0} left', '{0} kvar'], S.lager[e]), r.ix + 46, y + 15, { color: ink2 });
      y += 34;
    }
  },

  // ===== månadens glansserie (rapporten s2) =====
  handelse(d, t) {
    const Hh = H.handelse, h = Hh.nu(), tm = TEMAN[h.m], u = Hh.uppdragNu();
    const r = ram(240, 348, T(tm.namn), { bandFarg: tm.ramp[3] });
    const dagar = Math.ceil(h.kvar / 864e5);
    let y = r.iy;
    y += stycke(T(['A glittering series for a limited time. It ends in {0}.', 'En glittrande serie under begränsad tid. Den slutar om {0}.'], dagar > 1 ? T(['{0} days', '{0} dagar'], dagar) : timmar(h.kvar)), r.ix, y, r.iw, { color: ink, align: 'c' }) + 4;
    // tre av korten: det legendariska i mitten
    const visa3 = [TEMA_START + h.m * 15 + ((tm.e + 2) % 5) * 3 + 2, TEMA_START + h.m * 15 + tm.e * 3 + 2, TEMA_START + h.m * 15 + ((tm.e + 4) % 5) * 3 + 2];
    visa3.forEach((id, i) => { const x = Math.round(V.W / 2 - 78 + i * 54); bild(GR.kortBild(id), x, y + (i === 1 ? 0 : 4)); GR.svep(g, x, y + (i === 1 ? 0 : 4), t + i * 0.4); });
    y += 72;
    skriv(T(['Album {0}/{1}', 'Album {0}/{1}'], temaAntal(h.m), 15), r.ix, y, { color: ink });
    skriv(T(['Page reward {0}', 'Sidans pris {0}'], tal(10000)), r.ix + r.iw, y, { align: 'r', color: S.sidor['t' + h.m] ? PAL.filt3 : ink2 });
    y += 14;
    const rad = (text, id, knappText, gor, o) => {
      cell(r.ix - 2, y, r.iw + 4, 28, PAL.gr0, PAL.gr4);
      stycke(text, r.ix + 2, y + (wrap(text, r.iw - 84).length > 1 ? 3 : 8), r.iw - 84, { color: ink });
      knapp(id, r.ix + r.iw - 76, y + 3, 76, 20, knappText, gor, o);
      y += 30;
    };
    const gk = Hh.gavaKlar();
    rad(T(['Daily gift: a free Glimmer pack', 'Dagens gåva: ett gratis glanspaket']), 'h_gava', gk ? T(['Take it', 'Ta den']) : T(['Tomorrow', 'I morgon']), () => Hh.gava(), { farg: gk ? 'ora' : 'gra', av: !gk, ljud: null });
    const ukl = u.gjort >= u.mal && !u.tagen;
    rad(T(['Daily task: sell {0} packs ({1}/{0})', 'Dagens uppdrag: sälj {0} paket ({1}/{0})'], u.mal, u.gjort), 'h_uppdrag', u.tagen ? T(['Done ✓', 'Klar ✓']) : T(['Claim', 'Hämta']), () => Hh.uppdrag(), { farg: ukl ? 'gron' : 'gra', av: !ukl, ljud: null });
    // säsongspasset (p7)
    { const kan = passNagotAttTa(); rad(T(['Season pass: step {0}/{1}', 'Säsongspasset: steg {0}/{1}'], passSteg(), PASS_STEG), 'h_pass', kan ? T(['Claim', 'Hämta']) : T(['Open', 'Öppna']), () => ovanpa('pass'), { farg: kan ? 'gron' : 'papp' }); if (kan) prick(r.ix + r.iw - 4, y - 28); }
    rad(T(['Buy a Glimmer pack', 'Köp ett glanspaket']), 'h_kop', tal(temaPris()), () => Hh.kop(), { farg: S.mynt >= temaPris() ? 'gron' : 'gra', ikon: mynt(), ljud: null });
    stycke(T(['Last card: Shiny {0}% · Legendary {1}%', 'Sista kortet: Glans {0} % · Legendarisk {1} %'], Math.round((1 - TEMA_ODDS.legend) * 100), Math.round(TEMA_ODDS.legend * 100)), r.ix, y, r.iw, { color: ink2, align: 'c' });
    const n = S.handelse.paket | 0;
    knapp('h_oppna', r.ix, r.y + r.h - 32, r.iw, 24, n > 0 ? T(['Open a Glimmer pack ({0})', 'Öppna ett glanspaket ({0})'], n) : T(['No Glimmer packs yet', 'Inga glanspaket än']), () => { if (n > 0) Hh.oppna(); }, { farg: n > 0 ? 'gul' : 'gra', av: !n, ljud: null });
  },

  // ===== säsongspasset (rapporten p7, grundregel 14) =====
  pass(d) {
    const p = passNu(), visaPass = p.betalt || !H.synligt || H.synligt('pass');   // utan passpåret tills köpet är godkänt
    const steg = passSteg(), hm = H.handelse.nu().m, tm = TEMAN[hm];
    const intro = T(['Open packs and win duels to climb. Points: pack 1, Glimmer pack 2, duel win 3. Starts over every month.', 'Öppna paket och vinn dueller för att klättra. Poäng: paket 1, glanspaket 2, vunnen duell 3. Börjar om varje månad.']);
    const iw0 = Math.min(240, V.W - 10) - 20, behov = 14 + wrap(intro, iw0).length * LINE + 4 + 22 + 11 + PASS_STEG * 24 + (p.betalt || !visaPass ? 10 : 40);
    const r = ram(240, behov, T(['Season pass', 'Säsongspasset']), { bandFarg: tm.ramp[3] });
    let y = r.iy;
    y += stycke(intro, r.ix, y, r.iw, { color: ink2 }) + 4;
    // mätaren
    const mw = r.iw, f = Math.min(1, p.p / (PASS_STEG * PASS_POANG));
    rect(r.ix, y, mw, 8, PAL.kontur); rect(r.ix + 1, y + 1, mw - 2, 6, PAL.gr1); rect(r.ix + 1, y + 1, Math.round((mw - 2) * f), 6, PAL.gul3);
    skriv(T(['{0} points', '{0} poäng'], p.p), r.ix + r.iw, y + 10, { align: 'r', color: ink2 });
    y += 22;
    const kol = visaPass ? Math.floor((r.iw - 24) / 2) : r.iw - 22, xg = r.ix + 22, xb = xg + kol + 2;
    skriv(T(['Free', 'Gratis']), xg + kol / 2, y, { align: 'c', color: ink });
    if (visaPass) skriv(T(['Pass', 'Pass']), xb + kol / 2, y, { align: 'c', color: PAL.ora3 });
    y += 11;
    const text = (b) => (b.mynt ? tal(b.mynt) : b.paket ? T(['{0} pack(s)', '{0} paket'], b.paket) : b.tema ? T(['{0} Glimmer', '{0} glans'], b.tema) : T(['Legendary card', 'Legendariskt kort']));
    const radH = 24, total = PASS_STEG * radH;
    const nedre = p.betalt || !visaPass ? r.y + r.h - 10 : r.y + r.h - 40;
    const RR = rulla(r.ix - 2, y, r.iw + 4, nedre - y, total);
    let yy = y + RR.dy;
    for (let i = 0; i < PASS_STEG; i++) {
      const nadd = i < steg;
      rect(r.ix - 2, yy, r.iw + 4, radH - 2, nadd ? PAL.gul0 : PAL.gr0);
      skriv(String(i + 1), r.ix + 8, yy + 7, { align: 'c', color: nadd ? PAL.gul4 : ink2 });
      for (const [spar, x, lista] of [['g', xg, PASS_GRATIS], ['b', xb, PASS_BETALT]]) {
        if (spar === 'b' && !visaPass) continue;
        const tagen = p[spar].includes(i), kan = passKanTa(spar, i), las = spar === 'b' && !p.betalt;
        const etikett = tagen ? '✓ ' + text(lista[i]) : text(lista[i]);
        knapp(`pass_${spar}${i}`, x, yy + 1, kol, radH - 4, etikett, () => { const ut = passTa(spar, i); if (ut) H.passTagen?.(ut); else if (las) H.kop?.('pass'); },
          { farg: kan ? (spar === 'b' ? 'ora' : 'gron') : tagen ? 'gra' : 'papp', av: tagen || (!kan && !las), ikon: las && !tagen ? GR.ikon('las') : null, ljud: null });
      }
      yy += radH;
    }
    rullaSlut(RR);
    if (!p.betalt && visaPass) knapp('pass_kop', r.ix, r.y + r.h - 34, r.iw, 24, T(['Unlock the pass track: {0}', 'Lås upp passpåret: {0}'], H.pris?.('pass') || KOP.pass.usd), () => H.kop?.('pass'), { farg: 'ora', ljud: null });
  },

  // ===== albumet =====
  album(d, t) {
    const r = ram(Math.min(V.W - 8, 250), V.H - V.top - V.bot - 30, T(['Album {0}/{1}', 'Album {0}/{1}'], albumAntal(), ANTAL), { bandFarg: PAL.plo2 });
    const e = d.e ?? 0, hm = H.handelse.nu().m, N = SERIE_ID.length;
    // flikarna: en per serie (sjätte = Stjärnfallet, sjunde och åttonde = Kristall och Korall) och sist månadens
    // glansserie (s2), som har e = 't'. Två rader, så att siffrorna får plats.
    const tw = Math.floor((r.iw - 8) / 5), fx = (n) => r.ix + (n % 5) * (tw + 2), fy = (n) => r.iy - 4 + Math.floor(n / 5) * 22;
    { const x = fx(N), yy = fy(N), vald = e === 't'; knapp('flik_t', x, yy, tw, 20, '', () => { d.e = 't'; d.sy = 0; }, { farg: vald ? 'gul' : 'papp' }); bild(GR.temaIkon(hm), x + 3, yy + 5); skriv(`${temaAntal(hm)}`, x + tw - 4, yy + 5, { align: 'r', color: temaAntal(hm) === 15 ? PAL.filt3 : ink2 }); }
    for (let i = 0; i < N; i++) {
      const x = fx(i), yy = fy(i), vald = i === e, komplett = sidaKomplett(i);
      knapp('flik_' + i, x, yy, tw, 20, '', () => { d.e = i; d.sy = 0; }, { farg: vald ? 'gul' : 'papp' });
      bild(GR.elementIkon(i), x + 4, yy + 6);
      skriv(`${sidaAntal(i)}`, x + tw - 4, yy + 5, { align: 'r', color: komplett ? PAL.filt3 : ink2 });
    }
    let y = r.iy + 22 + Math.floor(N / 5) * 22;
    if (e === 't') {
      const klar = temaAntal(hm) === 15;
      skriv(T(TEMAN[hm].namn) + (klar ? ' ✓' : ''), r.ix, y, { color: klar ? PAL.gul4 : ink });
      skriv(T(['Page reward {0}', 'Sidans pris {0}'], tal(10000)), r.ix + r.iw, y, { align: 'r', color: S.sidor['t' + hm] ? PAL.filt3 : ink2 });
    } else {
      skriv(T(ELEMENT[e].serie) + (sidaKomplett(e) ? ' ✓' : ''), r.ix, y, { color: sidaKomplett(e) ? PAL.gul4 : ink });
      skriv(T(['Page reward {0}', 'Sidans pris {0}'], tal(e === EXP ? 25000 : 2000 * (e + 1))), r.ix + r.iw, y, { align: 'r', color: S.sidor[e] ? PAL.filt3 : ink2 });
      // marknaden i dag (s7): procent av det vanliga värdet och pil mot i går
      const m = marknad(e), ig = marknad(e, dagIndex() - 1), het = hetSerie() === e;
      y += 11;
      const pil = m > ig ? '▲' : m < ig ? '▼' : '';
      skriv(het ? T(['HOT today! Cards worth {0}%', 'HET i dag! Korten värda {0} %'], Math.round(m * 100)) : T(['Market today: {0}%', 'Marknaden i dag: {0} %'], Math.round(m * 100)) + (pil ? ' ' + pil : ''), r.ix, y, { color: het ? PAL.ora3 : m >= 1 ? PAL.filt3 : ink2 });
    }
    y += 12;
    const lista = (e === 't' ? temaKort(hm) : serieKort(e)).map((c) => c.id);
    const tips = ager('samlarparm') || ager('butiksagare');
    kortNat(r, y, r.y + r.h - y - 10, lista, {
      rita: (id, x, yy) => {
        if (harKort(id)) {
          bild(GR.kortBild(id), x, yy);
          const n = antalAv(id);
          if (!n) { g.globalAlpha = 0.55; rect(x, yy, 48, 64, PAL.gr1); g.globalAlpha = 1; skriv('0', x + 41, yy - 1, { align: 'c', color: PAL.ora3 }); return; }
          if (GLANSER(KORT[id].sallsynt)) GR.svep(g, x, yy, t);
          if (S.betyg[id]) betygEtikett(x, yy, S.betyg[id]);
          if (n > 1) { rect(x + 33, yy - 2, 16, 10, PAL.kontur); rect(x + 34, yy - 1, 14, 8, PAL.plo1); skriv('×' + n, x + 41, yy - 1, { align: 'c', color: PAL.vit }); }
        } else {
          bild(GR.silhuett(id), x, yy);
          if (tips) { const s = SALLSYNT[KORT[id].sallsynt]; rect(x + 3, yy + 51, 42, 10, PAL.plo4); skriv(T(s.namn).slice(0, 9), x + 24, yy + 52, { align: 'c', color: s.farg }); }
        }
      },
      tryck: (id) => { if (harKort(id)) ovanpa('kort', { id }); },
    });
  },
  kort(d, t) {
    const c = KORT[d.id], sa = SALLSYNT[c.sallsynt], f = FORMER[c.form];
    const glans = GLANSER(c.sallsynt) && antalAv(c.id) > 0;
    const r = ram(236, glans ? 286 : 258, c.namn);
    bild(GR.kortBild(c.id), r.ix, r.iy);
    if (GLANSER(c.sallsynt)) GR.svep(g, r.ix, r.iy, t);
    if (S.betyg[c.id]) betygEtikett(r.ix, r.iy, S.betyg[c.id]);
    let y = r.iy;
    const x = r.ix + 56, w = r.iw - 56;
    skriv(T(sa.namn), x, y, { color: sa.farg }); y += 11;
    skriv(T(ELEMENT[c.e].namn), x, y, { color: ink2 }); y += 11;
    { const st = statsAv(c.id); skriv(T(['Cost {0} · Attack {1} · Life {2}', 'Kostar {0} · Anfall {1} · Liv {2}'], c.kost, st.atk, st.liv), x, y, { color: ink }); y += 11; }
    skriv(T(f.namn), x, y, { color: PAL.plo1 }); y += 10;
    y += stycke(T(f.text), x, y, w, { color: ink2 }) + 2;
    y = Math.max(y, r.iy + 70);
    stycke((S.betyg[c.id] ? T(['Grade {0}/10. ', 'Betyg {0}/10. '], S.betyg[c.id]) : '') + T(['Value about {0} coins · You have {1}', 'Värde runt {0} mynt · Du har {1}'], tal(kortVarde(c.id)), antalAv(c.id)), r.ix, y, r.iw, { color: ink2 });
    y += 24;
    if (antalAv(c.id) <= 0) { stycke(T(['You sold this card. Find it again in a pack!', 'Du har sålt det här kortet. Hitta det igen i ett paket!']), r.ix, y + 4, r.iw, { color: PAL.ora3, align: 'c' }); return; }
    const iLek = S.lek.includes(c.id);
    knapp('k_lek', r.ix, y, r.iw, 22, iLek ? T(['In your deck ✓ (remove)', 'I leken ✓ (ta bort)']) : T(['Add to deck', 'Lägg i leken']), () => {
      if (iLek) S.lek = S.lek.filter((x2) => x2 !== c.id); else if (S.lek.length < LEK_STORLEK) S.lek.push(c.id); else H.saknas?.(T(['The deck is full (8 cards).', 'Leken är full (8 kort).']));
      spara();
    }, { farg: iLek ? 'gul' : 'papp' });
    y += 26;
    const ledig = S.vitrin.slice(0, vitrinPlatser()).findIndex((v) => !v), iVitrin = S.vitrin.filter((v) => v && v.id === c.id).length;
    const kan = ledig >= 0 && antalAv(c.id) - iVitrin > 0;
    knapp('k_vitrin', r.ix, y, r.iw, 22, T(['Put in the display case', 'Sätt i vitrinen']), () => { if (vitrinLagg(ledig, c.id)) { H.ljud?.('place'); stang(); H.toast?.(T(['In the display case. Collectors will bid.', 'I vitrinen. Samlare kommer att bjuda.'])); } }, { farg: kan ? 'gron' : 'gra', av: !kan });
    y += 26;
    if (!kan) { stycke(ledig < 0 ? T(['The display case is full.', 'Vitrinen är full.']) : T(['That copy is already in the case.', 'Det exet ligger redan i vitrinen.']), r.ix, y, r.iw, { color: PAL.gr4, align: 'c' }); }
    // gradering (s4): glans- och legendariska kort
    if (glans) {
      const gy = r.y + r.h - 30, gr = S.gradering;
      if (gr && gr.id === c.id) skriv(T(['At the grader: {0} left', 'Hos graderaren: {0} kvar'], timmar(gr.klar - Date.now())), V.W / 2, gy + 6, { align: 'c', color: PAL.plo1 });
      else if (S.betyg[c.id]) skriv(T(['Graded: {0}/10', 'Graderat: {0}/10'], S.betyg[c.id]), V.W / 2, gy + 6, { align: 'c', color: PAL.gul4 });
      else if (gr) skriv(T(['Another card is at the grader.', 'Ett annat kort är hos graderaren.']), V.W / 2, gy + 6, { align: 'c', color: PAL.gr4 });
      else knapp('k_gradera', r.ix, gy, r.iw, 22, byggt('express') ? T(['Send for grading ({1} min): {0}', 'Skicka på gradering ({1} min): {0}'], GRAD_PRIS, gradTid() / 60e3) : T(['Send for grading (1 h): {0}', 'Skicka på gradering (1 h): {0}'], GRAD_PRIS), () => H.gradera?.(c.id), { farg: S.mynt >= GRAD_PRIS ? 'bla' : 'gra', ljud: null });
    }
  },
  // ===== graderingen är klar (s4) =====
  graderat(d, t) {
    const c = KORT[d.id];
    const r = ram(220, 230, T(['Grading done!', 'Graderingen är klar!']), { bandFarg: PAL.gul3 });
    const x = Math.round(V.W / 2 - 30), y = r.iy;
    // plastfodral med etikett
    rect(x, y, 60, 92, PAL.kontur); rect(x + 1, y + 1, 58, 90, '#d8e4ee'); rect(x + 3, y + 3, 54, 18, '#fff8ec');
    skriv('TCG GRADE', x + 30, y + 5, { align: 'c', color: ink2 });
    skriv(String(d.b), x + 30, y + 12, { align: 'c', color: d.b >= 9 ? PAL.gul4 : ink });
    bild(GR.kortBild(c.id), x + 6, y + 24); GR.svep(g, x + 6, y + 24, t);
    stycke(T(['{0} got grade {1}! It is now worth about {2} coins.', '{0} fick betyget {1}! Det är nu värt runt {2} mynt.'], c.namn, d.b, tal(kortVarde(c.id))), r.ix, y + 98, r.iw, { color: ink, align: 'c' });
    knapp('graderat_ok', r.ix + 20, r.y + r.h - 32, r.iw - 40, 24, T(['Great!', 'Toppen!']), () => stang(), { farg: 'gul' });
  },

  // ===== fredagsturneringen (rapporten s5): schemat med semifinaler och final =====
  turnering() {
    const ti = H.turInfo?.() || {}, tu = ti.tu;
    const r = ram(236, 224, T(['Friday Tournament', 'Fredagsturneringen']), { bandFarg: PAL.ora3 });
    let y = r.iy;
    y += stycke(T(['Four players, a semifinal and a final. The winner gets a trophy on the wall.', 'Fyra spelare, en semifinal och en final. Vinnaren får en pokal på väggen.']), r.ix, y, r.iw, { color: ink }) + 6;
    if (!tu) {
      stycke(T(['Opens on Friday at 17:00.', 'Öppnar på fredag kl. 17.']), r.ix, y + 30, r.iw, { color: ink2, align: 'c' });
      return;
    }
    const du = T(['You', 'Du']), m = ti.mot, ute = tu.ut === 'ute', s1 = tu.steg >= 1 || ute, s2 = s1;
    const fin = tu.ut === 'guld' ? 0 : tu.ut === 'silver' ? 1 : -1;
    const bw = 92, bh = 13, lx = r.ix, rx = r.ix + r.iw - bw;
    // en plats i schemat: namnet, gult för vinnaren och grått för den som är ute
    const plats = (x, yy, namn, lage, jag) => {
      cell(x, yy, bw, bh, lage === 'vann' ? PAL.gul2 : lage === 'ute' ? '#d6c8b8' : '#fff8ec');
      skriv(namn, x + 4, yy + 3, { color: lage === 'ute' ? ink2 : jag ? PAL.filt3 : ink });
      if (lage === 'vann') skriv('✓', x + bw - 9, yy + 3, { color: PAL.gul4 });
    };
    const lag = (avgjord, vann) => (avgjord ? (vann ? 'vann' : 'ute') : '');
    skriv(T(['Semifinals', 'Semifinaler']), lx, y, { color: ink2 }); skriv(T(['Final', 'Final']), rx, y, { color: ink2 });
    y += 10;
    const y1 = y, y2 = y + 46, yf = y + 23;
    plats(lx, y1, du, lag(s1, !ute), true); plats(lx, y1 + bh + 1, m[0].namn, lag(s1, ute));
    plats(lx, y2, m[1].namn, lag(s2, tu.andra === tu.mot[1])); plats(lx, y2 + bh + 1, m[2].namn, lag(s2, tu.andra === tu.mot[2]));
    // linjerna fram till finalen
    const mx = lx + bw + 6;
    rect(lx + bw, y1 + bh, 6, 1, PAL.kontur); rect(lx + bw, y2 + bh, 6, 1, PAL.kontur);
    rect(mx, y1 + bh, 1, y2 - y1 + 1, PAL.kontur); rect(mx, yf + bh, rx - mx, 1, PAL.kontur);
    plats(rx, yf, s1 && !ute ? du : '?', fin < 0 ? '' : fin === 0 ? 'vann' : 'ute', true);
    plats(rx, yf + bh + 1, s2 ? ti.andra.namn : '?', fin < 0 ? '' : fin === 1 ? 'vann' : 'ute');
    // pokalen
    const px0 = rx + bw / 2 - 5, py0 = yf - 16;
    if (fin === 0 || ti.pokaler) bild(GR.ikon('topp'), px0 - 1, py0);
    y = y2 + 2 * bh + 10;
    const text = ti.klar ? T(['You are tonight\'s champion!', 'Du är kvällens mästare!'])
      : tu.ut === 'silver' ? T(['Silver this time. Try again!', 'Silver den här gången. Försök igen!'])
      : ute ? T(['Out in the semifinal. Try again!', 'Ute i semifinalen. Försök igen!'])
      : tu.steg === 1 ? T(['You are in the final against {0}!', 'Du är i finalen mot {0}!'], ti.andra.namn)
      : T(['Semifinal against {0}.', 'Semifinal mot {0}.'], m[0].namn);
    y += stycke(text, r.ix, y, r.iw, { color: ink, align: 'c' }) + 2;
    skriv(T(['Prize: a box + {0} + trophy', 'Pris: en låda + {0} + pokal'], tal(ti.mynt)), V.W / 2, y, { align: 'c', color: PAL.gul4 });
    y += 10;
    if (ti.pokaler) skriv(T(['Trophies on the wall: {0}', 'Pokaler på väggen: {0}'], ti.pokaler), V.W / 2, y, { align: 'c', color: ink2 });
    const etikett = ti.klar ? T(['Champion ✓', 'Mästare ✓']) : tu.ut ? T(['New tournament', 'Ny turnering']) : tu.steg === 1 ? T(['Play the final', 'Spela finalen']) : T(['Play the semifinal', 'Spela semifinalen']);
    knapp('tur_spela', r.ix + 20, r.y + r.h - 32, r.iw - 40, 24, etikett, () => { R.ko = R.ko.filter((k) => k[0] !== 'duell'); stang(); H.duell?.('kvall'); }, { farg: ti.klar ? 'gra' : 'ora', av: ti.klar, ljud: 'shuffle' });
  },

  // ===== vitrinen =====
  vitrin() {
    const n = vitrinPlatser();
    const r = ram(236, 96 + n * 32 + 30, T(['Display case', 'Vitrinen']), { bandFarg: PAL.bla3 });
    let y = r.iy;
    y += stycke(T(['Collectors come in and bid on the cards here. Shiny cards fetch the best prices.', 'Samlare kommer in och bjuder på korten här. Glänsande kort ger bäst pris.']), r.ix, y, r.iw, { color: ink2 }) + 4;
    for (let i = 0; i < n; i++) {
      const v = S.vitrin[i];
      rad(r.ix - 2, y, r.iw + 4, 28);
      if (v) {
        const c = KORT[v.id];
        rect(r.ix, y + 1, 42, 26, PAL.kontur); g.drawImage(GR.landskap(v.id), 0, 6, 40, 24, r.ix + 1, y + 2, 40, 24); { const vb = GR.varelse(v.id), hh = Math.min(24, vb.height); g.drawImage(vb, 0, 0, vb.width, hh, r.ix + 21 - (vb.width >> 1), y + 26 - hh, vb.width, hh); }
        skriv(c.namn, r.ix + 52, y + 4, { color: ink });
        skriv(T(['Value about {0}', 'Värde runt {0}'], tal(c.varde)), r.ix + 52, y + 15, { color: SALLSYNT[c.sallsynt].farg });
        knapp('vt_' + i, r.ix + r.iw - 44, y + 4, 44, 18, T(['Take', 'Ta ut']), () => vitrinTa(i), { farg: 'papp' });
      } else {
        skriv(T(['Empty slot', 'Tom plats']), r.ix + 6, y + 10, { color: PAL.gr4 });
        knapp('vl_' + i, r.ix + r.iw - 64, y + 4, 64, 18, T(['Pick card', 'Välj kort']), () => ovanpa('valjKort', { plats: i }), { farg: 'gron' });
      }
      y += 32;
    }
    const dub = dubbletter(), antal = dub.reduce((a, x) => a + x.n, 0), summa = dub.reduce((a, x) => a + dubVarde(x.id) * x.n, 0);
    knapp('salj_dub', r.ix, r.y + r.h - 34, r.iw, 22, antal ? T(['Sell {0} duplicates: {1}', 'Sälj {0} dubbletter: {1}'], antal, tal(summa)) : T(['No duplicates to sell', 'Inga dubbletter att sälja']), () => { if (!antal) return; H.saltDub?.(saljDubbletter()); }, { farg: antal ? 'gul' : 'gra', av: !antal, ljud: null });
  },
  valjKort(d) {
    const r = ram(Math.min(V.W - 8, 250), V.H - V.top - V.bot - 34, T(['Pick a card', 'Välj ett kort']));
    const lista = Object.keys(S.kort).map(Number).filter((id) => antalAv(id) - S.vitrin.filter((v) => v && v.id === id).length > 0).sort((a, b) => KORT[b].varde - KORT[a].varde);
    if (!lista.length) { stycke(T(['No free cards. Open some packs!', 'Inga lediga kort. Öppna några paket!']), r.ix, r.iy, r.iw, { color: ink2, align: 'c' }); return; }
    kortNat(r, r.iy, r.h - 28, lista, {
      rita: (id, x, y) => bild(GR.kortBild(id), x, y),
      tryck: (id) => { if (vitrinLagg(d.plats, id)) { H.ljud?.('place'); stang(); } },
    });
  },

  // ===== en samlare bjuder =====
  bud(d, t) {
    const k = d.k, b = k.bud, c = KORT[b.id];
    const r = ram(226, 240, T(['A collector\'s offer', 'En samlare bjuder']), { stang: false, bandFarg: PAL.gul3 });
    bild(GR.kortBild(c.id), V.W / 2 - 24, r.iy);
    if (GLANSER(c.sallsynt)) GR.svep(g, V.W / 2 - 24, r.iy, t);
    let y = r.iy + 68;
    y += stycke(T(['"I\'ll give you {0} coins for {1}!"', '«Jag ger dig {0} mynt för {1}!»'], tal(b.summa), c.namn), r.ix, y, r.iw, { color: ink, align: 'c' }) + 2;
    const over = b.summa > kortVarde(c.id) * 1.15, under = b.summa < kortVarde(c.id) * 0.95;
    skriv(T(['Usual value: about {0}', 'Brukar vara värt runt {0}'], tal(kortVarde(c.id))), V.W / 2, y, { align: 'c', color: over ? PAL.filt3 : under ? PAL.ora3 : ink2 });
    if (d.krok) stycke(T(['Sell it, or keep it for your album and your deck?', 'Sälja det, eller behålla det till albumet och leken?']), r.ix, y + 12, r.iw, { color: ink2, align: 'c' });
    const bw = Math.floor(r.iw / 2) - 2;
    knapp('bud_salj', r.ix, r.y + r.h - 34, bw, 24, T(['Sell', 'Sälj']), () => { stang(); H.budSvar?.(k, true); }, { farg: 'gul', ljud: null });
    knapp('bud_nej', r.ix + bw + 4, r.y + r.h - 34, bw, 24, T(['Keep', 'Behåll']), () => { stang(); H.budSvar?.(k, false); }, { farg: 'papp' });
  },

  // ===== duellerna =====
  duell() {
    const r = ram(236, 306, T(['Duels', 'Dueller']), { bandFarg: PAL.filt3 });
    let y = r.iy;
    const val = H.duellVal?.() || {};
    const st = val.stamkund;
    rad(r.ix - 2, y, r.iw + 4, 52);
    if (st) {
      bild(st.figur, r.ix - 3, y + 2);
      skriv(T(['{0} at the table', '{0} vid bordet'], st.namn), r.ix + 22, y + 4, { color: ink });
      skriv(T(['Plays {0}', 'Spelar {0}'], T(ELEMENT[st.e].namn)), r.ix + 22, y + 15, { color: ink2 });
      skriv(st.beloning, r.ix + 22, y + 26, { color: PAL.gul4 });
    }
    knapp('duell_stam', r.ix + r.iw - 70, y + 29, 70, 20, T(['Challenge', 'Utmana']), () => { stang(); H.duell?.('stamkund'); }, { farg: 'gul', ljud: 'shuffle' });
    y += 56;
    const ut = val.utmanare;
    rad(r.ix - 2, y, r.iw + 4, 52);
    if (!ut || ut.las) {
      bild(GR.ikon('las'), r.ix + 4, y + 8);
      skriv(T(['Daily challenger', 'Dagens utmanare']), r.ix + 22, y + 4, { color: PAL.ink3 });
      skriv(T(['Unlocks at reputation {0}', 'Låses upp vid rykte {0}'], 2), r.ix + 22, y + 15, { color: PAL.ora3 });
    } else {
      bild(ut.figur, r.ix - 3, y + 2);
      skriv(T(['Challenger: {0}', 'Utmanare: {0}'], ut.namn), r.ix + 22, y + 4, { color: ink });
      skriv(ut.tema, r.ix + 22, y + 15, { color: ink2 });
      skriv(T(['Prize: pack + {0}', 'Pris: paket + {0}'], tal(ut.mynt)), r.ix + 22, y + 26, { color: PAL.gul4 });
      const klar = utmanareKlar();
      knapp('duell_utm', r.ix + r.iw - 70, y + 29, 70, 20, klar ? T(['Done ✓', 'Klar ✓']) : T(['Duel', 'Duellera']), () => { stang(); H.duell?.('utmanare'); }, { farg: klar ? 'gra' : 'bla', av: klar, ljud: 'shuffle' });
    }
    y += 56;
    const kv = val.kvall || {};
    rad(r.ix - 2, y, r.iw + 4, 52, kv.oppen);
    bild(GR.ikon('topp'), r.ix + 4, y + 8);
    skriv(T(['Friday Tournament', 'Fredagsturneringen']), r.ix + 22, y + 4, { color: ink });
    skriv(kv.oppen ? T(['Open! Semifinal and final.', 'Öppen! Semifinal och final.']) : T(['Opens in {0}', 'Öppnar om {0}'], kv.om || ''), r.ix + 22, y + 15, { color: kv.oppen ? PAL.filt3 : ink2 });
    skriv(T(['Prize: a box + {0}', 'Pris: en låda + {0}'], tal(kv.mynt || 0)), r.ix + 22, y + 26, { color: PAL.gul4 });
    if (kv.oppen) knapp('duell_kvall', r.ix + r.iw - 70, y + 29, 70, 20, kv.klar ? T(['Done ✓', 'Klar ✓']) : T(['Schedule', 'Schema']), () => ovanpa('turnering'), { farg: kv.klar ? 'gra' : 'ora' });
    y += 58;
    const hw = Math.floor(r.iw / 2) - 2;
    knapp('duell_lek', r.ix, y, hw, 22, T(['Deck ({0})', 'Lek ({0})'], S.lek.length), () => ovanpa('lek'), { farg: 'papp', ikon: GR.ikon('lek') });
    knapp('duell_hur', r.ix + hw + 4, y, hw, 22, T(['How to duel', 'Så duellerar man']), () => ovanpa('regler'), { farg: 'papp' });
    y += 26;
    stycke(T(['Opponents match your reputation. Money never makes a card stronger.', 'Motståndarna matchar ditt rykte. Pengar gör aldrig ett kort starkare.']), r.ix, y, r.iw, { color: PAL.gr4, align: 'c' });
  },
  lek() {
    const r = ram(Math.min(V.W - 8, 250), V.H - V.top - V.bot - 30, T(['Deck {0}/{1}', 'Lek {0}/{1}'], S.lek.length, LEK_STORLEK), { bandFarg: PAL.filt3 });
    knapp('basta_lek', r.ix, r.iy - 4, r.iw, 20, T(['Build the best deck for me', 'Bygg den bästa leken åt mig']), () => { bastaLeken(); H.ljud?.('shuffle'); }, { farg: 'gul' });
    const y = r.iy + 20;
    const hy = stycke(T(['Tap a card to add or remove it. Gold border = in the deck.', 'Tryck på ett kort för att lägga till eller ta bort. Guldkant = i leken.']), r.ix, y, r.iw, { color: ink2, align: 'c' });
    const lista = Object.keys(S.kort).map(Number).filter((id) => antalAv(id) > 0).sort((a, b) => (S.lek.includes(b) - S.lek.includes(a)) || KORT[b].kraft - KORT[a].kraft);
    kortNat(r, y + hy + 4, r.y + r.h - y - hy - 14, lista, {
      rita: (id, x, yy) => { bild(GR.kortBild(id), x, yy); if (S.lek.includes(id)) guldRam(x, yy, 48, 64); },
      tryck: (id) => { if (S.lek.includes(id)) S.lek = S.lek.filter((x) => x !== id); else if (S.lek.length < LEK_STORLEK) S.lek.push(id); else H.saknas?.(T(['The deck is full (8 cards).', 'Leken är full (8 kort).'])); H.ljud?.('place'); spara(); },
    });
  },
  regler() {
    const r = ram(236, Math.min(V.H - V.top - V.bot - 24, 360), T(['How to duel', 'Så duellerar man']), { bandFarg: PAL.filt3 });
    const rader = [
      T(['You have 15 life. The opponent\'s life is shown at the top. Bring it to 0 to win.', 'Du har 15 liv. Motståndarens liv står överst. Få ner det till 0 så vinner du.']),
      T(['Every turn you get 1 more energy (up to 5) and draw a card. A card costs its number in energy.', 'Varje tur får du 1 energi till (högst 5) och drar ett kort. Ett kort kostar sin siffra i energi.']),
      T(['Tap a card in your hand, then your side of the board. Up to 4 cards on the board.', 'Tryck på ett kort på handen och sedan på din sida av bordet. Högst 4 kort på bordet.']),
      T(['From the next turn a card can attack once per turn: tap it, then an enemy card or the hero.', 'Från nästa tur kan ett kort anfalla en gång per tur: tryck på det och sedan på ett motståndarkort eller hjälten.']),
      T(['Orange is attack, red is life. Two cards that fight hurt each other. A card with 0 life is out.', 'Orange är anfall, rött är liv. Två kort som slåss skadar varandra. Ett kort med 0 liv är ute.']),
      T(['Every creature has an ability, written on the card. Fire beats Moss, Moss beats Storm, Storm beats Tide, Tide beats Shadow, Shadow beats Fire: +1 damage.', 'Varje varelse har en förmåga, som står på kortet. Eld slår Mossa, Mossa slår Storm, Storm slår Tidvatten, Tidvatten slår Skugga, Skugga slår Eld: +1 skada.']),
    ];
    let y = r.iy;
    for (const s of rader) { rect(r.ix, y + 2, 3, 3, PAL.gul2); y += stycke(s, r.ix + 8, y, r.iw - 8, { color: ink }) + 4; }
  },
  duellslut(d) {
    const res = d.res || {};
    const r = ram(226, 154 + (d.text ? wrap(d.text, 206).length * LINE : 0), res.vann ? T(['You won!', 'Du vann!']) : res.oavgjort ? T(['A draw', 'Oavgjort']) : T(['You lost', 'Du förlorade']), { stang: false, bandFarg: res.vann ? PAL.gul3 : PAL.plo2 });
    let y = r.iy;
    // livet som var kvar hos båda, och hur många turer det tog
    const bw = Math.floor(r.iw / 2);
    [[T(['Your life', 'Ditt liv']), res.jagLiv ?? 0, res.vann], [T(['Opponent', 'Motståndaren']), res.motLiv ?? 0, !res.vann && !res.oavgjort]].forEach(([namn, liv, bast], b) => {
      const x = r.ix + b * bw, w = bw - 4;
      rect(x, y, w, 30, PAL.kontur); rect(x + 1, y + 1, w - 2, 28, bast ? PAL.filt0 : PAL.gr2);
      skriv(namn, x + w / 2, y + 4, { align: 'c', color: ink2 });
      bild(GR.ikon('hjarta'), x + w / 2 - 12, y + 15); skriv(String(liv), x + w / 2 + 4, y + 17, { color: ink });
    });
    y += 38;
    if (res.turer) { skriv(T(['Turns', 'Turer']), r.ix, y, { color: ink2 }); skriv(String(res.turer), r.ix + r.iw, y, { align: 'r', color: ink }); y += 12; }
    for (const [a, b] of d.rader || []) { skriv(a, r.ix, y, { color: ink2 }); skriv(b, r.ix + r.iw, y, { align: 'r', color: ink }); y += 12; }
    if (d.text) y += stycke(d.text, r.ix, y + 2, r.iw, { color: ink, align: 'c' });
    const hw = Math.floor(r.iw / 2) - 2;
    if (d.igen) knapp('duell_igen', r.ix, r.y + r.h - 34, hw, 24, d.igenText || T(['Again', 'Igen']), () => { stang(); H.duellIgen?.(d); }, { farg: 'gul', ljud: 'shuffle' });
    knapp('duell_hem', d.igen ? r.ix + hw + 4 : r.ix, r.y + r.h - 34, d.igen ? hw : r.iw, 24, T(['To the shop', 'Till butiken']), () => { stang(); H.tillButiken?.(); }, { farg: d.igen ? 'papp' : 'gul' });
  },

  // ===== utbyggnader =====
  bygg(d) {
    const r = ram(240, V.H - V.top - V.bot - 34, T(['Build out the shop', 'Bygg ut butiken']), { bandFarg: PAL.tra3 });
    // två flikar (rapporten s6): utbyggnaderna och inredningen på golvet
    const fw = Math.floor((r.iw - 4) / 3), inr = d.flik === 1, forb = d.flik === 2;
    knapp('flik_bygg', r.ix, r.iy - 2, fw, 18, T(['Build', 'Bygg']), () => { d.flik = 0; d.sy = 0; }, { farg: inr || forb ? 'papp' : 'gul', ljud: 'tap' });
    knapp('flik_inred', r.ix + fw + 2, r.iy - 2, fw, 18, T(['Furnish', 'Inred']), () => { d.flik = 1; d.sy = 0; }, { farg: inr ? 'gul' : 'papp', ljud: 'tap' });
    // tredje fliken (balansrundan): förbättringarna, som mynten kan gå till varje dag
    knapp('flik_forb', r.ix + 2 * (fw + 2), r.iy - 2, fw, 18, T(['Improve', 'Förbättra']), () => { d.flik = 2; d.sy = 0; }, { farg: forb ? 'gul' : 'papp', ljud: 'tap' });
    if (forb && !S.sett?.forbSett) { S.sett.forbSett = true; spara(); }
    if (!forb && kanNagotForbattras() && !S.sett?.forbSett) prick(r.ix + r.iw - 4, r.iy - 3);
    if (inr && kanNagotInredas() && !S.sett?.inredSett) { S.sett.inredSett = true; spara(); }
    if (!inr && kanNagotInredas() && !S.sett?.inredSett) prick(r.ix + fw + 2 + fw - 4, r.iy - 3);
    const top = r.iy + 20;
    if (inr) {
      const radH = 44, total = INREDORDNING.length * radH + 30;
      const RR = rulla(r.ix - 2, top, r.iw + 4, r.h - 50, total);
      let y = top + RR.dy;
      y += stycke(T(['Things for the empty floor. Each one brings a few more customers.', 'Saker till det tomma golvet. Varje sak lockar lite fler kunder.']), r.ix, y, r.iw, { color: ink2 }) + 4;
      for (const k of INREDORDNING) {
        const b = INRED[k], har = harInred(k), oppnad = niva() >= b.rykte;
        rad(r.ix - 2, y, r.iw + 4, radH - 4, har);
        const ib = GR.inred(k === 'matta' ? 'mattaIkon' : k);
        bild(ib, r.ix + 1 + Math.round((42 - ib.width) / 2), y + Math.max(1, Math.round((radH - 4 - ib.height) / 2)));
        skriv(T(b.namn), r.ix + 47, y + 8, { color: oppnad ? ink : PAL.ink3 });
        skriv(T(['+{0}% customers', '+{0} % kunder'], Math.round(b.kunder * 100)), r.ix + 47, y + 20, { color: PAL.filt3 });
        if (har) skriv(T(['In the shop ✓', 'I butiken ✓']), r.ix + r.iw - 4, y + (textW(T(b.namn)) + textW(T(['In the shop ✓', 'I butiken ✓'])) > r.iw - 58 ? 28 : 8), { color: PAL.filt3, align: 'r' });
        else if (!oppnad) { bild(GR.ikon('las'), r.ix + r.iw - 70, y + 20); skriv(T(['Rep. {0}', 'Rykte {0}'], b.rykte), r.ix + r.iw - 54, y + 22, { color: PAL.ora3 }); }
        else knapp('inred_' + k, r.ix + r.iw - 70, y + 17, 70, 20, tal(b.kost), () => { if (inreda(k)) H.inredd?.(k); else H.saknas?.(); }, { farg: kanKopa(b.kost) ? 'gron' : 'gra', ikon: mynt(), ljud: null });
        y += radH;
      }
      rullaSlut(RR);
      return;
    }
    // raden växer när texten blir tre rader (balansrundan), så att inget sticker ut under ramen
    const hojd = (s) => Math.max(44, 20 + wrap(s, r.iw - 78).length * LINE);
    if (forb) {
      const radText = (k) => T(NIVA[k].text, nivaProcent(k, Math.max(1, nivaAv(k)))), total = NIVAORDNING.reduce((a, k) => a + hojd(radText(k)), 34), RR = rulla(r.ix - 2, top, r.iw + 4, r.h - 50, total);
      let y = top + RR.dy;
      y += stycke(T(['Better every day. Three levels for each step of reputation.', 'Lite bättre varje dag. Tre nivåer för varje steg i rykte.']), r.ix, y, r.iw, { color: ink2 }) + 4;
      for (const k of NIVAORDNING) {
        const b = NIVA[k], n = nivaAv(k), radH = hojd(radText(k)), c = nivaKost(k, n), slut = b.max && n >= b.max;
        rad(r.ix - 2, y, r.iw + 4, radH - 4, slut);
        skriv(T(b.namn), r.ix + 2, y + 4, { color: ink });
        stycke(radText(k), r.ix + 2, y + 15, r.iw - 78, { color: ink2 });
        skriv(T(['Level {0}', 'Nivå {0}'], n), r.ix + r.iw - 35, y + 4, { align: 'c', color: PAL.filt3 });
        if (slut) skriv('✓', r.ix + r.iw - 38, y + 20, { color: PAL.filt3 });
        else if (!kanForbattra(k)) { bild(GR.ikon('las'), r.ix + r.iw - 70, y + 17); skriv(T(['Rep. {0}', 'Rykte {0}'], Math.max(2, Math.floor(nivaTak(k) / 3) + 1)), r.ix + r.iw - 54, y + 19, { color: PAL.ora3 }); }
        else knapp('forb_' + k, r.ix + r.iw - 70, y + 14, 70, 20, tal(c), () => { if (forbattra(k)) H.forbattrat?.(k); else H.saknas?.(); }, { farg: kanKopa(c) ? 'gron' : 'gra', ikon: mynt(), ljud: null });
        y += radH;
      }
      rullaSlut(RR);
      return;
    }
    const total = BYGGORDNING.reduce((a, k) => a + hojd(T(BYGG[k].text)), 0);
    const RR = rulla(r.ix - 2, top, r.iw + 4, r.h - 50, total);
    let y = top + RR.dy;
    for (const k of [...BYGGORDNING].sort((a, b) => byggt(a) - byggt(b))) {   // det som är byggt hamnar sist
      const b = BYGG[k], radH = hojd(T(b.text)), klar = byggt(k), oppnad = niva() >= b.rykte;
      rad(r.ix - 2, y, r.iw + 4, radH - 4, klar);
      skriv(T(b.namn), r.ix + 2, y + 4, { color: oppnad ? ink : PAL.ink3 });
      if (k === 'hall' && !klar && !oppnad && y + radH > RR.y && y < RR.y + RR.h) d.hallSedd = true;   // p5: hallen syns men är låst
      stycke(T(b.text), r.ix + 2, y + 15, r.iw - 78, { color: ink2 });
      if (klar) skriv('✓', r.ix + r.iw - 10, y + 14, { color: PAL.filt3 });
      else if (!oppnad) { bild(GR.ikon('las'), r.ix + r.iw - 70, y + 13); skriv(T(['Rep. {0}', 'Rykte {0}'], b.rykte), r.ix + r.iw - 54, y + 15, { color: PAL.ora3 }); }
      else knapp('bygg_' + k, r.ix + r.iw - 70, y + 10, 70, 20, tal(b.kost), () => { if (bygg(k)) H.byggt?.(k); else H.saknas?.(); }, { farg: kanKopa(b.kost) && kanBygga(k) ? 'gron' : 'gra', ikon: mynt(), ljud: null });
      y += radH;
    }
    rullaSlut(RR);
  },

  // ===== butiken (köp i appen) =====
  butik() {
    // ordningen (balansrundan): Startlådan först, sedan engångsköpen, mynten i en rad med bilder och sist det som redan är köpt.
    // Ingen nedräkning och inget «Populärast». Samma köp och samma priser.
    const maxH = V.H - V.top - V.bot - 30;
    const r0w = Math.min(244, V.W - 10), iw = r0w - 20;
    const hojd = (k) => 40 + wrap(T(KOP[k].text), iw - 4).length * LINE + 3;
    const MYNT = ['myntficka', 'myntpase', 'myntkista'];
    const rader = ['startlada', 'butiksagare', 'glanshylla', 'samlarparm', 'rygg', 'vintertema'].filter((k) => ager(k) || !H.synligt || H.synligt(k)).sort((a, b) => ager(a) - ager(b));
    const not = T(['No subscriptions and no ads. Packs are only bought with coins, and every card can be found by playing. Purchases never make a card stronger.', 'Inga prenumerationer och ingen reklam. Paket köps bara med mynt, och alla kort går att få genom att spela. Köp gör aldrig ett kort starkare.']);
    const MH = 86;
    const total = rader.reduce((a, k) => a + hojd(k) + 4, 0) + MH + 4 + 26 + wrap(not, iw).length * LINE + 4;
    const r = ram(r0w, Math.min(maxH, total + 34), T(['Buy', 'Köp']), { bandFarg: PAL.ora3 });
    const RR = rulla(r.ix - 2, r.iy + 4, r.iw + 4, r.h - 28, total);
    let y = r.iy + 4 + RR.dy;
    const rad = (k) => {
      const p = KOP[k], ag = ager(k), h = hojd(k);
      cell(r.ix - 2, y, r.iw + 4, h, p.basta || (k === 'startlada' && !ag) ? PAL.gul0 : PAL.gr0);
      bild(kopIkon(k), r.ix, y + 4);
      skriv(T(p.namn), r.ix + 36, y + 4, { color: ink });
      const tagg = p.basta ? T(['Best value', 'Bäst värde']) : null;
      if (tagg && !ag) { const w = textW(tagg) + 6; rect(r.ix + 36, y + 20, w, 11, PAL.ora3); rect(r.ix + 36, y + 20, w, 10, PAL.ora2); skriv(tagg, r.ix + 36 + w / 2, y + 21, { align: 'c', color: PAL.vit }); }
      stycke(T(p.text), r.ix + 2, y + 39, r.iw - 4, { color: ink2 });
      const pris = ag ? T(['Owned', 'Köpt']) : H.pris?.(k) || p.usd;
      knapp('kop_' + k, r.ix + r.iw - 66, y + 15, 66, 22, pris, () => H.kop?.(k), { farg: ag ? 'gra' : 'gron', av: ag, ljud: null });
      y += h + 4;
    };
    // Startlådan först (om den inte är köpt)
    if (!ager('startlada')) rad('startlada');
    for (const k of rader) if (k !== 'startlada' && !ager(k)) rad(k);
    // mynten i en rad
    {
      const tw = Math.floor((r.iw + 4 - 8) / 3);
      MYNT.forEach((k, i) => {
        const p = KOP[k], x = r.ix - 2 + i * (tw + 4);
        cell(x, y, tw, MH, PAL.gr0); rect(x + 1, y + 1, tw - 2, 1, PAL.vit);
        const ic = kopIkon(k); bild(ic, x + Math.round((tw - ic.width) / 2), y + 4);
        skriv(tal(p.mynt), x + tw / 2, y + 38, { align: 'c', color: ink });
        knapp('kop_' + k, x + 3, y + MH - 25, tw - 6, 22, H.pris?.(k) || p.usd, () => H.kop?.(k), { farg: 'gron', ljud: null });
      });
      y += MH + 4;
    }
    for (const k of rader) if (ager(k)) rad(k);
    knapp('aterstall', r.ix, y + 2, r.iw, 22, T(['Restore purchases', 'Återställ köp']), () => H.aterstall?.(), { farg: 'papp' });
    stycke(not, r.ix, y + 28, r.iw, { color: PAL.gr4, align: 'c' });
    rullaSlut(RR);
  },

  // ===== dagens gratispaket och svit =====
  gava(d, t) {
    const r = ram(232, 250, T(['Free pack on the counter', 'Gratispaket på disken']), { bandFarg: PAL.ora3 });
    const dagIdx = S.gava.i % 7, klar = gavaKlar(), e = nyasteSerie();
    const cw = Math.floor((r.iw - 6) / 4), ch = 48;
    GAVOR.forEach((g0, i) => {
      const gv = { ...g0, paket: g0.paket + (byggt('gavobord') ? 1 : 0) };
      const x = r.ix + (i % 4) * (cw + 2) + (i >= 4 ? Math.floor(cw / 2) : 0), y = r.iy + Math.floor(i / 4) * (ch + 4);
      const nu = i === dagIdx;
      cell(x, y, cw, ch, nu && klar ? PAL.gul0 : i < dagIdx ? PAL.gr2 : PAL.gr0);
      skriv(T(['Day {0}', 'Dag {0}'], i + 1), x + cw / 2, y + 3, { align: 'c', color: ink2 });
      const ik = gv.paket > 1 ? GR.lada(e) : GR.ikon('oppna');
      bild(ik, x + Math.floor((cw - ik.width) / 2), y + 13 + Math.floor((22 - ik.height) / 2));
      skriv(gv.mynt ? `${gv.paket}+${tal(gv.mynt)}` : '×' + gv.paket, x + cw / 2, y + 37, { align: 'c', color: ink });
      if (i < dagIdx) bild(GR.ikon('bock'), x + cw - 13, y + 1);
      if (nu && klar && Math.floor(t * 3) % 2) guldRam(x + 1, y + 1, cw - 2, ch - 2, PAL.ora2);
    });
    let y = r.iy + 2 * (ch + 4) + 4;
    const sv = svitNu();
    skriv(T(['Days: {0} · +{1}% coins', 'Dagar: {0} · +{1} % mynt'], sv, Math.min(100, Math.max(0, sv - 1) * 10)), r.ix, y, { color: ink });
    y += 12;
    stycke(T(['A new free pack waits on the counter every day. You keep your bonus even if you miss a day.', 'Ett nytt gratispaket väntar på disken varje dag. Du behåller bonusen även om du missar en dag.']), r.ix, y, r.iw, { color: ink2 });
    knapp('ta_gava', r.ix, r.y + r.h - 36, r.iw, 26, klar ? T(['Take it', 'Ta den']) : T(['Come back tomorrow', 'Kom tillbaka i morgon']), () => { if (klar) { stang(); H.gava?.(); } }, { farg: klar ? 'ora' : 'gra', av: !klar, ljud: null });
  },
  // medan du var borta
  bort(d) {
    const res = d.res, tomt = totaltLager() === 0;
    const slutTxt = res.slutSek >= 0 ? T(['The shelves sold out after {0}. {1} customers left empty-handed.', 'Hyllorna sålde slut efter {0}. {1} kunder gick tomhänta.'], timmar(res.slutSek * 1000), res.gick > 99 ? '99+' : res.gick) : '';
    const tim = Math.floor(res.sek / 3600), min = Math.floor(res.sek / 60) % 60;
    const forst = res.antal ? T(['The shop stayed open for {0} h {1} min. Customers bought {2} packs.', 'Butiken höll öppet i {0} h {1} min. Kunderna köpte {2} paket.'], tim, min, res.antal) : T(['The shelves were empty, so nobody could buy anything. Order a box and fill them!', 'Hyllorna var tomma, så ingen kunde köpa något. Beställ en låda och fyll dem!']);
    const bitTxt = res.lador ? T(['Your assistant ordered {0} boxes while you were away.', 'Biträdet beställde {0} lådor medan du var borta.'], res.lador) : '';
    const hText = wrap(forst, 196).length * LINE + (slutTxt ? wrap(slutTxt, 196).length * LINE + 4 : 0) + (bitTxt ? wrap(bitTxt, 196).length * LINE + 4 : 0);
    const r = ram(220, 96 + hText + (tomt ? 28 : 0), T(['While you were away', 'Medan du var borta']), { stang: false, bandFarg: PAL.tra3 });
    let y = r.iy + 2;
    y += stycke(forst, r.ix, y, r.iw, { color: ink, align: 'c' }) + 4;
    if (res.antal) { const s = '+' + tal(res.summa), w = textW(s, 2) + 16, x0 = Math.round(V.W / 2 - w / 2); bild(mynt(), x0, y + 1); skriv(s, x0 + 16, y, { color: PAL.gul4, scale: 2 }); y += 20; }
    if (slutTxt) y += stycke(slutTxt, r.ix, y, r.iw, { color: PAL.ora3, align: 'c' }) + 4;
    if (bitTxt) y += stycke(bitTxt, r.ix, y, r.iw, { color: PAL.filt3, align: 'c' }) + 4;
    // fyll på direkt: lagret är slut → grossisten (resten fylls på själv)
    if (tomt) knapp('bort_lager', r.ix + 10, r.y + r.h - 60, r.iw - 20, 22, T(['Order a box', 'Beställ en låda']), () => { stang(); visa('lager'); }, { farg: 'gron', ikon: GR.ikon('lager') });
    knapp('bort_ok', r.ix + 30, r.y + r.h - 32, r.iw - 60, 22, T(['Great!', 'Toppen!']), () => stang(), { farg: 'gul' });
  },
  kassa() {
    const r = ram(220, 168, T(['The till', 'Kassan']), { bandFarg: PAL.plo2 });
    const rader = [
      [T(['Packs sold', 'Sålda paket']), tal(S.sald)], [T(['Total income', 'Total intäkt']), tal(S.intakt)], [T(['Packs opened', 'Öppnade paket']), tal(S.oppnade)],
      [T(['Duels won', 'Vunna dueller']), tal(S.duell.vinster)], [T(['Album', 'Album']), `${albumAntal()}/${ANTAL}`], [T(['Packs in stock', 'Paket i lager']), tal(totaltLager())],
    ];
    let y = r.iy;
    for (const [a, b] of rader) { skriv(a, r.ix, y, { color: ink2 }); skriv(b, r.ix + r.iw, y, { align: 'r', color: ink }); y += 13; }
    knapp('kassa_lager', r.ix, r.y + r.h - 34, r.iw, 22, T(['Wholesaler', 'Grossisten']), () => { stang(); visa('lager'); }, { farg: 'gron' });
  },
  rykte() {
    const rk = rykte();
    const r = ram(226, 248, T(['Reputation {0}', 'Rykte {0}'], rk.niva), { bandFarg: PAL.gul3 });
    let y = r.iy;
    stapel(r.ix, y, r.iw, 10, rk.del, PAL.gul2); skriv(`${tal(rk.i)} / ${tal(rk.steg)}`, V.W / 2, y + 2, { align: 'c', color: PAL.vit }); y += 16;
    y += stycke(T(['Sell packs, win duels and fill your album to grow your reputation.', 'Sälj paket, vinn dueller och fyll albumet så växer ryktet.']), r.ix, y, r.iw, { color: ink2 }) + 6;
    const nasta = UPPLAS.find((x) => x.niva > rk.niva);
    // sju rader får plats: de runt nästa mål
    const i0 = Math.max(0, Math.min(UPPLAS.length - 7, (nasta ? UPPLAS.indexOf(nasta) : UPPLAS.length) - 3));
    for (const u of UPPLAS.slice(i0, i0 + 7)) {
      const klar = rk.niva >= u.niva;
      rad(r.ix - 2, y, r.iw + 4, 18, u === nasta);
      skriv(T(['Rep. {0}', 'Rykte {0}'], u.niva), r.ix + 2, y + 5, { color: ink2 });
      skriv(u.typ === 'serie' ? T(ELEMENT[u.e].serie) : T(u.namn), r.ix + 58, y + 5, { color: klar ? PAL.filt3 : ink });
      if (klar) skriv('✓', r.ix + r.iw - 6, y + 5, { color: PAL.filt3 });
      y += 20;
    }
  },

  // ===== kompisar =====
  vanner(d) {
    const r = ram(236, 290, T(['Friends', 'Kompisar']), { bandFarg: PAL.bla3 });
    const kod = H.minKod?.() || '······';
    skriv(T(['Your friend code', 'Din kompiskod']), V.W / 2, r.iy, { align: 'c', color: ink2 });
    skriv(String(kod).replace(/(\d{3})(\d{3})/, '$1 $2'), V.W / 2, r.iy + 11, { align: 'c', color: PAL.ora3, scale: 2 });
    const bw = Math.floor(r.iw / 2) - 2;
    knapp('bjud', r.ix, r.iy + 32, bw, 22, T(['Invite', 'Bjud in']), () => H.bjudIn?.(), { farg: 'gron', ikon: GR.ikon('dela') });
    knapp('laggtill', r.ix + bw + 4, r.iy + 32, bw, 22, T(['Add code', 'Lägg till']), () => ovanpa('kod', { s: '' }), { farg: 'papp' });
    let y = r.iy + 62;
    const lista = H.vanLista?.() || [];
    // inkomna bytesbud (s3)
    const inkomna = H.byte?.in() || [];
    if (inkomna.length) { knapp('byten', r.ix, y, r.iw, 20, T(['Trade offers ({0})', 'Bytesbud ({0})'], inkomna.length), () => ovanpa('byten'), { farg: 'gul' }); y += 24; }
    if (!lista.length) y += stycke(T(['No friends yet. Share your code and see how your friends do against the daily challenger.', 'Inga kompisar än. Dela din kod, så ser du hur det går för kompisarna mot dagens utmanare.']), r.ix, y, r.iw, { color: ink2, align: 'c' });
    for (const v of lista.slice(0, 8)) {
      rad(r.ix - 2, y, r.iw + 4, 20);
      if (v.inne) rect(r.ix + 2, y + 7, 5, 5, PAL.filt2);
      skriv(v.namn, r.ix + 10, y + 6, { color: ink });
      const kanByta = (v.dubb || []).length > 0;
      skriv(T(['Rep. {0}', 'Rykte {0}'], v.rang || 1), r.ix + r.iw - (kanByta ? 46 : 2), y + 6, { align: 'r', color: v.idag ? PAL.filt3 : PAL.gr4 });
      if (kanByta) knapp('byt_' + v.kod, r.ix + r.iw - 42, y + 2, 42, 16, T(['Trade', 'Byt']), () => ovanpa('byte', { v, steg: 0 }), { farg: 'bla', nyp: 2 });
      y += 22;
    }
    knapp('nollstall', r.ix + 30, r.y + r.h - 54, r.iw - 60, 16, d.bek ? T(['Tap again to erase', 'Tryck igen för att radera']) : T(['Reset my friend code', 'Nollställ min kompiskod']), () => { if (!d.bek) { d.bek = true; return; } d.bek = false; H.nollstall?.(); }, { farg: d.bek ? 'ora' : 'gra' });
    knapp('fler_v', r.ix, r.y + r.h - 32, r.iw, 22, T(['More games from 8bitcat', 'Fler spel från 8bitcat']), () => ovanpa('fler'), { farg: 'bla', ikon: GR.ikon('fler') });
  },
  // ===== byta en dubblett med en kompis (rapporten s3): först kortet jag vill ha, sedan det jag ger =====
  byte(d) {
    const v = d.v, steg = d.steg || 0;
    const r = ram(Math.min(V.W - 8, 250), V.H - V.top - V.bot - 30, T(['Trade with {0}', 'Byt med {0}'], v.namn), { bandFarg: PAL.bla3 });
    let y = r.iy;
    if (steg === 0) {
      y += stycke(T(['Pick a card you want from {0}\'s spares. New cards for your album come first.', 'Välj ett kort du vill ha bland {0}s extra kort. Nya kort till albumet står först.'], v.namn), r.ix, y, r.iw, { color: ink, align: 'c' }) + 4;
      const lista = (v.dubb || []).filter((id) => KORT[id]).sort((a, b) => (harKort(a) - harKort(b)) || KORT[b].varde - KORT[a].varde);
      kortNat(r, y, r.y + r.h - y - 8, lista, {
        rita: (id, x, yy) => { bild(GR.kortBild(id), x, yy); if (!harKort(id)) { const nt = T(['New', 'Ny']), nw = textW(nt) + 4; rect(x + 50 - nw, yy - 3, nw, 10, PAL.ora2); skriv(nt, x + 50 - nw / 2, yy - 2, { align: 'c', color: PAL.vit }); } },
        tryck: (id) => { d.vill = id; d.steg = 1; d.sy = 0; },
      });
    } else {
      bild(GR.kortBild(d.vill), r.ix, y);
      stycke(T(['You get {0}. Now pick one of your spare cards to give.', 'Du får {0}. Välj nu ett av dina extra kort att ge.'], KORT[d.vill].namn), r.ix + 54, y + 8, r.iw - 54, { color: ink });
      y += 70;
      const mina = (H.byte?.dubbletter() || []).sort((a, b) => KORT[b].varde - KORT[a].varde);
      if (!mina.length) stycke(T(['You have no spare cards yet. Open more packs!', 'Du har inga extra kort än. Öppna fler paket!']), r.ix, y, r.iw, { color: ink2, align: 'c' });
      kortNat(r, y, r.y + r.h - y - 36, mina, {
        rita: (id, x, yy) => { bild(GR.kortBild(id), x, yy); if (d.ge === id) { rect(x - 2, yy - 2, 52, 2, PAL.gul2); rect(x - 2, yy + 64, 52, 2, PAL.gul2); rect(x - 2, yy, 2, 64, PAL.gul2); rect(x + 48, yy, 2, 64, PAL.gul2); } },
        tryck: (id) => { d.ge = id; },
      });
      const bw = Math.floor(r.iw / 2) - 2;
      knapp('byte_bak', r.ix, r.y + r.h - 30, bw, 22, T(['Back', 'Tillbaka']), () => { d.steg = 0; d.ge = null; d.sy = 0; }, { farg: 'papp' });
      knapp('byte_skicka', r.ix + bw + 4, r.y + r.h - 30, bw, 22, T(['Send offer', 'Skicka bud']), () => { if (d.ge != null) { H.byte?.skicka(v, d.ge, d.vill); stang(); } }, { farg: d.ge != null ? 'gron' : 'gra', av: d.ge == null });
    }
  },
  // ===== inkomna bytesbud =====
  byten() {
    const r = ram(236, 300, T(['Trade offers', 'Bytesbud']), { bandFarg: PAL.bla3 });
    const lista = H.byte?.in() || [];
    let y = r.iy;
    if (!lista.length) { stycke(T(['No trade offers right now.', 'Inga bytesbud just nu.']), r.ix, y, r.iw, { color: ink2, align: 'c' }); return; }
    for (const b of lista.slice(0, 3)) {
      rect(r.ix - 2, y, r.iw + 4, 84, PAL.gr1);
      skriv(T(['{0} offers a trade', '{0} vill byta'], b.namn), V.W / 2, y + 3, { align: 'c', color: ink });
      bild(GR.kortBild(b.ge), r.ix + 4, y + 14); bild(GR.kortBild(b.vill), r.ix + 60, y + 14);
      skriv(T(['You get', 'Du får']), r.ix + 28, y + 14 + 66, { align: 'c', color: PAL.filt3 });
      skriv(T(['You give', 'Du ger']), r.ix + 84, y + 14 + 66, { align: 'c', color: PAL.ora3 });
      const bx = r.ix + 116, bw = r.iw - 116;
      knapp('bja_' + b.bid, bx, y + 18, bw, 22, T(['Accept', 'Ta emot']), () => H.byte?.svara(b, true), { farg: 'gron' });
      knapp('bnej_' + b.bid, bx, y + 46, bw, 22, T(['Decline', 'Nej tack']), () => H.byte?.svara(b, false), { farg: 'papp' });
      y += 92;
    }
  },
  kod(d) {
    const r = ram(200, 240, T(['Friend code', 'Kompiskod']));
    const s = d.s || '';
    rect(r.ix, r.iy, r.iw, 22, PAL.gr2);
    skriv((s + '······'.slice(s.length)).replace(/(.{3})(.{3})/, '$1 $2'), V.W / 2, r.iy + 4, { align: 'c', color: ink, scale: 2 });
    const kw = Math.floor((r.iw - 8) / 3);
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '<', '0', 'OK'].forEach((tk, i) => {
      const x = r.ix + (i % 3) * (kw + 4), y = r.iy + 28 + Math.floor(i / 3) * 26;
      knapp('tk' + tk, x, y, kw, 22, tk, () => {
        if (tk === '<') d.s = s.slice(0, -1);
        else if (tk === 'OK') { if (s.length === 6) { H.laggTill?.(s); stang(); } }
        else if (s.length < 6) d.s = s + tk;
      }, { farg: tk === 'OK' ? (s.length === 6 ? 'gron' : 'gra') : 'papp' });
    });
  },
  topp() {
    const r = ram(236, 290, T(['Weekly top list', 'Veckans topplista']), { bandFarg: PAL.gul3 });
    const tp = H.topp?.();
    let y = r.iy;
    y += stycke(T(['Most duel wins this week.', 'Flest vunna dueller den här veckan.']), r.ix + 4, y, r.iw - 26, { color: ink2, align: 'c' }) + 4;
    if (!tp) skriv(T(['Loading…', 'Hämtar …']), V.W / 2, y + 10, { align: 'c', color: PAL.gr4 });
    else {
      for (const e of (tp.topp || []).slice(0, 10)) {
        rad(r.ix - 2, y, r.iw + 4, 17, e.jag);
        skriv(`${e.plats}.`, r.ix + 2, y + 5, { color: ink2 });
        skriv(e.namn, r.ix + 18, y + 5, { color: ink });
        skriv(T(['{0} wins', '{0} vinster'], e.lager), r.ix + r.iw - 2, y + 5, { align: 'r', color: PAL.filt3 });
        y += 18;
      }
      if (!(tp.topp || []).length) y += stycke(T(['Nobody is on the list this week yet. Win a duel and be first!', 'Ingen står på listan den här veckan än. Vinn en duell och bli först!']), r.ix, y, r.iw, { color: ink2, align: 'c' });
      if (tp.min) { y += 4; skriv(T(['You: place {0} of {1}', 'Du: plats {0} av {1}'], tp.min.plats, tp.antal), V.W / 2, y, { align: 'c', color: PAL.ora3 }); }
      if (tp.cachad) skriv(T(['(offline)', '(utan nät)']), V.W / 2, r.y + r.h - 46, { align: 'c', color: PAL.gr4 });
    }
    knapp('topp_duell', r.ix, r.y + r.h - 34, r.iw, 24, T(['To the duels', 'Till duellerna']), () => { stang(); visa('duell'); }, { farg: 'bla' });
  },

  // ===== inställningar =====
  install() {
    const utse = ager('rygg') || ager('vintertema');
    const r = ram(232, 262 + (utse ? 26 : 0), T(['Settings', 'Inställningar']));
    let y = r.iy;
    const bw = Math.floor(r.iw / 2) - 2;
    const rader = [
      [['m', T(['Music', 'Musik']) + (S.ljud.musik > 0 ? ' ✓' : ' ✗'), () => H.vaxlaMusik?.()], ['l', T(['Sound', 'Ljud']) + (S.ljud.ljud > 0 ? ' ✓' : ' ✗'), () => H.vaxlaLjud?.()]],
      [['n', T(['Notifications', 'Notiser']) + (H.notisPa?.() ? ' ✓' : ' ✗'), () => H.vaxlaNotis?.()], ['s', sprakNamn(), () => ovanpa('sprak')]],
      [['g', T(['How to play', 'Så spelar man']), () => { stang(); H.guide?.(); }], ['a', T(['Restore', 'Återställ köp']), () => H.aterstall?.()]],
      [['b', T(['Rate the game', 'Betygsätt']), () => H.betyg?.()], ['f', T(['More games', 'Fler spel']), () => ovanpa('fler')]],
      [['i', T(['Privacy', 'Integritet']), () => H.lank?.('privacy')], ['h', T(['Support', 'Hjälp']), () => H.lank?.('support')]],
    ];
    // egna utseenden (p6): av och på
    if (utse) {
      const par = [];
      if (ager('rygg')) par.push(['r', T(['Starry backs', 'Stjärnryggar']) + (S.sett.rygg !== 'vanlig' ? ' ✓' : ' ✗'), () => { S.sett.rygg = S.sett.rygg === 'vanlig' ? '' : 'vanlig'; spara(); }]);
      if (ager('vintertema')) par.push(['v', T(['Winter shop', 'Vinterbutik']) + (S.sett.tema !== 'vanlig' ? ' ✓' : ' ✗'), () => { S.sett.tema = S.sett.tema === 'vanlig' ? '' : 'vanlig'; spara(); }]);
      rader.unshift(par);
    }
    for (const par of rader) { par.forEach(([id, s, f], i) => knapp('in_' + id, r.ix + i * (bw + 4), y, bw, 22, s, f, { farg: id === 'f' ? 'bla' : 'papp' })); y += 26; }
    knapp('in_kompisar', r.ix, y, r.iw, 22, T(['Friends', 'Kompisar']), () => ovanpa('vanner'), { farg: 'papp', ikon: GR.ikon('vanner') });
    y += 30;
    stycke(T(['TCG Card Shop collects anonymous statistics (no name, no tracking) to make the game better.', 'TCG Card Shop samlar anonym statistik (inget namn, ingen spårning) för att göra spelet bättre.']), r.ix, y, r.iw, { color: PAL.gr4, align: 'c' });
    skriv(H.versionsrad?.() || '', V.W / 2, r.y + r.h - 18, { align: 'c', color: PAL.gr4 });
  },
  sprak() {
    const r = ram(232, 48 + Math.ceil(SPRAKLISTA.length / 2) * 22, T(['Language', 'Språk']));
    const bw = Math.floor(r.iw / 2) - 2;
    SPRAKLISTA.forEach(([k, n], i) => knapp('sp_' + k, r.ix + (i % 2) * (bw + 4), r.iy + Math.floor(i / 2) * 22, bw, 20, n, () => bytSprak(k), { farg: k === SPRAK ? 'gul' : 'papp' }));
  },
  fler() {
    const r = ram(236, 300, T(['More games', 'Fler spel']), { bandFarg: PAL.bla3 });
    const lista = H.flerLista?.() || [];
    if (!lista.length) { skriv(T(['Loading…', 'Hämtar …']), V.W / 2, r.iy + 10, { align: 'c', color: PAL.gr4 }); return; }
    const RR = rulla(r.ix - 2, r.iy, r.iw + 4, r.h - 28, lista.length * 26);
    lista.forEach((a, i) => {
      const y = r.iy + i * 26 + RR.dy;
      rad(r.ix - 2, y, r.iw + 4, 24);
      if (a.bild?.complete && a.bild.naturalWidth) g.drawImage(a.bild, r.ix, y + 2, 20, 20); else rect(r.ix, y + 2, 20, 20, PAL.gr3);
      skriv(a.namn.length > 28 ? a.namn.slice(0, 27) + '…' : a.namn, r.ix + 26, y + 8, { color: ink });
      zon('fler_' + i, r.ix - 2, y, r.iw + 4, 24, () => H.oppnaApp?.(a));
    });
    rullaSlut(RR);
  },

  // ===== erbjudanden, notiser och belöningar =====
  erbjudande(d) {
    const k = d.k, p = KOP[k];
    const r = ram(226, 232, T(['Special offer', 'Erbjudande']), { bandFarg: PAL.ora3 });
    bild(kopIkon(k), V.W / 2 - 16, r.iy);
    skriv(T(p.namn), V.W / 2, r.iy + 36, { align: 'c', color: ink });
    let y = r.iy + 49;
    if (d.skal) y += stycke(d.skal, r.ix, y, r.iw, { color: PAL.ora3, align: 'c' }) + 3;
    stycke(T(p.text), r.ix, y, r.iw, { color: ink2, align: 'c' });
    knapp('erbj_kop', r.ix, r.y + r.h - 58, r.iw, 24, H.pris?.(k) || p.usd, () => H.kop?.(k), { farg: 'gron', ljud: null });
    knapp('erbj_nej', r.ix, r.y + r.h - 30, r.iw, 20, T(['Not now', 'Inte nu']), () => stang(), { farg: 'papp' });
  },
  notis() {
    const r = ram(224, 150, T(['Notifications?', 'Notiser?']), { stang: false });
    stycke(T(['Want a note when the free pack is on the counter and Duel Night starts? Your friends can also challenge you.', 'Vill du få veta när gratispaketet ligger på disken och duellkvällen börjar? Dina kompisar kan också utmana dig.']), r.ix, r.iy + 2, r.iw, { color: ink2, align: 'c' });
    knapp('notis_ja', r.ix, r.y + r.h - 58, r.iw, 24, T(['Yes please', 'Ja tack']), () => { stang(); H.notisJa?.(); }, { farg: 'gron' });
    knapp('notis_nej', r.ix, r.y + r.h - 30, r.iw, 20, T(['Not now', 'Inte nu']), () => { stang(); H.notisNej?.(); }, { farg: 'papp' });
  },
  beloning(d, t) {
    const ik = d.bild || GR.kopBild(d.ikon || 'mynt') || GR.ikon(d.ikon || 'mynt');
    const tx = d.text || '', rader = wrap(tx, 190).length;
    const r = ram(214, 78 + ik.height + rader * LINE, d.titel || T(['Reward!', 'Belöning!']), { stang: false, bandFarg: PAL.gul3 });
    bild(ik, V.W / 2 - Math.floor(ik.width / 2), r.iy + 2);
    stycke(tx, r.ix, r.iy + ik.height + 8, r.iw, { color: ink, align: 'c' });
    const F = [PAL.gul1, PAL.ora2, PAL.bla1, PAL.filt0];
    for (let i = 0; i < 24; i++) { const a = ((t * 0.5 + i * 0.37) % 1), x = Math.round(V.W / 2 + Math.sin(i * 2.3) * (40 + a * 70)), y = Math.round(r.y + a * 90 - 20); rect(x, y, 2, 1, F[i % 4]); }
    knapp('ok_bel', r.ix + 30, r.y + r.h - 30, r.iw - 60, 20, d.knapp || T(['Nice!', 'Toppen!']), () => { stang(); d.sedan?.(); }, { farg: 'gul' });
  },
  info(d) {
    const rader = wrap(d.text || '', 190).length;
    const r = ram(214, 68 + rader * LINE, d.titel || '', { stang: false });
    stycke(d.text || '', r.ix, r.iy + 2, r.iw, { color: ink, align: 'c' });
    knapp('ok_info', r.ix + 30, r.y + r.h - 30, r.iw - 60, 20, d.knapp || 'OK', () => { stang(); d.sedan?.(); }, { farg: 'gul' });
  },
};

// köpens ikoner
function kopIkon(k) {
  return GR.kopBild(k) || GR.ikon({ startlada: 'gava', myntficka: 'mynt', myntpase: 'mynt', glanshylla: 'butik', samlarparm: 'album', butiksagare: 'topp', myntkista: 'kassa', rygg: 'lek', vintertema: 'butik', pass: 'kalender' }[k] || 'mynt');
}
