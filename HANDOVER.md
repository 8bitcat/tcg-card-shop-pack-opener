# Överlämning – TCG Card Shop: Pack Opener (2026-12-23)

## Balansen är klar på grenen `balans` (23 dec) och ska ut som 1.0.6
- Ligger i `C:\GamesProjects\_balans\tcgcardshoppackopener`, bygger på 1.0.5 (samma js som i 1.1 bygge 3). Inte släppt. Se BESLUT.md 23 dec.
- Släpps som självuppdatering när 1.1 (inskick 45b37e05) är godkänd:
  `node C:/GamesProjects/balansagenten/slapp-gren.mjs C:/GamesProjects/_balans/tcgcardshoppackopener 1.0.6 master "Förbättra butiken och tolv nya byggen"`
- Nya prov: `node tools/prov-gamla-sparfiler.mjs <mapp med gammal version>` och `node tools/prov-alla-kop.mjs`.
- Ändras siffrorna i js/data.js: mät om med `node agent.mjs tcgcardshoppackopener --fron 3 --samtidigt 2` och `node krav.mjs tcgcardshoppackopener` i balansagenten.

## Omritningen är klar och ute (22 dec, Opus 5.6)
- **Självuppdatering 1.0.3** (b9802d6, tagg v1.0.3). version.json och paketet på GitHub Pages är kontrollerade (200, rätt sha256).
- Omritat: rummet, möblerna, inredningen, 240 kort, varelserna, bakgrunderna, ryggarna, paketen, lådorna, ikonerna, duellbordet,
  paketöppningen, rutorna, köpens bilder, appikonen och startbilden. **Inte omritat:** figurerna (`js/folk.js`, Drömgårdens modul).
- Nytt i koden: `js/mobler.js` (rummet och möblerna), `cell` i skarm.js, `kopBild`, `bordKort`, `landskap` och `temaIkon` i grafik.js.
- Tornsidan: https://kingensdator.taildec823.ts.net/rapport/tcg-card-shop-pack-opener-omritning/ (`python tools/omritning-sida.py`).
- Prov: `bash tools/alla-prov.sh` kör alla 28 på två minuter. `prov-hylla` beror på slumpen och kan falla när datorn är hårt
  belastad (1 av 5 gånger 22 dec). Kör det då ensamt. `tools/omritning-matt.mjs` fotar iPhone SE, Pro Max och iPad.

## Köpen rygg, vintertema och pass är inskickade (22 dec)
- **Inskick 1334f091-4520-4686-a74e-0d99accdd31e**, WAITING_FOR_REVIEW, bara köpen och ingen appversion (`asc-iap.mjs skicka`).
  Det går eftersom appen redan har godkända köp av båda typerna och köpflödet i 1.0 hämtar produkterna ur js/data.js.
- PPO-testet lästes av före och direkt efter: oförändrat, 50 %, samma start. Priserna på köpen som är ute är orörda.
- **1.0.4** (e905913): i appen syns köpen först när App Store svarar med dem (`synligt` i js/shop.js). Inget mer behövs när de
  godkänns. På webben, där inget går att köpa, syns de som förut. Får de nej: läs svaret och rätta, prov: `prov-kommersnart.mjs`.

## 1.1 är inskickad (23 dec)
- **Version 1.1, bygge 3, inskick 45b37e05-6af5-44ca-bcac-dda64fdd015c**, WAITING_FOR_REVIEW, AFTER_APPROVAL, 174 länder utan Kina.
  Bara appversionen ligger i inskicket. Köpen ligger kvar i 1334f091. Inga priser är ändrade.
- Nytt: ikonen och startbilden, 270 nya App Store-bilder (15 språk × 3 storlekar), texterna (duellen tur för tur, 180 kort),
  granskningsnoterna, tilläggen share och filesystem («Dela ditt drag» med bild) och alla 15 språk i Info.plist.
- Spelet har inget Game Center, så det finns inga prestationsbilder att byta.
- **PPO-testet «Paketet först» stoppas inte av en ny version** (Imperiums och Computer Store Tycoons test stod kvar efter släpp).
  Före och direkt efter inskicket: APPROVED, 50 %, start 2026-12-21T16:32:35-08:00. **Siffror från före och efter bildbytet går
  inte att jämföra rakt av.** Testets egen variant visar de gamla bilderna, medan originalet får de nya när 1.1 är ute.
- **Gör när 1.1 är ute:** kör `node app/tools/asc-ppo.mjs lista` och kontrollera att testet står kvar. Skriv datumet för bildbytet här.
- Medan 1.1 granskas: bygg ändringar till TestFlight (1.1 bygge 4 och uppåt), men koppla inte om bygget.

