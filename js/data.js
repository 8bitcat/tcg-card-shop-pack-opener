// TCG Card Shop – siffrorna: serierna hos grossisten, ryktet, utbyggnaderna, stamkunderna, dagens gåva och köpen.
// Allt som går att balansera ligger här (tools/sim.mjs räknar på det).

// grossisten: en låda = 12 paket. Inköpspris per paket och rekommenderat pris på hyllan.
export const LADA = 12;
export const SERIE = [
  { inkop: 20, pris: 45, rykte: 1 },
  { inkop: 30, pris: 65, rykte: 3 },
  { inkop: 42, pris: 90, rykte: 5 },
  { inkop: 56, pris: 120, rykte: 7 },
  { inkop: 72, pris: 150, rykte: 9 },
  { inkop: 90, pris: 190, rykte: 11 },   // expansionen Stjärnfallet (s8)
  { inkop: 110, pris: 230, rykte: 13 },  // Kristallserien (Carl 19 dec)
  { inkop: 130, pris: 270, rykte: 15 },  // Korallserien
];
// prisnivåerna på hyllan: faktor på det rekommenderade priset och chansen att en kund köper
export const PRISNIVA = [
  { namn: ['Low', 'Lågt'], f: 0.8, kop: 0.95 },
  { namn: ['Fair', 'Lagom'], f: 1.0, kop: 0.75 },
  { namn: ['High', 'Högt'], f: 1.3, kop: 0.45 },
];
export const prisFor = (e, niva) => Math.round(SERIE[e].pris * PRISNIVA[niva].f);

// ryktet: erfarenhet för att gå från nivå n till n + 1
export const ryktesSteg = (n) => 25 * n + 10 * n * n;
export function rykteNiva(xp) {
  let n = 1, kvar = xp;
  while (kvar >= ryktesSteg(n) && n < 60) { kvar -= ryktesSteg(n); n++; }
  return { niva: n, i: kvar, steg: ryktesSteg(n), del: kvar / ryktesSteg(n) };
}
export const XP = { paket: 1, samlare: 5, nyttKort: 3, sida: 60, vinst: 25, forlust: 5, utmanare: 40, kvall: 60 };

