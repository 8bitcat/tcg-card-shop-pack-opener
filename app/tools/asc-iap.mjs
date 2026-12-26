try { await import('file:///C:/GamesProjects/_lock/asc-vakt.mjs'); } catch { /* gemensam spärr för Apples timkvot, se APPSTORE-AUTOMATION.md */ }
// TCG Card Shops köp i App Store Connect via App Store Connect API – kopierad från Burrowbright 2026-12-19.
// Priser i USD med USA som basland (Apple räknar om övriga länder), samma som js/data.js KOP (BESLUT.md 18 dec).
// Alla länder utom Kina. Spelets sida: js/data.js (KOP) + js/shop.js. Namn och text: tools/i18n/butik-*.json.
// Nyckelfilen läses bara här för att signera anropen – den skrivs aldrig ut. De första köpen
// följde med 1.0 (asc-app.mjs skicka); senare köp skickas ensamma med «skicka» nedan.
//   node app/tools/asc-iap.mjs lista            vad som finns: produkter, språk, pris, länder, bild
//   node app/tools/asc-iap.mjs allt             skapa det som saknas: produkter, språk, pris, länder, bild, Review Notes
//   node app/tools/asc-iap.mjs bild <fil> [del av produkt-id]   byt/lägg granskningsbild (JPEG 1242×2208)
//   node app/tools/asc-iap.mjs not "<text>"     Review Notes på alla köp (ersätter)
//   node app/tools/asc-iap.mjs versioner        köpens versioner och läge
import fs from 'fs';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';

