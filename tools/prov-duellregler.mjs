// Prov av duellreglerna (Carl 19 dec, tur för tur med liv): många dueller mellan en enkel spelare och motståndaren.
// node tools/prov-duellregler.mjs → vinstandel per styrka, turer per duell, och att varje duell tar slut.
import * as R from '../js/duell.js';
import { KORT, STARTLEK, statsAv } from '../js/kort.js';
function spelare(D, klok) {
  // lägger dyraste kortet som går, anfaller sedan: byter om det lönar sig, annars hjälten
  for (let n = 0; n < 20; n++) {
    const kan = D.jag.hand.filter((id) => R.kanSpela(D, 'jag', id)).sort((a, b) => KORT[b].kost - KORT[a].kost);
    if (!kan.length) break; R.spela(D, 'jag', kan[0]);
  }
  for (let n = 0; n < 10; n++) {
    const k = D.jag.bord.find((x) => R.kanAnfalla(D, 'jag', x.uid)); if (!k) break;
    const mal = R.malFor(D, 'jag', k.uid);
    let val = 'hjalte';
    if (!mal.includes('hjalte') || klok) { const t = D.mot.bord.filter((x) => mal.includes(x.uid)).sort((a, b) => a.liv - b.liv)[0]; if (t && (klok ? R.skadaMot(D, 'jag', k, t) >= t.liv : true)) val = t.uid; }
    if (!mal.includes(val)) val = mal[0];
    if (val == null) { k.redo = false; continue; }
    R.anfallMed(D, 'jag', k.uid, val);
  }
}
const ut = [];
let fel = 0;
for (const [styrka, snall] of [[0.08, true], [0.08, false], [0.3, false], [0.6, false], [0.9, false]]) {
  for (const klok of [false, true]) {
    let v = 0, o = 0, turer = 0;
    const N = 400;
    for (let i = 0; i < N; i++) {
      const D = R.nyDuell({ lek: STARTLEK.slice(), motLek: R.motLek(0, styrka, R.slumpFran(i + 7)), fro: i + 1, styrka, snall });
      let steg = 0;
      while (D.laget === 'spel' && steg++ < 2000) {
        if (D.vem === 'jag') { spelare(D, klok); if (D.laget === 'spel') R.slutaTur(D); }
        else R.motSteg(D);
      }
      if (D.laget !== 'slut') { fel++; continue; }
      if (D.resultat.vann) v++; if (D.resultat.oavgjort) o++; turer += D.resultat.turer;
    }
    ut.push(`styrka ${styrka}${snall ? ' (snäll)' : ''} ${klok ? 'klok  ' : 'enkel '} vinst ${Math.round(v / N * 100)} %  oavgjort ${o}  turer ${(turer / N).toFixed(1)}`);
  }
}
console.log(ut.join('\n'));
console.log('statistik steg 1–3:', [1, 2, 3].map((s) => KORT.filter((c) => c.steg === s).map((c) => statsAv(c.id)).reduce((a, x) => [a[0] + x.atk, a[1] + x.liv], [0, 0]).map((x) => (x / KORT.filter((c) => c.steg === s).length).toFixed(1)).join('/')).join('  '));
// varje förmåga för sig
const id = (namn) => KORT.find((c) => c.namn === namn).id;
const bord = (jag, mot) => {
  const D = R.nyDuell({ lek: STARTLEK.slice(), motLek: STARTLEK.slice(), fro: 3, styrka: 0.5 });
  D.jag.hand = []; D.mot.hand = []; D.jag.energi = D.jag.maxEnergi = 5;
  for (const n of jag) { D.jag.hand.push(id(n)); R.spela(D, 'jag', id(n)); }
  D.vem = 'mot'; D.mot.energi = 5;
  for (const n of mot) { D.mot.hand.push(id(n)); R.spela(D, 'mot', id(n)); }
  D.vem = 'jag'; for (const k of D.jag.bord) k.redo = true;
  return D;
};
const F = [];
const prov = (namn, ok) => { F.push(`${ok ? '✓' : '✗'} ${namn}`); if (!ok) fel++; };
{ const D = R.nyDuell({ lek: STARTLEK.slice(), motLek: STARTLEK.slice(), fro: 3, styrka: 0.5 }); D.jag.hand = [id('Ember Newt')]; R.spela(D, 'jag', id('Ember Newt')); prov('Snabb anfaller direkt', R.kanAnfalla(D, 'jag', D.jag.bord[0].uid)); }
{ const D = bord(['Blaze Lizard'], ['Ember Cub', 'Moss Kit']); prov('Vakt: bara vakten är mål', R.malFor(D, 'jag', D.jag.bord[0].uid).length === 1); }
{ const D = bord(['Spark Tadpole'], ['Ember Cub']); D.jag.bord[0].redo = true; prov('Språng når hjälten förbi vakten', R.malFor(D, 'jag', D.jag.bord[0].uid).includes('hjalte')); }
{ const D = bord(['Blaze Lizard', 'Ember Owlet'], []); prov('Vis vän ger +1', D.jag.bord[0].atk === statsAv(id('Blaze Lizard')).atk + 1); }
{ const D = bord(['Blaze Lizard'], ['Ember Fry']); const m = D.mot.bord[0]; R.anfallMed(D, 'jag', D.jag.bord[0].uid, m.uid); prov('Sköld tar första träffen', m.liv === m.max && !m.skold); }
{ const D = bord([], ['Blaze Bear']); const fore = D.mot.bord[0].liv; D.jag.hand = [id('Ember Kit')]; R.spela(D, 'jag', id('Ember Kit')); prov('Skojare gör 2 skada', D.mot.bord[0].liv === fore - 2); }
{ const D = bord(['Ember Newt'], ['Spark Nipper']); const m = D.mot.bord[0], fore = m.liv; R.anfallMed(D, 'jag', D.jag.bord[0].uid, m.uid); prov('Hårt skal tar 1 mindre', fore - m.liv === Math.max(0, statsAv(id('Ember Newt')).atk + (0) - 1)); }
{ const D = bord(['Spark Fawn', 'Ember Newt', 'Moss Newt'], []); prov('Flock +1 per annat kort', R.anfall(D, 'jag', D.jag.bord[0]) === statsAv(id('Spark Fawn')).atk + 2); }
{ const D = bord(['Spark Wyrmling'], ['Inferno Ursa']); R.anfallMed(D, 'jag', D.jag.bord[0].uid, D.mot.bord[0].uid); prov('Gift slår ut det det skadar', D.mot.bord.length === 0); }
{ const D = bord(['Blaze Lizard'], ['Spark Kitten']); prov('Smygare kan inte anfallas', !R.malFor(D, 'jag', D.jag.bord[0].uid).includes(D.mot.bord[0].uid)); }
{ const D = bord(['Ember Newt'], ['Moss Newt']); const m = D.mot.bord[0], fore = m.liv; R.anfallMed(D, 'jag', D.jag.bord[0].uid, m.uid); prov('Eld slår Mossa: +1 skada', fore - m.liv === statsAv(id('Ember Newt')).atk + 1 || m.liv <= 0); }
console.log(F.join('\n'));
console.log(fel ? 'UNDERKÄNT ' + fel : 'GODKÄNT');