// utbyggnaderna: kostnad i mynt, rykte som krävs och vad de ger
export const BYGG = {
  skylt: { namn: ['Shop sign', 'Skylt i fönstret'], text: ['+15% customers.', '+15 % kunder.'], kost: 400, rykte: 1, kunder: 0.15 },
  hylla2: { namn: ['Second shelf', 'Hylla 2'], text: ['Sell two series at once.', 'Sälj två serier samtidigt.'], kost: 1500, rykte: 3, kunder: 0.05 },
  bitrade: { namn: ['Shop assistant', 'Butiksbiträde'], text: ['Orders a box when the shelves run out, even while you are away.', 'Beställer en låda när hyllorna tar slut, även när du är borta.'], kost: 1200, rykte: 3 },
  vitrin3: { namn: ['Display slot 3', 'Vitrinplats 3'], text: ['One more card for collectors.', 'Ett kort till för samlarna.'], kost: 900, rykte: 4 },
  dekor: { namn: ['Posters and plants', 'Affischer och växter'], text: ['+20% customers.', '+20 % kunder.'], kost: 2500, rykte: 4, kunder: 0.2 },
  bord2: { namn: ['Second game table', 'Spelbord 2'], text: ['+10% customers and more duelists.', '+10 % kunder och fler duellanter.'], kost: 3500, rykte: 5, kunder: 0.1 },
  lampor: { namn: ['Warm lamps', 'Varma lampor'], text: ['+15% customers.', '+15 % kunder.'], kost: 5000, rykte: 6, kunder: 0.15 },
  hylla3: { namn: ['Third shelf', 'Hylla 3'], text: ['Sell three series at once.', 'Sälj tre serier samtidigt.'], kost: 6000, rykte: 7, kunder: 0.05 },
  vitrin4: { namn: ['Display slot 4', 'Vitrinplats 4'], text: ['One more card for collectors.', 'Ett kort till för samlarna.'], kost: 7000, rykte: 8 },
  hall: { namn: ['Tournament hall', 'Turneringshall'], text: ['+25% customers and double Friday Tournament prizes.', '+25 % kunder och dubbla priser i fredagsturneringen.'], kost: 25000, rykte: 10, kunder: 0.25 },
  // balansrundan 23 dec: byggena efter turneringshallen. De gör det roligare att vara i butiken och ökar inte försäljningen när man är borta.
  klubb: { namn: ['Collectors\' club', 'Samlarklubb'], text: ['Collectors visit more often.', 'Samlare kommer oftare.'], kost: 15000, rykte: 8 },
  express: { namn: ['Express grading', 'Expressgradering'], text: ['Graded cards are back in 30 minutes.', 'Graderade kort är tillbaka på 30 minuter.'], kost: 25000, rykte: 9 },
  klippkort: { namn: ['Loyalty cards', 'Klippkort'], text: ['More customers in the shop buy several packs.', 'Fler kunder i butiken köper flera paket.'], kost: 35000, rykte: 10 },
  gavobord: { namn: ['Gift table', 'Gåvobord'], text: ['One more free pack every day.', 'Ett gratispaket till varje dag.'], kost: 45000, rykte: 10 },
  tavla: { namn: ['Task board', 'Uppdragstavla'], text: ['The daily task gives 2 Glimmer packs.', 'Dagens uppdrag ger 2 glanspaket.'], kost: 55000, rykte: 11 },
  liga: { namn: ['Duel league', 'Duelliga'], text: ['Full rewards for 8 duel wins a day.', 'Full belöning för 8 vunna dueller om dagen.'], kost: 60000, rykte: 11 },
  glansavtal: { namn: ['Glimmer deal', 'Glansavtal'], text: ['Glimmer packs cost 450 coins.', 'Glanspaket kostar 450 mynt.'], kost: 70000, rykte: 12 },
  auktion: { namn: ['Auction evenings', 'Auktionskvällar'], text: ['Collectors make top bids twice as often.', 'Samlare lägger toppbud dubbelt så ofta.'], kost: 80000, rykte: 12 },
  affisch: { namn: ['Challenger poster', 'Utmanaraffisch'], text: ['Double coins from the daily challenger.', 'Dubbla mynt från dagens utmanare.'], kost: 85000, rykte: 13 },
  lashorna: { namn: ['Card library', 'Kortbibliotek'], text: ['New cards give double reputation.', 'Nya kort ger dubbelt rykte.'], kost: 95000, rykte: 13 },
  kassa2: { namn: ['Second till', 'Andra kassan'], text: ['Room for 8 customers at once.', 'Plats för 8 kunder samtidigt.'], kost: 130000, rykte: 14 },
  stjarna: { namn: ['Star in the city guide', 'Stjärna i stadsguiden'], text: ['Customers in the shop pay 25% more.', 'Kunder i butiken betalar 25 % mer.'], kost: 240000, rykte: 16 },
};
// förbättringarna (balansrundan 23 dec): nivåer som mynten kan gå till varje dag. Högst tre nivåer per ryktesnivå.
// Allt gäller när man är i butiken, utom grossistavtalet som sänker lådans pris. Priset för nästa nivå: nivaKost.
export const NIVA = {
  service: { namn: ['Friendly service', 'Vänlig service'], text: ['Customers in the shop pay {0}% more.', 'Kunder i butiken betalar {0} % mer.'], per: 2, bas: 220 },
  samlare: { namn: ['Collector talk', 'Samlarsnack'], text: ['Collectors bid {0}% more.', 'Samlare bjuder {0} % mer.'], per: 4, bas: 250 },
  sortering: { namn: ['Card sorting', 'Kortsortering'], text: ['Duplicates sell for {0}% more.', 'Dubbletter ger {0} % mer.'], per: 5, bas: 190 },
  duellpris: { namn: ['Duel purse', 'Duellkassa'], text: ['Duel wins give {0}% more coins.', 'Vunna dueller ger {0} % mer mynt.'], per: 5, bas: 230 },
  avtal: { namn: ['Wholesale deal', 'Grossistavtal'], text: ['Boxes cost {0}% less.', 'Lådor kostar {0} % mindre.'], per: 1, max: 25, bas: 280 },
};
export const NIVAORDNING = ['service', 'samlare', 'sortering', 'duellpris', 'avtal'];
export const NIVA_RYKTE = 2;   // förbättringarna öppnar vid rykte 2
export const nivaKost = (k, n) => Math.round(NIVA[k].bas * (n + 1) ** 1.35 / 10) * 10;   // från nivå n till n + 1
// inredningen (rapporten s6): saker på det tomma golvet. Varje sak ger lite fler kunder och står på sin egen plats.
export const INRED = {
  matta: { namn: ['Round rug', 'Rund matta'], kost: 500, rykte: 2, kunder: 0.03 },
  vaxt: { namn: ['Big plant', 'Stor växt'], kost: 800, rykte: 2, kunder: 0.03 },
  soffa: { namn: ['Sofa', 'Soffa'], kost: 1500, rykte: 3, kunder: 0.05 },
  lampa: { namn: ['Floor lamp', 'Golvlampa'], kost: 2500, rykte: 4, kunder: 0.05 },
  akvarium: { namn: ['Aquarium', 'Akvarium'], kost: 4000, rykte: 5, kunder: 0.07 },
  staty: { namn: ['Dragon statue', 'Drakstaty'], kost: 8000, rykte: 7, kunder: 0.1 },
};
export const INREDORDNING = ['matta', 'vaxt', 'soffa', 'lampa', 'akvarium', 'staty'];
export const BYGGORDNING = ['skylt', 'hylla2', 'bitrade', 'vitrin3', 'dekor', 'bord2', 'lampor', 'hylla3', 'vitrin4', 'hall',
  'klubb', 'express', 'klippkort', 'gavobord', 'tavla', 'liga', 'glansavtal', 'auktion', 'affisch', 'lashorna', 'kassa2', 'stjarna'];