const HAR = path.dirname(fileURLToPath(import.meta.url)), STORE = path.join(HAR, '..', 'store');
const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6849284116';   // TCG Card Shop: Pack Opener
const KEYFILE = 'C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8';
const BILD = path.join(STORE, 'iap', 'granskning.jpg');   // butiken i spelet, 1242×2208 (node tools/storebilder.mjs iap)
const REVIEW = "Open the shop with the Shop button (far right of the five buttons at the bottom of the shop screen); the coin counter at the top left also opens it. Starter Box (one-time, starter pack): 10,000 coins, one extra display case slot and a shiny album cover; it is also offered once after the first won duel, from the third session, for 72 hours. Coin Pocket (consumable): 2,500 coins. Coin Bag (consumable): 8,000 coins. Golden Shelf (one-time): a fourth, golden shelf in the shop that brings 50% more customers. Collector Binder (one-time): the album shows the rarity of missing cards, holographic card backs and 40,000 coins. Shop Owner (one-time): the Golden Shelf, double income from all sales forever, the tournament hall and 60,000 coins. Coin Chest (consumable): 100,000 coins. Coins are spent at the wholesaler (boxes of packs) and on shop upgrades. Card packs are only bought with in-game coins, never with real money, and the odds are shown before opening (Rare 70%, Shiny 22%, Legendary 8% for the last card). Everything can also be earned by playing. No ads, no loot boxes for money. Restore purchases is at the bottom of the shop and in Settings (gear, top right).";
const key = fs.readFileSync(KEYFILE, 'utf8');
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
function jwt() {
  const now = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: now - 60, exp: now + 1140, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const API = 'https://api.appstoreconnect.apple.com';
// 429 (för många anrop): vänta och försök igen
// 429 (nyckeln delas av alla sessioner): vänta och försök igen
async function call(method, p, body, varv = 0) {
  try { return await call1(method, p, body); } catch (e) {
    if (e.status !== 429 || varv >= 12) throw e;
    const s = 60 + varv * 30; console.log(`  (429 – väntar ${s} s, försök ${varv + 2})`);
    await new Promise((r) => setTimeout(r, s * 1000)); return call(method, p, body, varv + 1);
  }
}
async function call1(method, p, body) {
  for (let n = 0; ; n++) {
    const r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const txt = await r.text();
    if (r.status === 429 && n < 8) { const w = 60 + 30 * n; console.log(`(429, väntar ${w} s)`); await new Promise((res) => setTimeout(res, w * 1000)); continue; }
    let j = null; try { j = JSON.parse(txt); } catch { /* tomt svar */ }
    if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 700)}`); e.status = r.status; throw e; }
    return j;
  }
}
async function alla(p) { const out = []; let next = p; while (next) { const j = await call('GET', next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const tyst404 = (pr) => pr.catch((e) => { if (e.status === 404) return null; throw e; });

// ---------- köpen (1.0, 2026-12-18; innehållet som i js/data.js KOP). Namn ≤ 30, beskrivning ≤ 45 tecken. ----------
const PFX = 'io.eightbitcat.tcgcardshoppackopener.';
const PRODUKTER = [
  { sku: PFX + 'startlada', typ: 'NON_CONSUMABLE', usd: 1.99, loc: { 'en-US': ['Starter Box', '10,000 coins, display slot, album cover'], sv: ['Startlådan', '10 000 mynt, vitrinplats och albumomslag'] } },
  { sku: PFX + 'myntficka', typ: 'CONSUMABLE', usd: 0.99, loc: { 'en-US': ['Coin Pocket', '2,500 coins for the wholesaler'], sv: ['Myntficka', '2 500 mynt till grossisten'] } },
  { sku: PFX + 'myntpase', typ: 'CONSUMABLE', usd: 2.99, loc: { 'en-US': ['Coin Bag', '8,000 coins for the wholesaler'], sv: ['Myntpåse', '8 000 mynt till grossisten'] } },
  { sku: PFX + 'glanshylla', typ: 'NON_CONSUMABLE', usd: 4.99, loc: { 'en-US': ['Golden Shelf', 'A golden shelf: 50% more customers'], sv: ['Glanshyllan', 'En guldhylla: 50 % fler kunder'] } },
  { sku: PFX + 'samlarparm', typ: 'NON_CONSUMABLE', usd: 7.99, loc: { 'en-US': ['Collector Binder', 'Album hints, holo backs, 40,000 coins'], sv: ['Samlarpärmen', 'Albumtips, holokortryggar, 40 000 mynt'] } },
  { sku: PFX + 'butiksagare', typ: 'NON_CONSUMABLE', usd: 11.99, loc: { 'en-US': ['Shop Owner', 'Double income, hall, shelf, 60,000'], sv: ['Butiksägaren', 'Dubbla intäkter, hall, hylla, 60 000'] } },
  { sku: PFX + 'myntkista', typ: 'CONSUMABLE', usd: 19.99, loc: { 'en-US': ['Coin Chest', '100,000 coins'], sv: ['Myntkistan', '100 000 mynt'] } },
  // rapporten p6/p7 (2026-12-19): utseenden och säsongspasset. Skickas in med nästa version efter 1.0.
  { sku: PFX + 'rygg', typ: 'NON_CONSUMABLE', not: 'Cosmetic only. Open the shop with the Buy button (far right at the bottom). After purchase every card you open in a pack shows a starry back with a golden moon. It can be turned off in Menu > Settings. Restore purchases is in the shop and in Settings.', usd: 0.99, loc: { 'en-US': ['Starry Card Backs', 'A night sky on every card back'], sv: ['Stjärnryggar', 'En natthimmel på varje kortrygg'] } },
  { sku: PFX + 'vintertema', typ: 'NON_CONSUMABLE', not: 'Cosmetic only. Open the shop with the Buy button (far right at the bottom). After purchase the shop gets blue winter wallpaper, snow outside the window and a garland over the sign. It can be turned off in Menu > Settings. Restore purchases is in the shop and in Settings.', usd: 1.99, loc: { 'en-US': ['Winter Shop', 'Snow, a garland and winter wallpaper'], sv: ['Vinterbutiken', 'Snö, girlang och vintertapet'] } },
  { sku: PFX + 'pass', typ: 'CONSUMABLE', not: 'Consumable, valid for the calendar month it is bought in (not a subscription). Tap the event sign at the top right of the shop, then Season pass > Open. The free track is always available; the purchase unlocks the second column of rewards (Glimmer packs, coins and one legendary card at step 10). Steps are earned by opening packs and winning duels.', usd: 2.99, loc: { 'en-US': ['Season Pass', 'This month\'s paid track of rewards'], sv: ['Säsongspasset', 'Månadens betalda belöningsspår'] } },
];
// 1.2: köpens namn och text på de övriga 13 språken ur tools/i18n/butik-<id>.json
{
  const LOKAL = { de: 'de-DE', fr: 'fr-FR', es: 'es-ES', it: 'it', pt: 'pt-BR', nl: 'nl-NL', nb: 'no', da: 'da', fi: 'fi', pl: 'pl', tr: 'tr', id: 'id', ms: 'ms' };
  for (const [id, loc] of Object.entries(LOKAL)) {
    const f = new URL(`../../tools/i18n/butik-${id}.json`, import.meta.url);
    if (!fs.existsSync(f)) continue;
    const B = JSON.parse(fs.readFileSync(f, 'utf8')).iap;
    for (const P of PRODUKTER) { const k = P.sku.slice(PFX.length); if (B[k]) P.loc[loc] = B[k]; }
  }
}
for (const P of PRODUKTER) {
  P.namn = P.loc['en-US'][0];   // referensnamnet i App Store Connect
  for (const [l, [n, d]] of Object.entries(P.loc)) if (!n || !d || n.length > 30 || d.length > 45) throw new Error(`fel längd (${P.sku} ${l}): "${n}" ${n?.length}/30, "${d}" ${d?.length}/45`);
}

const befintliga = () => alla(`/v1/apps/${APP}/inAppPurchasesV2?limit=200`);
async function status(iap) {
  const id = iap.id;
  const loc = await alla(`/v2/inAppPurchases/${id}/inAppPurchaseLocalizations?limit=50`);
  const sched = await tyst404(call('GET', `/v2/inAppPurchases/${id}/iapPriceSchedule`));
  const avail = await tyst404(call('GET', `/v2/inAppPurchases/${id}/inAppPurchaseAvailability`));
  const bild = await tyst404(call('GET', `/v2/inAppPurchases/${id}/appStoreReviewScreenshot`));
  let pris = '–', lander = '–';
  if (sched?.data) {
    const mp = await call('GET', `/v1/inAppPurchasePriceSchedules/${sched.data.id}/manualPrices?include=inAppPurchasePricePoint,territory&limit=5`);
    const bas = await tyst404(call('GET', `/v1/inAppPurchasePriceSchedules/${sched.data.id}/baseTerritory`));
    const pp = (mp.included || []).find((x) => x.type === 'inAppPurchasePricePoints');
    pris = `${pp?.attributes?.customerPrice ?? 'satt'} (${bas?.data?.id || '?'})`;
  }
  if (avail?.data) {
    const t = await alla(`/v1/inAppPurchaseAvailabilities/${avail.data.id}/availableTerritories?limit=200`);
    lander = t.length + (avail.data.attributes.availableInNewTerritories ? '+nya' : '') + (t.some((x) => x.id === 'CHN') ? ' MED KINA' : ' utan Kina');
  }
  return { sku: iap.attributes.productId, typ: iap.attributes.inAppPurchaseType, state: iap.attributes.state, sprak: loc.map((l) => l.attributes.locale).sort().join(' ') || '–', pris, lander, bild: bild?.data ? (bild.data.attributes.assetDeliveryState?.state || 'finns') : '–', note: iap.attributes.reviewNote ? 'ja' : '–', id };
}

// Laddar upp en granskningsbild (jpg/png) till ett köp och väntar på Apples besked (COMPLETE eller FAILED + fel).
async function laddaUppBild(id, fil) {
  const buf = fs.readFileSync(fil), fileName = path.basename(fil);
  const r = await call('POST', '/v1/inAppPurchaseAppStoreReviewScreenshots', { data: { type: 'inAppPurchaseAppStoreReviewScreenshots', attributes: { fileName, fileSize: buf.length }, relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id } } } } });
  for (const op of r.data.attributes.uploadOperations) {
    const h = {}; for (const x of op.requestHeaders) h[x.name] = x.value;
    const u = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
    if (!u.ok) throw new Error(`uppladdningen: ${u.status} ${await u.text()}`);
  }
  await call('PATCH', `/v1/inAppPurchaseAppStoreReviewScreenshots/${r.data.id}`, { data: { type: 'inAppPurchaseAppStoreReviewScreenshots', id: r.data.id, attributes: { uploaded: true, sourceFileChecksum: crypto.createHash('md5').update(buf).digest('hex') } } });
  for (let i = 0; i < 20; i++) {
    await new Promise((res) => setTimeout(res, 3000));
    const st = (await call('GET', `/v1/inAppPurchaseAppStoreReviewScreenshots/${r.data.id}`)).data.attributes.assetDeliveryState;
    if (st?.state === 'COMPLETE') return `COMPLETE (${fileName})`;
    if (st?.state === 'FAILED') return `FAILED ${JSON.stringify(st.errors)} (${fileName})`;
  }
  return 'väntar fortfarande';
}

const cmd = process.argv[2] || 'lista';
if (cmd === 'lista') {
  const list = await befintliga();
  for (const iap of list) console.log(await status(iap));
  if (!list.length) console.log('(inga köp än)');
}
if (cmd === 'versioner') {
  for (const iap of await befintliga()) {
    const v = await alla(`/v2/inAppPurchases/${iap.id}/versions?limit=20`).catch((e) => [{ attributes: { state: 'FEL ' + e.status } }]);
    console.log(iap.attributes.productId, iap.attributes.state, v.map((x) => x.attributes.state).join(' | '));
  }
}
if (cmd === 'bild') {
  const fil = process.argv[3], filt = process.argv[4] || '';
  if (!fil || !fs.existsSync(fil)) throw new Error('ange bilden: node app/tools/asc-iap.mjs bild <fil.jpg> [del av produkt-id]');
  for (const iap of (await befintliga()).filter((x) => x.attributes.productId.includes(filt))) {
    const bild = await tyst404(call('GET', `/v2/inAppPurchases/${iap.id}/appStoreReviewScreenshot`));
    if (bild?.data) { await call('DELETE', `/v1/inAppPurchaseAppStoreReviewScreenshots/${bild.data.id}`); console.log(`- gammal bild borttagen (${bild.data.attributes.assetDeliveryState?.state})`); }
    console.log(iap.attributes.productId, await laddaUppBild(iap.id, fil));
  }
}
// Skickar köp som står READY_TO_SUBMIT till granskning ENSAMMA (utan appversion): en reviewSubmission med en
// reviewSubmissionItem per inAppPurchaseVersion. Går när appen redan har ett godkänt köp av samma typ och koden för
// köpet finns i den släppta versionen eller självuppdateringen (som Pixel Zoos dekorpaket; här rygg, vintertema och pass 22 dec).
//   node app/tools/asc-iap.mjs skicka <köp,köp> [--torr]
if (cmd === 'skicka') {
  const filt = process.argv[3], delar = (filt || '').split(','), torr = process.argv.includes('--torr');
  if (!filt || filt.startsWith('--')) throw new Error('ange köpet: node app/tools/asc-iap.mjs skicka <del av produkt-id> [--torr]');
  const valda = (await befintliga()).filter((x) => delar.some((d) => x.attributes.productId.endsWith('.' + d)) && x.attributes.state === 'READY_TO_SUBMIT');
  if (!valda.length) { console.log(`- inget köp som matchar «${filt}» står READY_TO_SUBMIT`); process.exit(0); }
  const rader = [];
  for (const iap of valda) {
    const s = await status(iap);
    console.log(s, '\n  Review Notes:', iap.attributes.reviewNote || '(saknas)');
    if (s.lander.includes('MED KINA')) throw new Error(`${s.sku} är tillgängligt i Kina – stäng av CHN först`);
    if (s.bild !== 'COMPLETE') throw new Error(`${s.sku} saknar färdig granskningsbild`);
    const iv = (await alla(`/v2/inAppPurchases/${iap.id}/versions?limit=20`)).find((x) => ['PREPARE_FOR_SUBMISSION', 'READY_TO_SUBMIT', 'REJECTED', 'DEVELOPER_REJECTED'].includes(x.attributes.state));
    if (!iv) throw new Error(`${s.sku}: ingen version att skicka`);
    rader.push({ iap, iv });
  }
  if (torr) { console.log(`(torrkörning) skulle skicka: ${rader.map((r) => r.iap.attributes.productId).join(', ')}`); process.exit(0); }
  const rs = (await call('POST', '/v1/reviewSubmissions', { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: { data: { type: 'apps', id: APP } } } } })).data;
  console.log(`✓ nytt inskick ${rs.id}`);
  for (const { iap, iv } of rader) {
    await call('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: { data: { type: 'reviewSubmissions', id: rs.id } }, inAppPurchaseVersion: { data: { type: 'inAppPurchaseVersions', id: iv.id } } } } });
    console.log(`✓ köp i inskicket: ${iap.attributes.productId}`);
  }
  await call('PATCH', `/v1/reviewSubmissions/${rs.id}`, { data: { type: 'reviewSubmissions', id: rs.id, attributes: { submitted: true } } });
  console.log(`✓ inskickat till App Review: ${rs.id}`);
}
if (cmd === 'not') {
  const text = process.argv[3];
  if (!text) throw new Error('ange texten: node app/tools/asc-iap.mjs not "…" [del av produkt-id]');
  for (const iap of (await befintliga()).filter((x) => x.attributes.productId.includes(process.argv[4] || ''))) {
    await call('PATCH', `/v2/inAppPurchases/${iap.id}`, { data: { type: 'inAppPurchases', id: iap.id, attributes: { reviewNote: text } } });
    console.log(`✓ Review Notes: ${iap.attributes.productId}`);
  }
}
if (cmd === 'allt') {
  const list = await befintliga();
  const terr = (await alla('/v1/territories?limit=200')).filter((t) => t.id !== 'CHN');   // utom Kina (se APPSTORE-AUTOMATION.md)
  for (const P of PRODUKTER) {
    let iap = list.find((x) => x.attributes.productId === P.sku);
    if (!iap) {
      const attributes = { name: P.namn, productId: P.sku, inAppPurchaseType: P.typ, ...((P.not || REVIEW) ? { reviewNote: P.not || REVIEW } : {}) };
      iap = (await call('POST', '/v2/inAppPurchases', { data: { type: 'inAppPurchases', attributes, relationships: { app: { data: { type: 'apps', id: APP } } } } })).data;
      console.log(`+ skapad: ${P.sku} (${iap.id}, ${P.typ})`);
    } else console.log(`✓ finns: ${P.sku} (${iap.id})`);
    const id = iap.id;
    // språken
    const har = await alla(`/v2/inAppPurchases/${id}/inAppPurchaseLocalizations?limit=50`);
    for (const [locale, [name, description]] of Object.entries(P.loc)) {
      const fin = har.find((x) => x.attributes.locale === locale);
      if (!fin) { await call('POST', '/v1/inAppPurchaseLocalizations', { data: { type: 'inAppPurchaseLocalizations', attributes: { locale, name, description }, relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id } } } } }); console.log(`  + ${locale}: ${name} – ${description}`); }
      else if (fin.attributes.name !== name || fin.attributes.description !== description) console.log(`  (${locale} finns redan: "${fin.attributes.name}" / "${fin.attributes.description}" – lämnas)`);
    }
    // priset: USA som basland, exakt Apple-prispunkt i USD
    const sched = await tyst404(call('GET', `/v2/inAppPurchases/${id}/iapPriceSchedule`));
    if (!sched?.data) {
      const pts = await alla(`/v2/inAppPurchases/${id}/pricePoints?filter[territory]=USA&limit=200`);
      const pt = pts.find((p) => Math.abs(+p.attributes.customerPrice - P.usd) < 0.001);
      if (!pt) throw new Error(`ingen prispunkt $${P.usd} för ${P.sku}`);
      await call('POST', '/v1/inAppPurchasePriceSchedules', { data: { type: 'inAppPurchasePriceSchedules', relationships: { inAppPurchase: { data: { type: 'inAppPurchases', id } }, baseTerritory: { data: { type: 'territories', id: 'USA' } }, manualPrices: { data: [{ type: 'inAppPurchasePrices', id: '${p0}' }] } } }, included: [{ type: 'inAppPurchasePrices', id: '${p0}', attributes: { startDate: null }, relationships: { inAppPurchasePricePoint: { data: { type: 'inAppPurchasePricePoints', id: pt.id } } } }] });
      console.log(`  + pris $${P.usd} (basland USA)`);
    }
    // alla länder utom Kina, även nya
    const avail = await tyst404(call('GET', `/v2/inAppPurchases/${id}/inAppPurchaseAvailability`));
    if (!avail?.data) { await call('POST', '/v1/inAppPurchaseAvailabilities', { data: { type: 'inAppPurchaseAvailabilities', attributes: { availableInNewTerritories: true }, relationships: { inAppPurchase: { data: { type: 'inAppPurchases', id } }, availableTerritories: { data: terr.map((t) => ({ type: 'territories', id: t.id })) } } } }); console.log(`  + ${terr.length} länder (inte Kina)`); }
    // granskningsbilden, när den finns
    if (fs.existsSync(BILD)) {
      const bild = await tyst404(call('GET', `/v2/inAppPurchases/${id}/appStoreReviewScreenshot`));
      const egen = path.join(STORE, 'iap', P.sku.slice(PFX.length) + '.jpg');   // egen bild för köpet om den finns (p6/p7)
      if (!bild?.data) console.log('  + granskningsbild:', await laddaUppBild(id, fs.existsSync(egen) ? egen : BILD));
    }
  }
  console.log('--- läget nu:');
  for (const iap of await befintliga()) console.log(await status(iap));
  if (!fs.existsSync(BILD)) console.log(`(ingen granskningsbild än: lägg ${path.relative(process.cwd(), BILD)} och kör allt igen, eller bild <fil>)`);
}
