// TCG Card Shop – korten i det påhittade kortspelet Glimmerbeasts. 75 kort i version 1.0: fem element (en serie per
// element) × fem kroppar × tre steg. Allt räknas fram här, så att grafiken (grafik.js), duellen, albumet och
// butiken läser samma data. Kortets id = e * 15 + k * 3 + (steg - 1), alltså 0–74.
//
//   KORT[id] = { id, e, k, steg, namn, sallsynt, kost, kraft, form, varde }
//   e: 0 eld, 1 mossa, 2 storm, 3 tid (tidvatten), 4 skugga · k: 0 ödla, 1 björn, 2 uggla, 3 mal, 4 räv
//   sallsynt: 'vanlig' | 'ovanlig' | 'sallsynt' | 'glans' | 'legend'
//   form: kroppens egenskap i duellen (se FORMER)

export const ANTAL = 75;
export const SERIER = 5;

// elementen: namn, kort namn på serien och färgramp (ljus → mörk) för ram, paket och låda
export const ELEMENT = [
  { id: 'eld', namn: ['Fire', 'Eld'], serie: ['Ember Series', 'Glödserien'], ramp: ['#ffd08a', '#f2934a', '#d9643a', '#a8402c', '#6e2a24'] },
  { id: 'mossa', namn: ['Moss', 'Mossa'], serie: ['Moss Series', 'Mosserien'], ramp: ['#d6ec8a', '#9ccc5a', '#6aa646', '#477a38', '#2e5230'] },
  { id: 'storm', namn: ['Storm', 'Storm'], serie: ['Storm Series', 'Stormserien'], ramp: ['#fff0a0', '#f2c84a', '#c99a32', '#8c6a2a', '#5a4428'] },
  { id: 'tid', namn: ['Tide', 'Tidvatten'], serie: ['Tide Series', 'Tidvattenserien'], ramp: ['#b8ecf4', '#6cc4e4', '#3e92c8', '#2a64a0', '#1e3e6e'] },
  { id: 'skugga', namn: ['Shadow', 'Skugga'], serie: ['Shadow Series', 'Skuggserien'], ramp: ['#e2c4f0', '#b086d0', '#7a4f9a', '#54356e', '#2c1d2e'] },
];
// elementcirkeln: varje element är starkt mot nästa (eld bränner mossa, mossa jordar stormen, stormen piskar
// tidvattnet, tidvattnet sköljer bort skuggan, skuggan kväver elden)
export const slar = (a, b) => (a + 1) % 5 === b;

// kropparna: namnet i varje steg (egennamn, översätts inte) och vilket element kroppen hör hemma i
export const KROPP = [
  { id: 'odla', steg: ['Newt', 'Lizard', 'Drake'] },
  { id: 'bjorn', steg: ['Cub', 'Bear', 'Ursa'] },
  { id: 'uggla', steg: ['Owlet', 'Owl', 'Roc'] },
  { id: 'mal', steg: ['Fry', 'Catfish', 'Leviathan'] },
  { id: 'rav', steg: ['Kit', 'Fox', 'Vulpex'] },
];
// förled per element och steg: Ember Newt, Blaze Lizard, Inferno Drake …
const FORLED = [
  ['Ember', 'Blaze', 'Inferno'],
  ['Moss', 'Fern', 'Grove'],
  ['Gust', 'Storm', 'Thunder'],
  ['Drip', 'Tide', 'Abyss'],
  ['Dusk', 'Shade', 'Umbra'],
];

// egenskaperna i duellen, en per kropp (text som visas på kortet och i duellen)
export const FORMER = {
  odla: { namn: ['Lone hunter', 'Ensam jägare'], text: ['+2 if it is alone on your side of the lane.', '+2 om det är ensamt på din sida av banan.'] },
  bjorn: { namn: ['Sturdy', 'Stadig'], text: ['A strong body. No special trick.', 'En stark kropp. Inget extra knep.'] },
  uggla: { namn: ['Wise friend', 'Vis vän'], text: ['+1 to your other card in the same lane.', '+1 till ditt andra kort i samma bana.'] },
  mal: { namn: ['Deep current', 'Djup ström'], text: ['+2 in the middle lane.', '+2 i mittenbanan.'] },
  rav: { namn: ['Trickster', 'Skojare'], text: ['-1 to the strongest enemy card in the lane.', '-1 på det starkaste motståndarkortet i banan.'] },
};

