# Överlämning – TCG Card Shop: Pack Opener (2026-12-22)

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

## 1.1 väntar på PPO-testet
- **«Paketet först» är godkänt och startade 22 dec 2026 kl. 01.32.** Det kan pågå i högst 90 dagar, alltså till omkring 22 mars 2027.
  Apple skriver att en ny appversion kan påverka resultatet, och OMRITNING.md säger att testet ska få gå klart. Alltså: skicka inte in 1.1 innan testet har gett ett svar eller slutat (`node app/tools/asc-ppo.mjs lista`).
- **Skicka in då:** nytt bygge 1.1 med den nya appikonen och startbilden (ligger klara i assets/ui), nya App Store-bilder på alla 15
  språk (`node tools/storebilder.mjs alla`, visar den gamla grafiken i dag). Läs APPLE-FEL.md och kör likhetskollen först. Resten står under «Nästa appversion» nedan.

## Läget
- **1.0 är godkänd och ute** (READY_FOR_SALE, 174 länder, utan Kina). Kolla med `node tools/asc-app.mjs koll` (från `app/`).
- **Självuppdateringarna är ute:** 1.0.1 (2832fc9, allt JS-arbete från rapporten, Drömgården-grafiken, nya duellen, Kristall och
  Korall) och 1.0.2 (bf54f1b, «Kommer snart» på köp som inte är godkända än, länken ?open=handelse). Webben och
  https://8bitcat.github.io/tcg-card-shop-pack-opener/version.json visar 1.0.2, och paketet svarar 200.
- **Rapportvalen: 35 av 35 är byggda.** p4 (PPO) är inskickad till Apple och s2 har fått sin App Store-händelse, se nedan.
- Allt är committat och pushat till 8bitcat/tcg-card-shop-pack-opener (master), taggarna v1.0.1 och v1.0.2 också.
- Klart-notis skickad till tornet (`klart.mjs --typ slappt`) 21 dec.

## Väntar på Apple
1. **p4 PPO «Paketet först»** (test 13e9ddd4-2ce4-46d5-8187-cfd4fafa2f71, inskick 788a679f-b675-4f78-bfd7-452cbdbbfe1b):
   **godkänd och startad 22 dec** (50 %). Läget: `asc-ppo.mjs lista`.
2. **s2 händelsen «Frostglans» januari 2027** (id 6850100276, inskick b682a55f-e9c1-44ff-bcf3-582b70754a50): **godkänd, PUBLISHED 22 dec**.
   Syns från 22 dec, pågår 1–31 jan. Inget att göra när den godkänns, den publiceras själv. Läget: `node app/tools/asc-event.mjs lage`.
   **Februari:** lägg till en ny händelse i `EVENTS` i app/tools/asc-event.mjs (Frostglans feb, publish tidigast 14 dagar före
   1 feb, alltså från 18 jan), `skapa`, `bilder <id> app/store/event/frost`, `skicka`. I mars byts temat till Blomsterglans
   (nya bilder: `tools/eventbild.html` tar temat ur `TEMAN[0]`, byt till rätt tema).

## Nästa appversion (1.1, nytt bygge) – inget är påbörjat
- **Nya skärmbilder:** app/store/skarmbilder/ visar den gamla duellen. Ta om dem med `node tools/storebilder.mjs alla` och ladda upp.
- **Ikon och startbild:** assets/ui/appicon.png och splash.png (vattenblå strålar) följer med bygget.
- Lägg till `@capacitor/share` och `@capacitor/filesystem` i `app/package.json` och i hemmabyggets plugin-listor
  (`mobilfabriken/ios-linux/forbered.sh`, `mall/Package.swift`, `XtoolPluginer.swift`). Utan dem faller «Dela ditt drag» (s9)
  tillbaka på navigator.share eller en kopierad länk.
- Ett eget URL-schema (t.ex. `tcgcardshop://`) så att händelserna kan öppna appen direkt i stället för webbspelet.
- Bygg hemma: `wsl.exe -d Ubuntu -- bash /mnt/d/GamesProjects/mobilfabriken/ios-linux/bygg.sh <variant> 1.1`, sedan
  `asc-testflight.mjs --bundle io.eightbitcat.tcgcardshoppackopener` (Carl ska vara ACCEPTED/INSTALLED).

## Öppna frågor
- Carl frågade 19 dec varför matchen inte var annorlunda. **Nu är svaret inaktuellt:** den nya duellen ligger i appen sedan
  självuppdateringen 1.0.1 (efter en omstart av appen, och en till). Det TestFlight-bygge jag erbjöd behövs inte längre.
- `audio/` (otrackad) innehåller AI-ljud som inte är godkänt. Det går inte ut förrän Carl har sagt ja. Mappen ligger i
  `.git/info/exclude` så att `tools/slapp.mjs` (som kör `git add -A`) inte tar med den.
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
