// TCG Card Shop – duellen i tre banor (bara reglerna, ingen ritning; duellvy.js ritar).
// Regler som går att lära sig på en minut:
//   · Tre rundor. I runda n har du n energi. Du börjar med tre kort på handen och drar ett kort per runda.
//   · Lägg kort i banorna (högst två per sida och bana). Båda sidor lägger samtidigt, sedan vänds korten.
//   · Efter tredje rundan vinner den som har mest kraft i en bana den banan. Två banor vinner matchen.
//   · Elementcirkeln: ett kort får +2 om ett motståndarkort i samma bana har ett element det slår.
//   · Varje bana kan ha en bonus (t.ex. «Eld +2») och varje kropp har en liten egenskap (kort.js FORMER).
import { KORT, slar, serieKort } from './kort.js';

export const RUNDOR = 3, PER_BANA = 2, HAND_START = 3;

// en bana: bonusen som gäller där
export const BONUSAR = {
  ingen: { text: ['No bonus', 'Ingen bonus'] },
  element: { text: ['{0} +2', '{0} +2'] },
  billig: { text: ['Cost 1: +1', 'Kostnad 1: +1'] },
  en: { text: ['One card each', 'Ett kort var'] },
};

function blanda(a, slump) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(slump() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export function slumpFran(fro) { let s = fro >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// motståndarens lek: 8 kort ur elementet e (och lite av nästa), starkare ju högre styrka (0–1)
export function motLek(e, styrka, slump = Math.random) {
  const egna = serieKort(e), andra = serieKort((e + 3) % 5);
  const ut = [];
  const steg = (s) => { const p3 = 0.05 + styrka * 0.45, p2 = 0.3 + styrka * 0.25; const r = slump(); return r < p3 ? 3 : r < p3 + p2 ? 2 : 1; };
  for (let i = 0; i < 8; i++) {
    const pool = (i < 6 ? egna : andra).filter((c) => c.steg === steg() && !ut.includes(c.id));
    const c = pool.length ? pool[Math.floor(slump() * pool.length)] : (i < 6 ? egna : andra).find((x) => !ut.includes(x.id));
    if (c) ut.push(c.id);
  }
  // minst tre kort som kostar 1, annars blir första rundan tom
  const ettor = ut.filter((id) => KORT[id].kost === 1).length;
  for (let k = ettor; k < 3; k++) { const i = ut.findIndex((id) => KORT[id].kost > 1); const ny = (i < 6 ? egna : andra).find((c) => c.kost === 1 && !ut.includes(c.id)); if (i >= 0 && ny) ut[i] = ny.id; }
  return ut;
}

// ny duell. o = { lek, motLek, bonusar?, fro, styrka }
export function nyDuell(o) {
  const slump = slumpFran(o.fro ?? (Math.random() * 1e9));
  const bon = o.bonusar || [0, 1, 2].map(() => { const r = slump(); return r < 0.4 ? { typ: 'ingen' } : r < 0.75 ? { typ: 'element', e: Math.floor(slump() * 5) } : r < 0.9 ? { typ: 'billig' } : { typ: 'en' }; });
  const sida = (lek) => { const l = blanda(lek, slump); return { lek: l.slice(HAND_START), hand: l.slice(0, HAND_START), banor: [[], [], []] }; };
  return { runda: 1, jag: sida(o.lek), mot: sida(o.motLek), bonusar: bon, laget: 'spel', lagda: [], styrka: o.styrka ?? 0.5, slump, motDrag: null, snall: !!o.snall };
}
export const energi = (D) => D.runda;
export const anvand = (D) => D.lagda.reduce((a, l) => a + KORT[l.id].kost, 0);
export const kvarEnergi = (D) => energi(D) - anvand(D);
const plats = (D, sida, b) => (D.bonusar[b].typ === 'en' ? 1 : PER_BANA) - D[sida].banor[b].length;
export function kanLagga(D, id, b) {
  if (D.laget !== 'spel' || !D.jag.hand.includes(id)) return false;
  const iBanan = D.lagda.filter((l) => l.b === b).length;
  return KORT[id].kost <= kvarEnergi(D) && plats(D, 'jag', b) - iBanan > 0;
}
export function lagg(D, id, b) {
  if (!kanLagga(D, id, b)) return false;
  D.lagda.push({ id, b });
  D.jag.hand = D.jag.hand.filter((x) => x !== id);
  return true;
}
export function angra(D) {
  const l = D.lagda.pop();
  if (l) D.jag.hand.push(l.id);
  return !!l;
}

// ---------- kraften ----------
// kraften för varje kort i en bana, och summan per sida: { jag: [k…], mot: [k…], sj, sm }
export function banKraft(D, b, extra = null) {
  const jagK = [...D.jag.banor[b], ...(extra?.jag || [])], motK = [...D.mot.banor[b], ...(extra?.mot || [])];
  const bon = D.bonusar[b];
  const bas = (id, egna, andra) => {
    const c = KORT[id];
    let k = c.kraft;
    if (andra.some((o) => slar(c.e, KORT[o].e))) k += 2;
    if (bon.typ === 'element' && bon.e === c.e) k += 2;
    if (bon.typ === 'billig' && c.kost === 1) k += 1;
    if (c.form === 'odla' && egna.length === 1) k += 2;
    if (c.form === 'mal' && b === 1) k += 2;
    k += egna.filter((o) => o !== id && KORT[o].form === 'uggla').length;
    // expansionen (s8)
    if (c.form === 'krabba' && b !== 1) k += 1;
    if (c.form === 'hjort') k += egna.length - 1;
    if (c.form === 'groda' && andra.length > egna.length) k += 2;
    if (c.form === 'katt' && andra.length === 0) k += 2;
    return k;
  };
  const kj = jagK.map((id) => bas(id, jagK, motK)), km = motK.map((id) => bas(id, motK, jagK));
  // räven: -1 på det starkaste motståndarkortet, en gång per räv
  // krabbans skal: räven väljer bland korten som inte är krabbor
  const rav = (egna, andraK, andraId) => { for (const id of egna) if (KORT[id].form === 'rav') { const ok = andraK.map((x, i) => (KORT[andraId[i]].form === 'krabba' ? -Infinity : x)); const max = Math.max(...ok); if (max > -Infinity) andraK[ok.indexOf(max)] -= 1; } };
  rav(jagK, km, motK); rav(motK, kj, jagK);
  // ormens gift: -1 på varje motståndarkort i banan, en gång per orm
  const orm = (egna, andraK) => { for (const id of egna) if (KORT[id].form === 'orm') for (let i = 0; i < andraK.length; i++) andraK[i] -= 1; };
  orm(jagK, km); orm(motK, kj);
  const sj = kj.reduce((a, x) => a + Math.max(0, x), 0), sm = km.reduce((a, x) => a + Math.max(0, x), 0);
  return { jag: kj, mot: km, sj, sm };
}
export function stallning(D) {
  const banor = [0, 1, 2].map((b) => banKraft(D, b));
  const vinn = banor.map((k) => (k.sj > k.sm ? 1 : k.sj < k.sm ? -1 : 0));
  return { banor, vinn, jag: vinn.filter((v) => v > 0).length, mot: vinn.filter((v) => v < 0).length, sj: banor.reduce((a, k) => a + k.sj, 0), sm: banor.reduce((a, k) => a + k.sm, 0) };
}

// ---------- motståndaren ----------
// väljer drag för rundan: provar alla sätt att lägga 0–3 kort och tar det bästa (med lite slump efter styrkan)
function motVal(D) {
  const hand = D.mot.hand, e = energi(D), alla = [];
  const prova = (i, kvar, valda) => {
    alla.push(valda.slice());
    for (let j = i; j < hand.length; j++) {
      const id = hand[j];
      if (KORT[id].kost > kvar) continue;
      for (let b = 0; b < 3; b++) {
        const iB = valda.filter((v) => v.b === b).length;
        if (plats(D, 'mot', b) - iB <= 0) continue;
        valda.push({ id, b }); prova(j + 1, kvar - KORT[id].kost, valda); valda.pop();
      }
    }
  };
  prova(0, e, []);
  // lärduellen (rapporten m3): tills spelaren har vunnit en gång lägger motståndaren bara sitt svagaste ettkort
  if (D.snall) {
    const ettor = hand.filter((id) => KORT[id].kost === 1).sort((a, b) => KORT[a].kraft - KORT[b].kraft);
    // banan där spelaren redan är starkast (med rundans kort), så att de andra banorna förblir spelarens
    const kraft = [0, 1, 2].map((b) => banKraft(D, b, { jag: D.lagda.filter((l) => l.b === b).map((l) => l.id) }).sj);
    const b = [0, 1, 2].filter((x) => plats(D, 'mot', x) > 0).sort((x, y) => kraft[y] - kraft[x])[0];
    return ettor.length && b != null ? [{ id: ettor[0], b }] : [];
  }
  const varde = (val) => {
    let p = 0;
    for (let b = 0; b < 3; b++) {
      const k = banKraft(D, b, { mot: val.filter((v) => v.b === b).map((v) => v.id) });
      const d = k.sm - k.sj;
      p += d > 0 ? 10 + Math.min(d, 4) : d === 0 ? 2 : Math.max(d, -6);
    }
    p += val.reduce((a, v) => a + KORT[v.id].kost, 0) * (D.runda === RUNDOR ? 3 : 1.5);
    return p + (D.slump() - 0.5) * (1 - D.styrka) * 14;
  };
  let bast = [], bv = -1e9;
  for (const v of alla) { const x = varde(v); if (x > bv) { bv = x; bast = v; } }
  return bast;
}

// spelaren trycker «Klar»: båda sidornas kort läggs i banorna. Svarar med vad som lades (för vändningen).
export function klar(D) {
  if (D.laget !== 'spel') return null;
  const mv = motVal(D);
  for (const l of D.lagda) D.jag.banor[l.b].push(l.id);
  for (const l of mv) { D.mot.banor[l.b].push(l.id); D.mot.hand = D.mot.hand.filter((x) => x !== l.id); }
  const rundan = { jag: D.lagda.slice(), mot: mv };
  D.lagda = [];
  if (D.runda >= RUNDOR) { D.laget = 'slut'; D.resultat = stallning(D); D.resultat.vann = D.resultat.jag > D.resultat.mot || (D.resultat.jag === D.resultat.mot && D.resultat.sj > D.resultat.sm); }
  else {
    D.runda++;
    for (const s of ['jag', 'mot']) if (D[s].lek.length) D[s].hand.push(D[s].lek.shift());
  }
  return rundan;
}