// vad som låses upp på varje ryktesnivå (visas som «nästa mål»)
export const UPPLAS = [
  { niva: 2, typ: 'utmanare', namn: ['Daily challenger', 'Dagens utmanare'] },
  { niva: 3, typ: 'serie', e: 1 },
  { niva: 5, typ: 'serie', e: 2 },
  { niva: 7, typ: 'serie', e: 3 },
  { niva: 9, typ: 'serie', e: 4 },
  { niva: 10, typ: 'hall', namn: ['Tournament hall', 'Turneringshall'] },
  { niva: 11, typ: 'serie', e: 5 },
  { niva: 13, typ: 'serie', e: 6 },
  { niva: 15, typ: 'serie', e: 7 },
];

// kunderna: sekunder mellan två kunder i grunden, och hur många paket en kund köper
export const KUND_TAKT = 6.5;
export const SAMLARE_TAKT = 38;      // sekunder mellan samlare när vitrinen har kort
export const BORTA_MAX_H = 8;        // butiken säljer högst så här länge medan spelaren är borta

// stamkunderna som utmanar vid borden (egna namn, inga kända figurer)
export const STAMKUNDER = [
  { namn: 'Leo', e: 0 }, { namn: 'Maja', e: 1 }, { namn: 'Otto', e: 2 }, { namn: 'Nora', e: 3 }, { namn: 'Vik', e: 4 },
  { namn: 'Esme', e: 0 }, { namn: 'Bruno', e: 1 }, { namn: 'Tilda', e: 2 }, { namn: 'Ravi', e: 3 }, { namn: 'Ines', e: 4 },
];
export const DUELL_VINSTER_PER_DAG = 5, LIGA_VINSTER = 8;   // så många vinster om dagen ger full belöning

