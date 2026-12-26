try { await import('file:///C:/GamesProjects/_lock/asc-vakt.mjs'); } catch { /* gemensam spärr för Apples timkvot, se APPSTORE-AUTOMATION.md */ }
// p4 (rapporten): Product Page Optimization (PPO) för TCG Card Shop: Pack Opener via App Store Connect API. Varianten:
// samma bilder som produktsidan (app/store/skarmbilder, tools/storebilder.mjs) men paketöppningen med det legendariska
// kortet först i stället för butiken. Hälften av besökarna i en-US och sv ser varianten; övriga språk och iPad visar
// originalet. Apple granskar varianten innan testet kan starta. Testet går bara att skapa när 1.0 är READY_FOR_SALE.
// Nyckelfilen läses bara här för att signera anropen – den skrivs aldrig ut.
//   node app/tools/asc-ppo.mjs lista    testerna och deras läge
//   node app/tools/asc-ppo.mjs skapa    skapa testet «Paketet först» med varianten och bilderna (om det inte finns)
//   node app/tools/asc-ppo.mjs skicka   skicka testet till granskning i ett EGET inskick (inte ihop med en appversion)
//   node app/tools/asc-ppo.mjs starta   starta ett godkänt test
// Kopierat från mobilfabriken/app/tools/asc-ppo.mjs (Smartphone Empire p2); app-id, bilder och skärmtyp bytta.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6849284116';
const KEYFILE = 'C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8';
const RAMAR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'store', 'skarmbilder');
const NAMN = 'Paketet först';
const ORDNING = ['iphone69-2.png', 'iphone69-1.png', 'iphone69-3.png', 'iphone69-4.png', 'iphone69-5.png', 'iphone69-6.png'];   // 2 = paketöppningen med legendariskt kort
const LOKALER = { 'en-US': 'en', sv: 'sv' };   // App Store-språk → mapp i app/store/skarmbilder
const key = fs.readFileSync(KEYFILE, 'utf8');
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
function jwt() {
  const now = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: now - 60, exp: now + 1140, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const API = 'https://api.appstoreconnect.apple.com';
async function call(method, p, body, forsok = 0) {
  const r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const txt = await r.text();
  if (r.status === 429 && forsok < 14) { const s = Math.min(300, 30 * (forsok + 1)); console.log(`  (Apple: för många anrop – väntar ${s} s)`); await new Promise((ok) => setTimeout(ok, s * 1000)); return call(method, p, body, forsok + 1); }
  let j = null; try { j = JSON.parse(txt); } catch { /* tomt svar */ }
  if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 700)}`); e.status = r.status; throw e; }
  return j;
}
async function alla(p) { const out = []; let next = p; while (next) { const j = await call('GET', next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const rel = (type, id) => ({ data: { type, id } });

async function laddaUppBild(setId, fil) {
  const buf = fs.readFileSync(fil), fileName = path.basename(fil);
  const r = await call('POST', '/v1/appScreenshots', { data: { type: 'appScreenshots', attributes: { fileName, fileSize: buf.length }, relationships: { appScreenshotSet: rel('appScreenshotSets', setId) } } });
  for (const op of r.data.attributes.uploadOperations) {
    const h = {}; for (const x of op.requestHeaders) h[x.name] = x.value;
    const u = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
    if (!u.ok) throw new Error(`uppladdningen av ${fileName}: ${u.status} ${await u.text()}`);
  }
  await call('PATCH', `/v1/appScreenshots/${r.data.id}`, { data: { type: 'appScreenshots', id: r.data.id, attributes: { uploaded: true, sourceFileChecksum: crypto.createHash('md5').update(buf).digest('hex') } } });
}
const tester = () => alla(`/v1/apps/${APP}/appStoreVersionExperimentsV2?limit=50`);

const cmd = process.argv[2] || 'lista';
if (cmd === 'lista') for (const e of await tester()) console.log(`${e.attributes.name}: ${e.attributes.state} · ${e.attributes.trafficProportion} % · start ${e.attributes.startDate || '–'} (${e.id})`);
if (cmd === 'skapa') {
  let e = (await tester()).find((x) => x.attributes.name === NAMN);
  if (!e) { e = (await call('POST', '/v2/appStoreVersionExperiments', { data: { type: 'appStoreVersionExperiments', attributes: { name: NAMN, platform: 'IOS', trafficProportion: 50 }, relationships: { app: rel('apps', APP) } } })).data; console.log(`+ test ${NAMN} (${e.id})`); }
  const beh = await alla(`/v2/appStoreVersionExperiments/${e.id}/appStoreVersionExperimentTreatments`);
  let t = beh[0];
  if (!t) { t = (await call('POST', '/v1/appStoreVersionExperimentTreatments', { data: { type: 'appStoreVersionExperimentTreatments', attributes: { name: NAMN }, relationships: { appStoreVersionExperimentV2: rel('appStoreVersionExperiments', e.id) } } })).data; console.log(`+ variant (${t.id})`); }
  const lok = await alla(`/v1/appStoreVersionExperimentTreatments/${t.id}/appStoreVersionExperimentTreatmentLocalizations`);
  for (const [locale, mapp] of Object.entries(LOKALER)) {
    let l = lok.find((x) => x.attributes.locale === locale);
    if (!l) { l = (await call('POST', '/v1/appStoreVersionExperimentTreatmentLocalizations', { data: { type: 'appStoreVersionExperimentTreatmentLocalizations', attributes: { locale }, relationships: { appStoreVersionExperimentTreatment: rel('appStoreVersionExperimentTreatments', t.id) } } })).data; console.log(`  + ${locale}`); }
    const set = (await alla(`/v1/appStoreVersionExperimentTreatmentLocalizations/${l.id}/appScreenshotSets`)).find((s) => s.attributes.screenshotDisplayType === 'APP_IPHONE_67')
      || (await call('POST', '/v1/appScreenshotSets', { data: { type: 'appScreenshotSets', attributes: { screenshotDisplayType: 'APP_IPHONE_67' }, relationships: { appStoreVersionExperimentTreatmentLocalization: rel('appStoreVersionExperimentTreatmentLocalizations', l.id) } } })).data;
    const har = await alla(`/v1/appScreenshotSets/${set.id}/appScreenshots`);
    if (har.length) {
      // Apple kopierar originalets bilder in i varianten: sortera om dem (showen först) i stället för att ladda upp nya
      const namn = (s) => s.attributes.fileName || '';
      const ord = [...har].sort((a, b) => { const i = (s) => { const k = ORDNING.findIndex((f) => namn(s).includes(f.replace('.png', ''))); return k < 0 ? 99 : k; }; return i(a) - i(b); });
      await call('PATCH', `/v1/appScreenshotSets/${set.id}/relationships/appScreenshots`, { data: ord.map((s) => ({ type: 'appScreenshots', id: s.id })) });
      console.log(`  ${locale}: ordning ${ord.map(namn).join(', ')}`);
      continue;
    }
    for (const f of ORDNING) { await laddaUppBild(set.id, path.join(RAMAR, mapp, f)); console.log(`  ${locale}: ${f}`); }
  }
  console.log('klart – skicka varianten till granskning med: node app/tools/asc-ppo.mjs skicka');
}
if (cmd === 'starta') {
  const e = (await tester()).find((x) => x.attributes.name === NAMN);
  if (!e) throw new Error('inget test ' + NAMN);
  await call('PATCH', `/v2/appStoreVersionExperiments/${e.id}`, { data: { type: 'appStoreVersionExperiments', id: e.id, attributes: { started: true } } });
  console.log(`✓ ${NAMN} startat`);
}
if (cmd === 'skicka') {
  const e = (await tester()).find((x) => x.attributes.name === NAMN);
  if (!e) throw new Error('inget test ' + NAMN);
  if (e.attributes.state !== 'PREPARE_FOR_SUBMISSION') { console.log(`${NAMN}: ${e.attributes.state} – inget att skicka`); process.exit(0); }
  const rs = (await call('POST', '/v1/reviewSubmissions', { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: rel('apps', APP) } } })).data;
  try {
    await call('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: rel('reviewSubmissions', rs.id), appStoreVersionExperimentV2: rel('appStoreVersionExperiments', e.id) } } });
    await call('PATCH', `/v1/reviewSubmissions/${rs.id}`, { data: { type: 'reviewSubmissions', id: rs.id, attributes: { submitted: true } } });
    console.log(`✓ ${NAMN} inskickat till granskning (${rs.id})`);
  } catch (err) {
    try { await call('PATCH', `/v1/reviewSubmissions/${rs.id}`, { data: { type: 'reviewSubmissions', id: rs.id, attributes: { canceled: true } } }); } catch { /* tomt utkast får ligga */ }
    throw err;
  }
}