## Ej godkänt ljud låg ute i 1.0.1–1.0.4 (rättat 23 dec i 1.0.5)
- `audio/` var undantaget i git, men `app/build.mjs` kopierade mappen till paketet ändå. 1.0.5 och bygge 3 saknar ljudfilerna och
  spelar syntljud, utan musik. `build.mjs` tar nu bara med audio/ när den är incheckad, alltså när Carl har godkänt ljudet.
- Paketet för 1.0.4 (med ljudet) ligger kvar på GitHub Pages till nästa självuppdatering.

## Läget
- **1.0 är godkänd och ute** (READY_FOR_SALE, 174 länder, utan Kina). Kolla med `node tools/asc-app.mjs koll` (från `app/`).
- **Självuppdateringarna 1.0.1–1.0.5 är ute.** Webben och version.json visar 1.0.5 (3069c9a), och paketet svarar 200 med rätt sha256.
- **Byggjobbet job-000483 är klart** (1.1 bygge 3, inskickat 23 dec). Inget ligger i byggkön, och inget väntar på att göras före Apples svar.
- **Rapportvalen: 35 av 35 är byggda.** p4 (PPO) är inskickad till Apple och s2 har fått sin App Store-händelse, se nedan.
- Allt är committat och pushat till 8bitcat/tcg-card-shop-pack-opener (master), taggarna v1.0.1–v1.0.5 också.
- Klart-notis skickad till tornet (`klart.mjs --typ slappt`) 21 dec.

## Väntar på Apple
1. **p4 PPO «Paketet först»** (test 13e9ddd4-2ce4-46d5-8187-cfd4fafa2f71, inskick 788a679f-b675-4f78-bfd7-452cbdbbfe1b):
   **godkänd och startad 22 dec** (50 %). Läget: `asc-ppo.mjs lista`.
2. **s2 händelsen «Frostglans» januari 2027** (id 6850100276, inskick b682a55f-e9c1-44ff-bcf3-582b70754a50): **godkänd, PUBLISHED 22 dec**.
   Syns från 22 dec, pågår 1–31 jan. Inget att göra när den godkänns, den publiceras själv. Läget: `node app/tools/asc-event.mjs lage`.
   **Februari:** lägg till en ny händelse i `EVENTS` i app/tools/asc-event.mjs (Frostglans feb, publish tidigast 14 dagar före
   1 feb, alltså från 18 jan), `skapa`, `bilder <id> app/store/event/frost`, `skicka`. I mars byts temat till Blomsterglans
   (nya bilder: `tools/eventbild.html` tar temat ur `TEMAN[0]`, byt till rätt tema).

## Öppna frågor
- Carl frågade 19 dec varför matchen inte var annorlunda. **Nu är svaret inaktuellt:** den nya duellen ligger i appen sedan
  självuppdateringen 1.0.1 (efter en omstart av appen, och en till). Det TestFlight-bygge jag erbjöd behövs inte längre.
- `audio/` (otrackad) innehåller AI-ljud som inte är godkänt. Det går inte ut förrän Carl har sagt ja. Checka in mappen
  när ljudet är godkänt, så följer den med i nästa släpp.
- Inga andra frågor till Carl. De rekommenderade valen står i BESLUT.md.

## Inget pågår
Inget jobb ligger i byggkön eller på grafikkortet, och inga bakgrundsskal, vakter eller loopar körs från den här sessionen.

## Push
git pushar som carlpalsson, som saknar skrivrätt (403). Pusha med 8bitcat-token utan att byta gh-konto:
`T=$(gh auth token --user 8bitcat); git -c credential.helper= -c "credential.helper=!f(){ echo username=8bitcat; echo password=$T; }; f" push origin master`
(`tools/slapp.mjs` committar och taggar men får 403 på pushen. Pusha då master och taggen själv så.)

## Var bevisen finns
- En rad per del i `BESLUT.md` (de fyra sista är 21 dec), ett commit per del (`git log --oneline`).
- Prov 21 dec, alla GODKÄNT: `tools/prov.mjs sv`, `prov-duellregler.mjs`, `i18n.mjs koll` (13 ✓, 522 texter),
  `prov-handelse.mjs sv`, `prov-handelselank.mjs`, `prov-kommersnart.mjs`, `prov-pass.mjs sv`. Skärmbilder: `shots/handelselank-*`,
  `shots/kommersnart-pass.png`.
- Händelsebilderna: `app/store/event/frost/kort.jpg` och `sida.jpg` (alla 30 COMPLETE hos Apple).
- Läget i App Store Connect: `node app/tools/asc-app.mjs koll`, `asc-iap.mjs lista`, `asc-ppo.mjs lista`, `asc-event.mjs lage`.
