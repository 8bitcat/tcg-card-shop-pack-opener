# Överlämning – TCG Card Shop: Pack Opener (2026-12-20 02:30)

## Läget
- **1.0 bygge 2** skickades in med 7 köp (reviewSubmission 0d667488-ff27-440d-8170-00665a8fcbc3). Den står i **WAITING_FOR_REVIEW**
  med release AFTER_APPROVAL i 174 länder. Kolla med `node app/tools/asc-app.mjs koll` (från `app/`).
- **Rapportvalen: 34 av 35 är byggda** (u1–u5, m1–m6, a1–a8, s1–s9, p1–p3, p5–p7), med ett commit och en rad i BESLUT.md per del.
  Det som återstår är **p4**, som väntar på att 1.0 ska bli godkänd.
- Allt är pushat till 8bitcat/tcg-card-shop-pack-opener (master), även Drömgården-grafiken och duellen nedan.
- **Drömgården-grafiken (19 dec, 9f2d7d8):** hela spelet är omritat i Drömgården-stilen: pergament i träpärm, trä i HUD och
  navigering, varm butik och Drömgårdens figurmodul (js/folk.js). Ikonen har vattenblå strålar. Likhetskoll mot 98 spelmappar: högst 15 %.
  Jämförelse: shots/_drom-jamfor.png. Går ut med självuppdateringen 1.0.1. Ikonen och startbilden går ut med nästa bygge.
- **Duellen tur för tur + Kristall och Korall (19 dec, commit 5c7f0a5, pushat):** banorna är borta.
  Hjältar med liv, energi som växer varje tur, kort med anfall, liv och en förmåga per kropp, anfall tur för tur.
  Två nya serier (id 210–239, rykte 13 och 15). Regler: js/duell.js, vy: js/duellvy.js, siffror: `statsAv` i js/kort.js.
  Går ut med självuppdateringen 1.0.1. Store-bilderna visar fortfarande den gamla duellen: ta nya med
  `node tools/storebilder.mjs` till 1.1.

## När 1.0 är READY_FOR_SALE, i den här ordningen
1. **Självuppdatering:** `node tools/slapp.mjs 1.0.1 "Ny grafik i Drömgården-stil, duellen tur för tur med liv och förmågor, Kristall- och Korallserien, fredagsturneringen, expansionen Stjärnfallet, gradering, inredning, marknad, säsongspasset …"`.
   Det skickar ut allt JS-arbete från rapporten och Drömgården-grafiken (commit 9f2d7d8). Ingen ny binär behövs.
2. **De nya köpen** (`rygg`, `vintertema`, `pass`) finns i App Store Connect med pris, 15 språk, länder (utom Kina),
   granskningsbild och anteckning, men de är **inte inskickade**. De följer med nästa appversion (1.0.1 eller 1.1) i samma
   reviewSubmission, eftersom de första köpen gick med 1.0. Granskningsbilderna ligger i `app/store/iap/<köp>.jpg`
   (`node tools/iapbilder-p6p7.mjs`).
3. **p4 PPO:** `node app/tools/asc-ppo.mjs skapa`, sedan `skicka` (eget inskick, inte ihop med en appversion) och `starta`
   när Apple har godkänt testet. Sedan `framsteg.mjs --rapport tcg-card-shop-pack-opener --klar p4`.
4. **s2 In-App Event** via asc-event.mjs, högst 14 dagar före start.
5. Skicka en klart-notis med `klart.mjs --typ slappt`.

## Nästa bygge (1.1)
- **Nya skärmbilder och ny ikon:** app/store/skarmbilder/ är tagna med Drömgården-grafiken (19 dec 16:38), men före den nya
  duellen. Ta om dem med `node tools/storebilder.mjs alla` och ladda upp dem till nästa version. assets/ui/appicon.png och splash.png (vattenblå strålar) följer med bygget.
- Lägg till `@capacitor/share` och `@capacitor/filesystem` i `app/package.json` och i hemmabyggets plugin-listor
  (`mobilfabriken/ios-linux/forbered.sh`, `mall/Package.swift`, `XtoolPluginer.swift`). Utan dem faller «Dela ditt drag» (s9)
  tillbaka på navigator.share eller kopierad länk, vilket fungerar men inte delar bilden.
- En alternativ ikon för PPO (p4) behöver ligga i paketet.

## Prov (alla GODKÄNT 2026-12-19)
`node tools/prov.mjs sv` (huvudprovet) och prov-gradera, -turnering, -inred, -marknad, -exp, -handelse, -duell, -dela,
-ficka, -skak, -matning, -erbj, -utseende och -pass. `node tools/i18n.mjs koll` visar 13 ✓.
Duellen: `node tools/prov-duellregler.mjs` (förmågorna + 4 000 simulerade dueller), `prov-duell.mjs sv [coach]`, `prov-serier.mjs`.

## Väntar på
- **Apple:** granskningen av 1.0. Den stod i WAITING_FOR_REVIEW vid kollarna 19 dec ~18:10 och ~22:20 och 20 dec 02:20.
  `asc-ppo.mjs skapa` gav 20 dec 02:20 samma 409 PPO_CREATE_ONLY_ALLOWED_WITH_APP_STORE_DISTRIBUTION.
  Tornet har väckt jobbet för p4 tre gånger (19 dec 18:07 och 22:16, 20 dec 02:18), vilket är taket. Tornet väcker appen
  när 1.0 är godkänd. Gör då stegen under «När 1.0 är READY_FOR_SALE» ovan.
- Inget annat väntar. Inget jobb ligger i byggkön eller på grafikkortet, och inga bakgrundsskal, vakter eller loopar körs
  från den här sessionen.
- **Push:** git pushar som carlpalsson, som saknar skrivrätt (403). Pusha med 8bitcat-token utan att byta gh-konto:
  `T=$(gh auth token --user 8bitcat); git -c credential.helper= -c "credential.helper=!f(){ echo username=8bitcat; echo password=$T; }; f" push origin master`.

## Öppna frågor
- Carl frågade 19 dec kväll varför matchen inte var annorlunda. Svar: den nya duellen och Drömgården-grafiken ligger på webben
  (https://8bitcat.github.io/tcg-card-shop-pack-opener/, Pages bygger från master), men inte i appen förrän självuppdateringen 1.0.1.
  Jag erbjöd ett nytt TestFlight-bygge (bygge 3) med den nya koden för att testa på telefonen. Det påverkar inte granskningen av 1.0.
  Inget svar än. Säger Carl ja: `wsl.exe -d Ubuntu -- bash /mnt/d/GamesProjects/mobilfabriken/ios-linux/bygg.sh <variant> 1.0`,
  sedan `asc-testflight.mjs --bundle io.eightbitcat.tcgcardshoppackopener`. Skicka inte in bygget.
- `audio/` (otrackad) innehåller AI-ljud som inte är godkänt. Det går inte ut förrän Carl har sagt ja.
- Inga andra frågor till Carl. De rekommenderade valen står i BESLUT.md.

## Var bevisen finns
- En rad per rapportdel i `BESLUT.md`, ett commit per del (`git log --oneline`).
- Proven ligger i `tools/prov-*.mjs` och skärmbilderna i `shots/` (t.ex. `utseende-*`, `pass-*`).
- Köpens granskningsbilder: `app/store/iap/`. Läget i App Store Connect: `node app/tools/asc-iap.mjs lista`
  och `node app/tools/asc-app.mjs koll` (från `app/`).
- Framsteget i tornet: `framsteg.mjs --lista` (34/35, p4 står som pågående).
