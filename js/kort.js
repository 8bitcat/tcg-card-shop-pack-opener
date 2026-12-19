// TCG Card Shop – korten i det påhittade kortspelet Glimmerbeasts. 75 kort i version 1.0: fem element (en serie per
// element) × fem kroppar × tre steg. Allt räknas fram här, så att grafiken (grafik.js), duellen, albumet och
// butiken läser samma data. Kortets id = e * 15 + k * 3 + (steg - 1), alltså 0–74.
//
//   KORT[id] = { id, e, k, steg, namn, sallsynt, kost, kraft, form, varde }
//   e: 0 eld, 1 mossa, 2 storm, 3 tid (tidvatten), 4 skugga · k: 0 ödla, 1 björn, 2 uggla, 3 mal, 4 räv
//   sallsynt: 'vanlig' | 'ovanlig' | 'sallsynt' | 'glans' | 'legend'
//   form: kroppens egenskap i duellen (se FORMER)

export const ANTAL = 180;     // albumet: grundserierna (0–74), Stjärnfallet (135–209) och de nya serierna (210–239)
export const BAS = 75;
// expansionen (rapporten s8): de 75 korten som återstår av konceptets 150. Serie 5 i butiken, fem nya kroppar
// (krabba, hjort, groda, orm, katt) i alla fem element. Kortens id = 135 + e * 15 + (k - 5) * 3 + (steg - 1).
export const EXP_START = 135, EXP = 5;
// de nya serierna (Carl 19 dec: «lägg i flera serier med korten»): serie 6 Kristall och 7 Korall, 15 kort var,
// id 210–239. Fem kroppar per serie ur alla tio, egna färger (som temakorten) och elementen blandade.
export const NY_START = 210;
export const NYA_SERIER = [
  { serie: 6, kroppar: [0, 2, 5, 7, 9], forled: ['Shard', 'Prism', 'Diamond'],
    ramp: ['#f0f4ff', '#c4c8f8', '#9090e0', '#6458b0', '#3a3070'],
    vf: { kropp: ['#eef0ff', '#c8c4f8', '#9a90e4', '#6a5cb4'], mage: ['#ffffff', '#f0f8ff', '#cce4f8', '#94b4dc'], dek: ['#e0fff8', '#9cf0e4', '#58c8c0', '#2e8a94'], ram: ['#b4b4ec', '#8a84d0', '#6458b0', '#443a80'] } },
  { serie: 7, kroppar: [1, 3, 4, 6, 8], forled: ['Reef', 'Coral', 'Atoll'],
    ramp: ['#ffe8e0', '#ffa894', '#e8706c', '#a8485a', '#5e2a3e'],
    vf: { kropp: ['#ffdcd0', '#ffa090', '#e0686a', '#a04456'], mage: ['#fff8ec', '#ffe8d8', '#f8c4b0', '#d08c80'], dek: ['#c8fff0', '#78e8d0', '#38b4a8', '#1e7a7a'], ram: ['#f4a090', '#d0706c', '#a04c58', '#6e3040'] } },
];
export const nyIndex = (e) => NYA_SERIER.findIndex((n) => n.serie === e);
export const iAlbumet = (id) => id < BAS || (id >= EXP_START && id < NY_START + NYA_SERIER.length * 15);
// månadens glansserie (rapporten s2, grundregel 11): ett tema per årstid, 15 glittrande kort var, id 75–134.
// Händelsen löper en kalendermånad; temat följer årstiden, så samlingen fortsätter månad för månad.
//   e = elementet korten räknas som i duellen, ramp = kort och paket, vf = varelsens färger (grafik.js)
export const TEMA_START = 75;
export const TEMAN = [
  { id: 'frost', namn: ['Frost Glimmer', 'Frostglans'], forled: ['Frost', 'Rime', 'Aurora'], e: 3,
    ramp: ['#f4fcff', '#bfe6f4', '#86bede', '#5a86b8', '#34507e'],
    vf: { kropp: ['#f4fcff', '#c4e6f6', '#8cc0e0', '#5a86b8'], mage: ['#ffffff', '#eaf6fc', '#c0dcec', '#8aaecc'], dek: ['#ffe0f4', '#e0b4f0', '#a888dc', '#6a5aa8'], ram: ['#a8c8e0', '#7a9cc4', '#5474a0', '#38507a'] } },
  { id: 'blom', namn: ['Bloom Glimmer', 'Blomsterglans'], forled: ['Petal', 'Blossom', 'Verdant'], e: 1,
    ramp: ['#ffe4f0', '#f6a8c8', '#d8709e', '#a04a78', '#5e2c4a'],
    vf: { kropp: ['#ffd8e8', '#f4a4c4', '#d0709c', '#9a4a74'], mage: ['#fff8ec', '#fce4ec', '#f0c0d0', '#c08ca0'], dek: ['#e8f8a8', '#b4e070', '#74b048', '#467a30'], ram: ['#e8a4c0', '#c07498', '#94507a', '#6a3858'] } },
  { id: 'sol', namn: ['Sun Glimmer', 'Solglans'], forled: ['Sunny', 'Solar', 'Zenith'], e: 2,
    ramp: ['#fff8c8', '#ffd860', '#f0a830', '#b87420', '#6e4416'],
    vf: { kropp: ['#fff4b8', '#ffd860', '#f0a830', '#b87420'], mage: ['#fffaf0', '#fff0c8', '#f8d898', '#d0a868'], dek: ['#ffffff', '#fff0a0', '#ffb84a', '#e07a2a'], ram: ['#f0c860', '#d09a38', '#a06e28', '#70481e'] } },
  { id: 'skord', namn: ['Harvest Glimmer', 'Skördeglans'], forled: ['Acorn', 'Amber', 'Harvest'], e: 0,
    ramp: ['#ffe0b0', '#e8a868', '#c07440', '#8a4a2a', '#52301e'],
    vf: { kropp: ['#f8d8a0', '#e0a060', '#b06e3a', '#7a4626'], mage: ['#fff2d8', '#f6dca8', '#d8b078', '#a07a4c'], dek: ['#ffe080', '#e8a040', '#c0602a', '#7a3420'], ram: ['#d8a070', '#b07448', '#844e30', '#5a3420'] } },
];
// temat just nu: dec–feb frost, mar–maj blom, jun–aug sol, sep–nov skörd
export const temaNu = (d = new Date()) => Math.floor(((d.getMonth() + 1) % 12) / 3);
export const SERIER = 8;   // fem grundserier, expansionen och Kristall + Korall
export const SERIE_ID = [0, 1, 2, 3, 4, 5, 6, 7];

