# TCG Card Shop: Pack Opener

*Kortbutik med samlarkort och kortduell* · koncept k-202612181934-2 från Studions konceptfabrik, släppt i produktion av Carl 2026-12-19 10:17:48

**Namnet är redan reserverat i App Store Connect:** TCG Card Shop: Pack Opener, Apple ID 6849284116, bundle-id io.eightbitcat.tcgcardshoppackopener. Använd det, skapa ingen ny app.

> Driv en liten samlarkortsbutik: öppna boosterpaket, sälj sällsynta kort i vitrinen och vinn fredagens duellkväll med din egen kortlek.

I hamnstaden Wickport har du öppnat en kortbutik för det påhittade kortspelet Glimmerbeasts, med 150 egna varelser i fem element. Du köper paket från grossisten, sätter priser och öppnar själv paket i hopp om ett glänsande kort. På fredagar fylls borden av spelare som vill utmana butiksägaren.

## Namn och sökord
Undertitel: **Open packs, collect & duel**. «Card Shop Tycoon: TCG Store» innehåller sökordet «card shop»: de tio första träffarna i App Store har 842 k betyg tillsammans, och 1 av dem har över 100 000. Det ger 54 poäng, mot 51 för «TCG Card Shop: Pack Opener».

Sökord: card shop, tcg, trading cards, pack opening, card collector, card battle, shop simulator, booster

## Grafikstilen (jämförelse, 1–5)
- pixel: genre 4, målgrupp 4, sticker ut 5, bygga 5 = **18** – Butiken, kunderna och 150 små varelser på 48×64-kort är många små figurer, och det ritar vi snabbast med kit.js. Ett skimrande pixelsvep på glanskorten ger samlarkänsla, och ingen i topp 10 ser ut så.
- vektor/platt: genre 4, målgrupp 3, sticker ut 4, bygga 4 = **15** – Platta former ger rena, skalbara kort och menyer, men butiken och kunderna blir mindre levande och samlare tycker ofta att platta varelser känns billiga.
- low poly: genre 4, målgrupp 4, sticker ut 1, bygga 2 = **11** – De största butiksspelen (TCG Card Shop Tycoon 1–2, My Card Shop Simulator 3D och Evolution 3D) är redan low poly i 3D, så spelet skulle smälta in, och varje hylla och kund kräver en egen modell.

## Så spelas det
- Du beställer en låda boosterpaket från grossisten för dina mynt.
- Du ställer paketen på hyllan och väljer pris, och kunderna köper eller går.
- Du öppnar ett paket själv: fem kort vänds ett i taget, och ett glänser.
- Det sällsynta kortet hamnar i samlingen eller i vitrinen till ett högt pris.
- En samlare bjuder på kortet i vitrinen, du säljer och bygger ut med ett nytt spelbord.
- Duellkvällen börjar och du spelar en kort match i tre banor med din egen lek mot en stamkund.
- Vinsten ger rykte, ryktet låser upp en ny kortserie hos grossisten.

## Kärnloop
- Köp paket hos grossisten
- Sälj på hyllan och öppna egna paket
- Sätt sällsynta kort i vitrinen eller i leken
- Vinn dueller och samla rykte
- Lås upp nya serier, hyllor och bord

## Huvudskärmen (skiss)
```
 3240 mynt  Rykte 12  *8
+--------------------------+
| HYLLA: Booster  x24      |
| [P][P][P][P]   pris 45   |
|  o    o>    <o           |
| VITRIN: [*R] [*E] [  ]   |
| KASSA o o  | BORD o vs o |
+--------------------------+
 Fredag: Duellkväll 2h 10m
 Samling 87/150 [#####---]
[Lager][Öppna][Duell][Butik]
```

## Progression
Fem kortserier (en per element) låses upp med rykte och följs av en glittrande expansion. Butiken växer med hyllor, vitriner, spelbord och en turneringshall. Samlingsalbumet visar 87/150 och vilka kort som saknas, och ryktesmätaren visar nästa serie.

## Skäl att komma tillbaka
- Butiken säljer paket medan du är borta, och ett gratispaket väntar varje dag.
- Duellkvällen varje fredag och en daglig utmanare med ett eget tema.
- Samlingsalbumet: varje komplett sida ger ett glansomslag och en belöning.

## Notiser
- Lokal: «Dagens gratispaket ligger på disken.»
- Lokal: «Duellkvällen börjar om en timme, spelarna väntar vid borden.»
- Server: «Din vän Leo drog just ett glänsande kort, utmana hans lek!»

## Pengar och drivkrafter
**Kroken** (de första 30 sekunderna: vad får spelaren att börja och fastna): Första 30 sekunderna öppnar spelaren ett gratispaket: fem kort vänds med ett knaster och det sista glänser. Direkt därefter kommer en kund in och erbjuder 300 mynt för det, och spelaren väljer att sälja eller behålla. Hon är fast i spänningen kring sälja eller samla.

**Loopen** (kärnloopen och varför man spelar en runda till): Köp, sälj, öppna och duellera. Det finns alltid ett paket till att öppna, och det glänsande kortet kan dyka upp i nästa. Albumet och ryktesmätaren visar hur nära nästa sida och nästa serie är.

**Återkomsten** (varför man kommer tillbaka i morgon): Ett gratispaket varje dag, butiken säljer medan spelaren är borta och den dagliga utmanaren har en ny lek. Duellkvällen på fredag och månadens nya glansserie (händelse) ger skäl att komma tillbaka varje vecka.

