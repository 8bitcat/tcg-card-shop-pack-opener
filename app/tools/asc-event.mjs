try { await import('file:///C:/GamesProjects/_lock/asc-vakt.mjs'); } catch { /* gemensam spärr för Apples timkvot, se APPSTORE-AUTOMATION.md */ }
// Händelser i App Store (In-App Events) för TCG Card Shop: Pack Opener via API – kopierad från
// santa-surfer/app/tools/asc-event.mjs (rapporten s2: månadens glansserie). Syns på produktsidan, i sökresultaten och
// kan lyftas av Apple på fliken Spel. Nyckeln (94H7H2CY53) läses bara för att signera – skrivs aldrig ut.
//   node app/tools/asc-event.mjs lage                  händelserna och deras läge
//   node app/tools/asc-event.mjs skapa [id]            skapa/uppdatera händelsen, texterna och tiderna
//   node app/tools/asc-event.mjs bilder <id> <mapp>    kort.jpg (1920×1080) och sida.jpg (1080×1920), ritas med tools/eventbild.mjs
//   node app/tools/asc-event.mjs skicka <id>           skicka händelsen till App Review
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6849284116';   // TCG Card Shop: Pack Opener
const key = fs.readFileSync('C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8', 'utf8');
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function jwt() {
  const n = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: n, exp: n + 1200, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const API = 'https://api.appstoreconnect.apple.com';
async function call(method, p, body) {
  const r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const txt = await r.text();
  let j = null; try { j = JSON.parse(txt); } catch { /* tomt */ }
  if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 900)}`); e.status = r.status; throw e; }
  return j;
}
const get = (p) => call('GET', p);
async function alla(p) { const out = []; let next = p; while (next) { const j = await get(next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const steg = async (namn, fn) => { try { const r = await fn(); console.log(`✓ ${namn}${r ? ' – ' + r : ''}`); } catch (e) { console.log(`✗ ${namn}\n  ${e.message}`); process.exitCode = 1; } };

const LOC = { sv: 'sv', en: 'en-US', da: 'da', de: 'de-DE', es: 'es-ES', fi: 'fi', fr: 'fr-FR', it: 'it', nb: 'no', nl: 'nl-NL', pl: 'pl', pt: 'pt-BR', tr: 'tr', id: 'id', ms: 'ms' };
export const EVENTS = {
  // Frostglans i januari = spelets glansserie (js/lager.js handelseNu, js/kort.js TEMAN[0]): en kalendermånad med
  // daglig gåva (glanspaket), dagligt uppdrag och glanspaket för mynt. Appen har inget URL-schema, så länken går till
  // webbspelet, där ?open=handelse öppnar händelsen (js/main.js). Namnen är spelets egna (js/i18n). Syns från 22 dec
  // (Apple: högst 14 dagar före start).
  frostjan: {
    ref: 'Frostglans januari 2027', lank: 'https://8bitcat.github.io/tcg-card-shop-pack-opener/?open=handelse', badge: 'SPECIAL_EVENT', purpose: 'APPROPRIATE_FOR_ALL_USERS', priority: 'HIGH',
    publish: '2026-12-22T08:00:00Z', start: '2026-12-31T23:00:00Z', slut: '2027-01-31T22:59:00Z',
    text: {
      en: ['Frost Glimmer', '15 sparkling frost cards for a limited time', 'Collect 15 glittering frost cards, open a free shiny pack every day and finish the daily task for one more.'],
      sv: ['Frostglans', '15 glittrande frostkort under begränsad tid', 'Samla 15 glittrande frostkort, öppna ett gratis glanspaket varje dag och klara dagens uppdrag för ett till.'],
      da: ['Frostglans', '15 glitrende frostkort i begrænset tid', 'Saml 15 glitrende frostkort, åbn en gratis glanspakke hver dag og klar dagens opgave for én mere.'],
      de: ['Frostglanz', '15 glitzernde Frostkarten für kurze Zeit', 'Sammle 15 glitzernde Frostkarten, öffne täglich ein Gratis-Glanzpack und schaff die Tagesaufgabe für noch eins.'],
      es: ['Brillo helado', '15 cartas heladas brillantes por tiempo limitado', 'Colecciona 15 cartas heladas, abre un sobre brillante gratis cada día y completa la misión diaria para otro.'],
      fi: ['Hallakimallus', '15 kimaltavaa hallakorttia rajoitetun ajan', 'Kerää 15 kimaltavaa hallakorttia, avaa joka päivä ilmainen kiiltopakkaus ja tee päivän tehtävä saadaksesi toisen.'],
      fr: ['Éclat de givre', '15 cartes de givre scintillantes, durée limitée', 'Collectionne 15 cartes de givre, ouvre un booster brillant gratuit chaque jour et réussis la mission pour un autre.'],
      it: ['Splendore di gelo', '15 carte di gelo scintillanti per poco tempo', 'Colleziona 15 carte di gelo, apri ogni giorno una bustina brillante gratis e completa la missione per un’altra.'],
      nb: ['Frostglans', '15 glitrende frostkort i begrenset tid', 'Samle 15 glitrende frostkort, åpne en gratis glanspakke hver dag og klar dagens oppdrag for én til.'],
      nl: ['Vorstglans', '15 glinsterende vorstkaarten, voor korte tijd', 'Verzamel 15 glinsterende vorstkaarten, open elke dag een gratis glanspakje en haal de dagopdracht voor nog een.'],
      pl: ['Lśnienie mrozu', '15 lśniących mroźnych kart przez krótki czas', 'Zbierz 15 lśniących mroźnych kart, otwieraj codziennie darmową błyszczącą paczkę i wykonaj zadanie, by dostać kolejną.'],
      pt: ['Brilho gelado', '15 cartas geladas brilhantes por tempo limitado', 'Colecione 15 cartas geladas, abra um pacote brilhante grátis todo dia e cumpra a missão diária para ganhar outro.'],
      tr: ['Ayaz Işıltısı', 'Kısa süreliğine 15 parıltılı ayaz kartı', '15 parıltılı ayaz kartını topla, her gün ücretsiz bir parlak paket aç ve bir tane daha için günlük görevi bitir.'],
      id: ['Kilau Beku', '15 kartu beku berkilau untuk waktu terbatas', 'Kumpulkan 15 kartu beku berkilau, buka paket kilau gratis tiap hari, dan selesaikan misi harian untuk satu lagi.'],
      ms: ['Kilauan Fros', '15 kad fros berkilau untuk masa terhad', 'Kumpul 15 kad fros berkilau, buka pek kilauan percuma setiap hari dan siapkan misi harian untuk satu lagi.'],
    },
  },
};
// inga emojier (Apple) och högst 31 dagar
for (const [id, E] of Object.entries(EVENTS)) {
  if (/\p{Extended_Pictographic}/u.test(JSON.stringify(E.text))) throw new Error(`${id}: emojier i texten`);
  if ((new Date(E.slut) - new Date(E.start)) / 864e5 > 31) throw new Error(`${id}: längre än 31 dagar`);
}
for (const [id, E] of Object.entries(EVENTS)) for (const [l, [n, k, lang]] of Object.entries(E.text)) {
  if ([...n].length > 30 || [...k].length > 50 || [...lang].length > 120) throw new Error(`${id} ${l}: ${[...n].length}/30 ${[...k].length}/50 ${[...lang].length}/120`);
}

const finns = async () => alla(`/v1/apps/${APP}/appEvents?limit=50`);
const [, , cmd, a1, a2] = process.argv;
if (cmd === 'lage') {
  for (const e of await finns()) {
    console.log(e.id, e.attributes.referenceName, e.attributes.eventState, e.attributes.badge);
    const lage = {};
    for (const l of await alla(`/v1/appEvents/${e.id}/localizations?limit=50`)) {
      for (const s of await alla(`/v1/appEventLocalizations/${l.id}/appEventScreenshots?limit=10`)) {
        const k = `${s.attributes.appEventAssetType} ${s.attributes.assetDeliveryState?.state}`;
        (lage[k] ||= []).push(l.attributes.locale);
      }
    }
    for (const [k, v] of Object.entries(lage)) console.log(`  ${k}: ${v.length} (${v.join(' ')})`);
  }
}
if (cmd === 'skapa') {
  // bara länderna där appen finns (Kina är otillgänglig och ska inte få händelsen heller)
  const tillg = (await get(`/v1/apps/${APP}/appAvailabilityV2`)).data;
  const terr = (await alla(`/v2/appAvailabilities/${tillg.id}/territoryAvailabilities?limit=200&include=territory`))
    .filter((t) => t.attributes.available).map((t) => t.relationships?.territory?.data?.id).filter(Boolean);
  if (terr.length < 10) throw new Error(`för få länder (${terr.length}) – kolla tillgängligheten`);
  console.log(`länder: ${terr.length}${terr.includes('CHN') ? ' (MED Kina)' : ' (utan Kina)'}`);
  const har = await finns();
  if (a1 && !EVENTS[a1]) throw new Error(`okänd händelse: ${a1}`);
  for (const [id, E] of Object.entries(EVENTS).filter(([id]) => !a1 || id === a1)) {
    let ev = har.find((x) => x.attributes.referenceName === E.ref);
    const attrs = { referenceName: E.ref, ...(E.lank ? { deepLink: E.lank } : {}), badge: E.badge, primaryLocale: 'en-US', priority: E.priority, purpose: E.purpose, purchaseRequirement: 'NO_COST_ASSOCIATED',
      territorySchedules: [{ territories: terr, publishStart: E.publish, eventStart: E.start, eventEnd: E.slut }] };
    await steg(`händelse ${id}`, async () => {
      if (ev) { await call('PATCH', `/v1/appEvents/${ev.id}`, { data: { type: 'appEvents', id: ev.id, attributes: attrs } }); return `uppdaterad ${ev.id}`; }
      ev = (await call('POST', '/v1/appEvents', { data: { type: 'appEvents', attributes: attrs, relationships: { app: { data: { type: 'apps', id: APP } } } } })).data;
      return `skapad ${ev.id}`;
    });
    if (!ev) continue;
    const lok = await alla(`/v1/appEvents/${ev.id}/localizations?limit=50`);
    for (const [l, [name, shortDescription, longDescription]] of Object.entries(E.text)) {
      const locale = LOC[l], f = lok.find((x) => x.attributes.locale === locale);
      await steg(`  ${id} ${locale}`, async () => {
        if (f) { await call('PATCH', `/v1/appEventLocalizations/${f.id}`, { data: { type: 'appEventLocalizations', id: f.id, attributes: { name, shortDescription, longDescription } } }); return 'uppdaterad'; }
        await call('POST', '/v1/appEventLocalizations', { data: { type: 'appEventLocalizations', attributes: { locale, name, shortDescription, longDescription }, relationships: { appEvent: { data: { type: 'appEvents', id: ev.id } } } } });
        return 'ny';
      });
    }
  }
}
if (cmd === 'bilder') {
  const E = EVENTS[a1], mapp = a2;
  const ev = (await finns()).find((x) => x.attributes.referenceName === E?.ref);
  if (!ev) throw new Error('händelsen finns inte – kör skapa först');
  const lok = await alla(`/v1/appEvents/${ev.id}/localizations?limit=50`);
  for (const l of lok) {
    for (const [typ, fil] of [['EVENT_CARD', 'kort.jpg'], ['EVENT_DETAILS_PAGE', 'sida.jpg']]) {
      const loc = l.attributes.locale, egen = path.join(mapp, loc, fil), fall = path.join(mapp, fil);
      const f = fs.existsSync(egen) ? egen : fall;
      await steg(`  ${a1} ${loc} ${typ}`, async () => {
        const gamla = await alla(`/v1/appEventLocalizations/${l.id}/appEventScreenshots?limit=10`);
        for (const g of gamla.filter((x) => x.attributes.appEventAssetType === typ)) await call('DELETE', `/v1/appEventScreenshots/${g.id}`);
        const buf = fs.readFileSync(f);
        const res = (await call('POST', '/v1/appEventScreenshots', { data: { type: 'appEventScreenshots', attributes: { fileName: path.basename(f), fileSize: buf.length, appEventAssetType: typ }, relationships: { appEventLocalization: { data: { type: 'appEventLocalizations', id: l.id } } } } })).data;
        for (const op of res.attributes.uploadOperations) {
          const h = Object.fromEntries(op.requestHeaders.map((x) => [x.name, x.value]));
          const r = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
          if (!r.ok) throw new Error(`uppladdning ${r.status}`);
        }
        await call('PATCH', `/v1/appEventScreenshots/${res.id}`, { data: { type: 'appEventScreenshots', id: res.id, attributes: { uploaded: true } } });
        return path.relative(mapp, f);
      });
    }
  }
}
if (cmd === 'skicka') {
  const E = EVENTS[a1];
  const ev = (await finns()).find((x) => x.attributes.referenceName === E?.ref);
  if (!ev) throw new Error('händelsen finns inte');
  await steg(`${a1} → App Review`, async () => {
    // återanvänd ett osänt utkast (Apple låter inte tomma utkast avbrytas), annars ett nytt
    const utkast = (await alla(`/v1/reviewSubmissions?filter[app]=${APP}&filter[platform]=IOS&limit=50`)).find((r) => r.attributes.state === 'READY_FOR_REVIEW');
    const sub = utkast ? { data: utkast } : await call('POST', '/v1/reviewSubmissions', { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: { data: { type: 'apps', id: APP } } } } });
    await call('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: { data: { type: 'reviewSubmissions', id: sub.data.id } }, appEvent: { data: { type: 'appEvents', id: ev.id } } } } });
    await call('PATCH', `/v1/reviewSubmissions/${sub.data.id}`, { data: { type: 'reviewSubmissions', id: sub.data.id, attributes: { submitted: true } } });
    return `inskickad (${sub.data.id})`;
  });
}