// elementen: namn, kort namn på serien och färgramp (ljus → mörk) för ram, paket och låda
export const ELEMENT = [
  { id: 'eld', namn: ['Fire', 'Eld'], serie: ['Ember Series', 'Glödserien'], ramp: ['#ffd08a', '#f2934a', '#d9643a', '#a8402c', '#6e2a24'] },
  { id: 'mossa', namn: ['Moss', 'Mossa'], serie: ['Moss Series', 'Mosserien'], ramp: ['#d6ec8a', '#9ccc5a', '#6aa646', '#477a38', '#2e5230'] },
  { id: 'storm', namn: ['Storm', 'Storm'], serie: ['Storm Series', 'Stormserien'], ramp: ['#fff0a0', '#f2c84a', '#c99a32', '#8c6a2a', '#5a4428'] },
  { id: 'tid', namn: ['Tide', 'Tidvatten'], serie: ['Tide Series', 'Tidvattenserien'], ramp: ['#b8ecf4', '#6cc4e4', '#3e92c8', '#2a64a0', '#1e3e6e'] },
  { id: 'skugga', namn: ['Shadow', 'Skugga'], serie: ['Shadow Series', 'Skuggserien'], ramp: ['#e2c4f0', '#b086d0', '#7a4f9a', '#54356e', '#2c1d2e'] },
  // serie 5 är expansionen (inget eget element: korten har elementen 0–4)
  { id: 'stjarna', namn: ['Starfall', 'Stjärnfall'], serie: ['Starfall', 'Stjärnfallet'], ramp: ['#fff4b0', '#8ca8f8', '#4a5cd0', '#2e3490', '#1a1a50'] },
  // serie 6 och 7: Kristall och Korall (korten har elementen 0–4)
  { id: 'kristall', namn: ['Crystal', 'Kristall'], serie: ['Crystal Series', 'Kristallserien'], ramp: ['#f0f4ff', '#c4c8f8', '#9090e0', '#6458b0', '#3a3070'] },
  { id: 'korall', namn: ['Coral', 'Korall'], serie: ['Coral Series', 'Korallserien'], ramp: ['#ffe8e0', '#ffa894', '#e8706c', '#a8485a', '#5e2a3e'] },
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
  { id: 'krabba', steg: ['Nipper', 'Crab', 'Carcinos'] },
  { id: 'hjort', steg: ['Fawn', 'Stag', 'Monarch'] },
  { id: 'groda', steg: ['Tadpole', 'Frog', 'Toadking'] },
  { id: 'orm', steg: ['Wyrmling', 'Serpent', 'Wyrm'] },
  { id: 'katt', steg: ['Kitten', 'Lynx', 'Panthera'] },
];
// förled per element och steg: Ember Newt, Blaze Lizard, Inferno Drake …
const FORLED = [
  ['Ember', 'Blaze', 'Inferno'],
  ['Moss', 'Fern', 'Grove'],
  ['Gust', 'Storm', 'Thunder'],
  ['Drip', 'Tide', 'Abyss'],
  ['Dusk', 'Shade', 'Umbra'],
];
// expansionens förled: Spark Nipper, Flare Crab, Nova Carcinos …
const FORLED_EXP = [
  ['Spark', 'Flare', 'Nova'],
  ['Sprout', 'Bramble', 'Elder'],
  ['Zap', 'Volt', 'Tempest'],
  ['Ripple', 'Current', 'Maelstrom'],
  ['Gloom', 'Phantom', 'Eclipse'],
];