export const SALLSYNT = {
  vanlig: { namn: ['Common', 'Vanlig'], varde: 2, farg: '#b0a898' },
  ovanlig: { namn: ['Uncommon', 'Ovanlig'], varde: 6, farg: '#6aa646' },
  sallsynt: { namn: ['Rare', 'Sällsynt'], varde: 25, farg: '#3e92c8' },
  glans: { namn: ['Shiny', 'Glans'], varde: 90, farg: '#b086d0' },
  legend: { namn: ['Legendary', 'Legendarisk'], varde: 240, farg: '#f2b33d' },
};
export const GLANSER = (s) => s === 'glans' || s === 'legend';

// paketet: tre vanliga, ett ovanligt och en sällsynt plats. Oddsen för den sällsynta platsen står på paketet (3.1.1).
export const ODDS = { sallsynt: 0.70, glans: 0.22, legend: 0.08 };

function skapa() {
  const ut = [];
  for (let e = 0; e < 5; e++) for (let k = 0; k < 5; k++) for (let s = 1; s <= 3; s++) {
    const id = e * 15 + k * 3 + (s - 1), kropp = KROPP[k].id;
    let sallsynt = s === 1 ? 'vanlig' : s === 2 ? 'ovanlig' : 'sallsynt';
    if (s === 3 && k === e) sallsynt = 'legend';                 // elementets egen varelse: eldödlan, mossbjörnen …
    else if (s === 3 && k === (e + 2) % 5) sallsynt = 'glans';
    const kost = s;
    let kraft = s === 1 ? 2 : s === 2 ? 4 : 6;
    if (kropp === 'bjorn') kraft += 1;                            // björnen har ingen egenskap men mer kraft
    if (s === 1 && (k + e) % 2 === 0) kraft += 1;                 // lite spridning bland de vanliga
    if (sallsynt === 'glans') kraft += 1;
    if (sallsynt === 'legend') kraft += 2;
    ut.push({
      id, e, k, steg: s, namn: `${FORLED[e][s - 1]} ${KROPP[k].steg[s - 1]}`, sallsynt, kost, kraft, form: kropp,
      varde: Math.round(SALLSYNT[sallsynt].varde * (1 + e * 0.25)),
    });
  }
  return ut;
}
export const KORT = skapa();
export const serieKort = (e) => KORT.slice(e * 15, e * 15 + 15);
export const kortAv = (e, sallsynt) => serieKort(e).filter((c) => c.sallsynt === sallsynt);
export const elementNamn = (e) => ELEMENT[e].namn;

// ett paket ur serien e: fem kort, den sällsynta platsen sist (den som glänser). slump() = Math.random som standard.
export function oppnaPaket(e, slump = Math.random) {
  const valj = (lista) => lista[Math.floor(slump() * lista.length) % lista.length];
  const r = slump();
  const topp = r < ODDS.legend ? 'legend' : r < ODDS.legend + ODDS.glans ? 'glans' : 'sallsynt';
  return [valj(kortAv(e, 'vanlig')), valj(kortAv(e, 'vanlig')), valj(kortAv(e, 'vanlig')), valj(kortAv(e, 'ovanlig')), valj(kortAv(e, topp))].map((c) => c.id);
}
// spelets allra första paket (guiden): tre vanliga, en ny ovanlig (Blaze Owl) och det glänsande Inferno Roc, så att
// kroken alltid sker
export const FORSTA_PAKETET = [0, 6, 12, 7, 8];

// startleken: åtta eldkort som butiksägaren redan har (5 vanliga, 2 ovanliga, 1 sällsynt)
export const STARTLEK = [0, 3, 6, 9, 12, 1, 4, 5];