// dagens gåva: sju dagar, sedan börjar det om. paket = paket ur den nyaste serien.
export const GAVOR = [
  { paket: 1, mynt: 0 }, { paket: 1, mynt: 150 }, { paket: 2, mynt: 0 }, { paket: 1, mynt: 400 },
  { paket: 2, mynt: 200 }, { paket: 2, mynt: 600 }, { paket: 3, mynt: 1500, stor: true },
];

// köpen i App Store. usd = reservpris när App Store inte svarar. forbruk = förbrukningsköp (mynt).
export const KOP = {
  startlada: { namn: ['Starter Box', 'Startlådan'], text: ['10,000 coins, an extra display slot and a shiny album cover.', '10 000 mynt, en extra vitrinplats och ett glansomslag till albumet.'], usd: '$1.99', mynt: 10000 },
  myntficka: { namn: ['Coin Pocket', 'Myntficka'], text: ['2,500 coins for the wholesaler.', '2 500 mynt till grossisten.'], usd: '$0.99', forbruk: true, mynt: 2500 },
  myntpase: { namn: ['Coin Bag', 'Myntpåse'], text: ['8,000 coins for the wholesaler.', '8 000 mynt till grossisten.'], usd: '$2.99', forbruk: true, mynt: 8000 },
  glanshylla: { namn: ['Golden Shelf', 'Glanshyllan'], text: ['A golden shelf that brings 50% more customers, and a gold stand in the display case.', 'En guldhylla som ger 50 % fler kunder, och ett guldställ i vitrinen.'], usd: '$4.99' },
  samlarparm: { namn: ['Collector Binder', 'Samlarpärmen'], text: ['The album shows how rare each missing card is, holo card backs and 40,000 coins.', 'Albumet visar hur sällsynt varje saknat kort är, holografiska kortryggar och 40 000 mynt.'], usd: '$7.99', mynt: 40000 },
  butiksagare: { namn: ['Shop Owner', 'Butiksägaren'], text: ['The Golden Shelf, double income forever, the tournament hall now and 60,000 coins.', 'Glanshyllan, dubbla intäkter för alltid, turneringshallen direkt och 60 000 mynt.'], usd: '$11.99', mynt: 60000, basta: true },
  // rapporten p6: utseenden som egna köp, utan att ändra kortens styrka
  rygg: { namn: ['Starry Card Backs', 'Stjärnryggar'], text: ['A night sky with a golden moon on the back of every card you open.', 'En natthimmel med en gyllene måne på baksidan av alla kort du öppnar.'], usd: '$0.99' },
  vintertema: { namn: ['Winter Shop', 'Vinterbutiken'], text: ['Blue wallpaper with snowflakes, snow outside the window and a garland over the sign.', 'Blå tapet med snöflingor, snö utanför fönstret och en girlang över skylten.'], usd: '$1.99' },
  // rapporten p7 (grundregel 14): det betalda spåret i månadens säsongspass, gäller den kalendermånad det köps
  pass: { namn: ['Season Pass', 'Säsongspasset'], text: ['The paid track of this month\'s pass: glimmer packs, coins and a legendary card at step 10.', 'Det betalda spåret i månadens pass: glanspaket, mynt och ett legendariskt kort på steg 10.'], usd: '$2.99', forbruk: true, pass: true },
  myntkista: { namn: ['Coin Chest', 'Myntkistan'], text: ['100,000 coins for your shop.', '100 000 mynt till din butik.'], usd: '$19.99', forbruk: true, mynt: 100000 },
};
export const KOPORDNING = ['startlada', 'myntficka', 'myntpase', 'glanshylla', 'samlarparm', 'butiksagare', 'myntkista', 'rygg', 'vintertema', 'pass'];