// förmågorna i duellen, en per kropp (Carl 19 dec). Texten visas på kortet och i duellen.
export const FORMER = {
  odla: { namn: ['Quick', 'Snabb'], text: ['Can attack the same turn you play it.', 'Kan anfalla samma tur som du lägger ut det.'] },
  bjorn: { namn: ['Guard', 'Vakt'], text: ['Enemies must attack the Guard first.', 'Motståndaren måste anfalla vakten först.'] },
  uggla: { namn: ['Wise friend', 'Vis vän'], text: ['When played: your other cards get +1 attack.', 'När det läggs ut: dina andra kort får +1 i anfall.'] },
  mal: { namn: ['Shield', 'Sköld'], text: ['The first hit it takes does no damage.', 'Första träffen det tar gör ingen skada.'] },
  rav: { namn: ['Trickster', 'Skojare'], text: ['When played: 2 damage to the strongest enemy card.', 'När det läggs ut: 2 skada på motståndarens starkaste kort.'] },
  krabba: { namn: ['Hard shell', 'Hårt skal'], text: ['Takes 1 less damage from every hit.', 'Tar 1 mindre skada av varje träff.'] },
  hjort: { namn: ['Herd', 'Flock'], text: ['+1 attack for each of your other cards.', '+1 i anfall för varje annat eget kort.'] },
  groda: { namn: ['Leap', 'Språng'], text: ['Can jump past a Guard and hit the hero.', 'Kan hoppa förbi en vakt och träffa hjälten.'] },
  orm: { namn: ['Venom', 'Gift'], text: ['Any card it damages is knocked out.', 'Ett kort som det skadar slås ut.'] },
  katt: { namn: ['Prowler', 'Smygare'], text: ['Cannot be attacked until it attacks.', 'Kan inte anfallas förrän det har anfallit.'] },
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
      varde: Math.round(SALLSYNT[sallsynt].varde * (1 + e * 0.25)), serie: e,
    });
  }
  // plats för temakorten (75–134) innan expansionen, så att id:na blir index i KORT
  const exp = [];
  for (let e = 0; e < 5; e++) for (let k = 5; k < 10; k++) for (let s = 1; s <= 3; s++) {
    const id = EXP_START + e * 15 + (k - 5) * 3 + (s - 1), kropp = KROPP[k].id;
    let sallsynt = s === 1 ? 'vanlig' : s === 2 ? 'ovanlig' : 'sallsynt';
    if (s === 3 && k - 5 === e) sallsynt = 'legend';
    else if (s === 3 && k - 5 === (e + 2) % 5) sallsynt = 'glans';
    let kraft = s === 1 ? 2 : s === 2 ? 4 : 6;
    if (kropp === 'orm' || kropp === 'krabba') kraft -= s === 1 ? 0 : 1;   // giftet och skalet är starka knep
    if (s === 1 && (k + e) % 2 === 1) kraft += 1;
    if (sallsynt === 'glans') kraft += 1;
    if (sallsynt === 'legend') kraft += 2;
    exp.push({ id, e, k, steg: s, namn: `${FORLED_EXP[e][s - 1]} ${KROPP[k].steg[s - 1]}`, sallsynt, kost: s, kraft, form: kropp, exp: true, serie: EXP,
      varde: Math.round(SALLSYNT[sallsynt].varde * 2.4) });
  }
  // temakorten: steg 1 ovanliga, steg 2 sällsynta, steg 3 glans (temaelementets egen kropp legendarisk)
  TEMAN.forEach((tm, m) => {
    for (let k = 0; k < 5; k++) for (let s = 1; s <= 3; s++) {
      const sallsynt = s === 1 ? 'ovanlig' : s === 2 ? 'sallsynt' : k === tm.e ? 'legend' : 'glans';
      let kraft = (s === 1 ? 3 : s === 2 ? 5 : 7) + (KROPP[k].id === 'bjorn' ? 1 : 0) + (sallsynt === 'legend' ? 1 : 0);
      ut.push({ id: TEMA_START + m * 15 + k * 3 + (s - 1), e: tm.e, k, steg: s, namn: `${tm.forled[s - 1]} ${KROPP[k].steg[s - 1]}`, sallsynt, kost: s, kraft, form: KROPP[k].id, tema: m,
        varde: Math.round(SALLSYNT[sallsynt].varde * 1.6) });
    }
  });
  // Kristall och Korall
  const ny = [];
  NYA_SERIER.forEach((ns, n) => ns.kroppar.forEach((k, i) => { for (let s = 1; s <= 3; s++) {
    const e = (i + n * 2) % 5, kropp = KROPP[k].id;
    const sallsynt = s === 1 ? 'vanlig' : s === 2 ? 'ovanlig' : i === 0 ? 'legend' : i === 2 ? 'glans' : 'sallsynt';
    let kraft = (s === 1 ? 2 : s === 2 ? 4 : 6) + (kropp === 'bjorn' ? 1 : 0) + (s === 1 && i % 2 === 0 ? 1 : 0);
    if (sallsynt === 'glans') kraft += 1;
    if (sallsynt === 'legend') kraft += 2;
    ny.push({ id: NY_START + n * 15 + i * 3 + (s - 1), e, k, steg: s, namn: `${ns.forled[s - 1]} ${KROPP[k].steg[s - 1]}`, sallsynt, kost: s, kraft, form: kropp, serie: ns.serie, ny: n,
      varde: Math.round(SALLSYNT[sallsynt].varde * (2.6 + n * 0.4)) });
  } }));
  return ut.concat(exp, ny);
}
// kortets egna färger: temakorten och de nya serierna (null = elementets färger)
export const stilAv = (c) => (c.tema != null ? TEMAN[c.tema] : c.ny != null ? NYA_SERIER[c.ny] : null);

