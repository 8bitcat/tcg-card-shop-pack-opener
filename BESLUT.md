# BESLUT – TCG Card Shop: Pack Opener

Rekommenderade val som togs utan att fråga (uppdraget 2026-12-19: «fråga inte Carl, ta de rekommenderade valen»). En rad per beslut.

- 2026-12-19 Grund: mallen är Burrowbright (Capacitor, canvas, stats8, Fler spel, kompisserver, självuppdatering, StoreKit). Hela spelet, grafiken och texterna är nya. Kortspelet heter Glimmerbeasts, butiken Wickport Cards.
- 2026-12-19 Grafik: Drömgården-stilen, allt ritat i kod med ARK.Pix (kort 48×64, paket 32×44, figurer 16×26). Ingen skalad drawImage, så att det är en pixelstorlek överallt (miniPaket/miniKort ritas i egen storlek).
- 2026-12-19 Innehåll i 1.0: 75 kort (5 element × 5 former × 3 steg), 5 serier, 10 stamkunder, 9 utbyggnader. Fler serier kommer med självuppdateringen.
- 2026-12-19 Paketodds: 3 vanliga + 1 ovanligt + sista kortet Sällsynt 70 % / Glans 22 % / Legendariskt 8 %. Oddsen visas hos grossisten och i paketvalet. Första paketet är bestämt och har alltid ett glanskort (Inferno Roc), så att samlarens bud i guiden alltid fungerar.
- 2026-12-19 Duellen: 3 rundor, 3 banor, energi = rundans nummer, två banor vinner. Elementcirkel +2 (Eld > Mossa > Storm > Tidvatten > Skugga > Eld) och en banbonus per bana. Enkel nog att förstå på första duellen.
- 2026-12-19 Duellkväll: fredag 17–24 lokal tid, dubbla priser med turneringshallen. Notisen går fredag 16:00.
- 2026-12-19 Topplistan räknar veckans vunna dueller (sedan antal kort i albumet). Servern återanvänder Burrowbrights fält stjarnor/tips för det.
- 2026-12-19 Albumsidor: en full sida ger 2 000 × (serie + 1) mynt och 60 rykte en gång.
- 2026-12-19 Guiden: 6 steg där spelaren gör (gratispaketet → öppna → samlarens bud → Beställ → köp en låda → Duell). Den kan hoppas över och startas igen i inställningarna.
- 2026-12-19 Köp (USD, basland USA): Startlåda $1.99, Myntficka $0.99 (förbrukas), Myntpåse $2.99 (förbrukas, «Populär»), Glanshyllan $4.99, Samlarpärmen $7.99, Butiksägaren $11.99 («Bästa värde»), Myntkista $19.99 (förbrukas). Myntficka och Myntkista lades till utöver konceptet, så att det finns ett litet och ett stort köp (G3).
- 2026-12-19 Erbjudanden: Startlådan i 72 h efter första vinsten från session 3 (A/B-variant b: session 2), Glanshyllan på ryktesnivå 4, Samlarpärmen vid 50 kort i albumet och Butiksägaren på nivå 6. Varje erbjudande visas en gång.
- 2026-12-19 Åldersgräns: lootBox = ja. Paketen köps bara för mynt från spelet, men köpta mynt kan bli paket, så svaret är det ärliga. Inget våld. Oddsen står i noterna till granskaren.
- 2026-12-19 Kategori: Games → Card, Simulation.
- 2026-12-19 App Store-namn: «TCG Card Shop: Pack Opener» på alla språk (enligt konceptet). Undertitel «Open packs, collect & duel».
- 2026-12-19 App Privacy: User ID + Gameplay Content (funktion), Purchase History (analys, via ASN), Product Interaction (statistik), inget kopplat till dig, ingen spårning. DSA: inte näringsidkare (traderAppOverride false), som övriga 8bitcat-appar.
- 2026-12-19 Kompisservern tcgcardshop.8bitcat.io på det befintliga Cloudflare-kontot (gratisnivån, ingen ny kostnad).
- 2026-12-19 Ikonen: det glänsande Inferno Roc-kortet ovanför ett uppslitet paket mot plommonfärgade strålar, 128×128 bildpunkter × 8.
- 2026-12-19 Butiksbilder: 1 butiken full av kunder, 2 ett legendariskt kort i paketet, 3 duellen, 4 albumet, 5 grossisten, 6 ett kort i närbild. Ur riktigt spel, utan rubriker.
- 2026-12-19 Grundregel 11–14 (månadshändelse + In-App Event, Game Center, PPO, säsongspass) görs efter 1.0, som för Burrowbright. 1.0 har regel 0–10 och 15.
- 2026-12-19 Likhetskoll: 23 % mot Burrowbright (mallen, mest hjälpfilerna), 0–1 % mot burger/cafe/supermarket/school/museum tycoon. Gränsen 30 % hålls.
- 2026-12-19 Första bygget görs med syntljuden som reserv så att TestFlight kommer igång. AI-ljudet (job-000290) står i GPU-kön bakom Pixel Heroes ljud och tas med i bygget som skickas in.
- 2026-12-19 Inskicket görs med bygge 1 (syntljud) och väntar inte på AI-ljudet (App Store-läget: bara ljud som Carl godkänt på ljudbibliotekssidan får gå ut). AI-ljudet går ut med självuppdateringen när Carl har godkänt det.
- 2026-12-19 Namnet: «TCG Card Shop Simulator» finns redan (3D, PC/mobil). Vårt namn kommer från konceptet och är beskrivande. Undertiteln, pixelgrafiken, skärmbilderna och texterna är egna, och deras spel nämns ingenstans. Namnet står inte i NAMNVAL.md och behålls.
- 2026-12-19 Apprapport (UX, Spelmoment, Animationer, Utbyggnad, Försäljning) på webbversionen av 1.0, utan kodändring och utan grafikkortet: https://kingensdator.taildec823.ts.net/rapport/tcg-card-shop-pack-opener/ . Största fyndet: hyllorna står tomma efter varje återkomst (31 kunder gick på 3 min med 18 paket i lagret). Inga förslag ändrar priserna på de sju köpen.
- 2026-12-19 u1 (rapporten): Bygg ut/Kompisar/Topplista flyttade från väggikonerna till en verktygsrad med text under HUD (på 195 punkter skulle etiketter på väggen täcka hyllorna). ⚙ heter Meny, albumets antal står på Album-knappen, «Butik» heter Köp med en diamant, en golvrad visar gratispaketet, tiden till duellkvällen och närmaste albumsida. En tom hylla när lagret är slut visar «Beställ!» och leder till grossisten (resten fylls på själv sedan a330cdd).
- 2026-12-19 u2 + m5 (rapporten): rutan «Medan du var borta» visar när hyllorna sålde slut och hur många kunder som gick tomhänta (högst «99+»), och har knappen «Beställ en låda» när lagret är slut. Knappen «Ställ serien på hyllan» behövs inte, eftersom hyllorna nu fylls på själva ur lagret (a330cdd).
- 2026-12-19 u3 + m4 (rapporten): varje bana visar vem som leder med en guldkrona vid den ledande siffran (ord som «Du leder 7–4» får inte plats i en 61 punkter bred bana). Efter sista rundan blinkar vinnarens kort i varje bana innan resultatrutan. Korten har alltid en läsbar rad med förmågan (a330cdd), och ett tryck på ett kort i banan visar den. Klar och ? är 22 punkter höga (44 pt), och toasten ligger överst i duellen i stället för över handen.
- 2026-12-19 u4 (rapporten): köpskärmen heter Köp. Startlådan står först med «48 h kvar» och samma nedräkning som märke på Köp-knappen, de tre myntköpen står i en rad med bild, mängd och pris, sedan Butiksägaren, Glanshyllan och Samlarpärmen. Köpknapparna är 22 punkter höga (44 pt). Samma sju köp och samma priser.
- 2026-12-19 u5 + a7 + m1 (rapporten): förra kortets namn och bild döljs medan sista kortet laddas, och kortet vänds i hela bildpunkter, först baksidan och sedan framsidan. Efter guidens första paket går spelet inte tillbaka själv, utan spelaren trycker på «Till butiken», och samlaren står redan vid disken och bjuder direkt.
- 2026-12-19 Rapportens förslag släpps som självuppdatering först när 1.0 är godkänd (READY_FOR_SALE), så att granskaren ser samma app som i bygge 2.