**Så tjänar vi pengar** (köpen, priserna och modellen): Startlådan 19 kr, Myntpåse 29 kr, Glanshylla 49 kr, Samlarpärm 79 kr och Butiksägaren 119 kr. Inga paket säljs direkt för riktiga pengar, oddsen visas och servern styr erbjudandena. Inga annonser och ingen spårning.

**Varför man köper** (vad som får spelaren att vilja köpa, och i vilket ögonblick köpet erbjuds): Myntpåsen erbjuds när en ny serie öppnar men kassan inte räcker till en låda. Samlarpärmen erbjuds när albumet passerar 100/150 och de sista korten saknas. Glanshyllan visas när hyllan stått tom och kunder gått.

**Längre fram med köp** (hur köpen tar spelaren längre fram utan att det blir orättvist): Köpen ger mynt, snabbare försäljning, kosmetik och bekvämlighet. Kortens styrka i duellen påverkas aldrig av riktiga pengar, alla 150 kort går att få genom att spela, och dueller matchar spelaren mot motståndare på samma rykte.

## Så får vi folk att betala
Köpen ger mynt, butiksförbättringar och kosmetika. Paket köps bara med spelets mynt, aldrig direkt för riktiga pengar, och oddsen för varje sällsynthet står på paketet. Spelaren betalar för att bygga butiken snabbare och för att samlingen ska glänsa.

- Startlådan (19 kr): 10 000 mynt, en extra vitrin och ett glansomslag till albumet – erbjuds: En gång efter första vunna duellen, från session 3, gäller i 72 timmar
- Myntpåse (29 kr): 8 000 mynt till grossisten – erbjuds: I butiken och när en ny serie just låsts upp
- Glanshylla (49 kr): Permanent hylla som säljer dubbelt så fort och ett guldställ till vitrinen – erbjuds: När hyllan sålt slut innan du hann fylla på
- Samlarpärm (79 kr): Albumet visar vilken serie ett saknat kort finns i, plus 40 000 mynt och holografiska kortryggar – erbjuds: När samlingen passerar 100/150
- Butiksägaren (119 kr): Glanshyllan, dubbla intäkter för alltid, turneringshallen direkt och 60 000 mynt – erbjuds: I butiken som Bäst värde, och när turneringshallen syns men är låst

Första erbjudandet: Startlådan visas efter första vunna duellkvällen, tidigast i tredje sessionen. Inga annonser och ingen spårning. Paket kostar bara spelmynt och visar oddsen, och alla kort går att få genom att spela. Köpen gör butiken större, inte dina kort starkare.

## Stil
Grafikstil: **pixel** – Topp 10 för «card shop» domineras av low poly-3D och blank Pokémon-grafik, så en varm pixelbutik i Drömgården-stilen syns direkt i listan och känns ändå rätt för ett mysigt samlar- och tycoonspel. Den är också snabbast att bygga för 150 varelser, många kunder och glansanimationer, eftersom allt ritas i kod med kit.js. (pixelstilen: C:\Users\palss\.claude\rules\pixelstil.md)

Drömgården-stilen: en liten butik i trä med glasvitrin, hyllor med färgglada boosterpaket och spelbord med grön filt. Kunderna har ryggsäckar och kortpärmar. Korten är 48×64 bildpunkter med en varelse (eldödla, mossbjörn, stormuggla, tidvattenmal, skuggräv), elementram och glansram för sällsynta kort som skimrar med en pixelsvep.

Palett: #2c1d2e, #7a4f6a, #f6e6cf, #f2b33d, #d9643a

## Ljud
Lugn lo-fi-butiksmusik och en mer spänd duellslinga från ACE-Step. Ljud från Stable Audio: paket som rivs upp, kort som vänds, ett glittrande ljud för sällsynta kort, kassapling och publikens jubel.

## Motor
Butiksmotorn från Computer Store Tycoon (pixelverkstan) för hyllor, kunder och priser, plus ett nytt kortduellsystem i tre banor

## Konkurrensen i App Store (App Store-data)
- Pokémon TCG Pocket (The Pokemon Company): 721922 betyg, 4.8★, Free
- Magic: The Gathering Arena (Wizards of the Coast LLC): 157833 betyg, 4.6★, Free
- Mini Monsters: Card Collector (HOMA GAMES): 63114 betyg, 4.8★, Free
- TCG Card Shop Tycoon Simulator (Sia Ding Shen): 41852 betyg, 4.7★, Free
- Pokémon TCG Live (THE POKEMON COMPANY INTERNATIONAL, INC.): 41675 betyg, 4.3★, Free

## Risker
- Apple granskar slumpbelöningar (3.1.1): paket får bara köpas för spelmynt och oddsen måste synas
- Duellsystemet måste vara enkelt nog att lära sig på en minut men inte tråkigt
- 150 kort är mycket grafik, så 1.0 kan ha 75 kort och resten kommer i expansionen

## Varför
Kortbutikssimulatorer är en het nisch, och få av dem är mysiga och utan annonser. Spelet kombinerar Carls favorit tycoon med samlande och en ny genre för oss, och samlandet ger starka och rättvisa köpdrivare.

Konceptsidan med bilder: tornet → Studio → Öppna sidan