// anfall och liv i duellen, räknat ur kraften och förmågan
export function statsAv(id) {
  const c = KORT[id];
  // grunden per steg (dyrare kort är lite effektivare), sedan kroppens och sällsynthetens extra kraft
  const bas = [null, [1, 2], [3, 4], [4, 7]][c.steg], extra = Math.max(0, c.kraft - c.steg * 2);
  let atk = bas[0] + Math.ceil(extra / 2), liv = bas[1] + Math.floor(extra / 2);
  if (c.form === 'odla') liv -= 1;
  if (c.form === 'bjorn') { atk -= 1; liv += 1; }
  if (c.form === 'orm') atk = Math.max(1, atk - 1);
  if (c.form === 'katt' || c.form === 'groda') liv -= 1;
  return { atk: Math.max(1, atk), liv: Math.max(1, liv) };
}
export const EXP_MASKOT = EXP_START + 2 * 15 + 4 * 3;   // Zap Kitten på paketet
export const KORT = skapa();
export const serieKort = (e) => (e === EXP ? KORT.slice(EXP_START, EXP_START + 75) : e > EXP ? KORT.slice(NY_START + (e - 6) * 15, NY_START + (e - 5) * 15) : KORT.slice(e * 15, e * 15 + 15));
// seriens maskot (på paketet): elementets egen varelse, Zap Kitten i Stjärnfallet, seriens legend i de nya
export const maskot = (e) => (e === EXP ? EXP_MASKOT : e > EXP ? NY_START + (e - 6) * 15 : e * 15 + e * 3);
export const kortAv = (e, sallsynt) => serieKort(e).filter((c) => c.sallsynt === sallsynt);
export const temaKort = (m) => KORT.slice(TEMA_START + m * 15, TEMA_START + m * 15 + 15);
export const TEMA_ODDS = { legend: 0.15 };
// ett glanspaket: tre steg 1, ett steg 2 och sist ett glans- eller legendariskt kort (oddsen står i rutan)
export function oppnaTemaPaket(m, slump = Math.random) {
  const lista = temaKort(m), valj = (f) => { const l = lista.filter(f); return l[Math.floor(slump() * l.length) % l.length].id; };
  const topp = slump() < TEMA_ODDS.legend ? 'legend' : 'glans';
  return [valj((c) => c.steg === 1), valj((c) => c.steg === 1), valj((c) => c.steg === 1), valj((c) => c.steg === 2), valj((c) => c.sallsynt === topp)];
}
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
