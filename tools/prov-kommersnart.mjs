// Prov (1.0.2, ändrat i 1.0.4): ett köp som App Store inte har gett något pris för (ej godkänt än) visar «Kommer snart» i stället för
// «Köpet gick inte igenom». Låtsad StoreKit som bara känner till startlådan.
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const PORT = 9500 + Math.floor(Math.random() * 200), srv = await startServer(PORT);
const br = await chromium.launch(); const pg = await br.newPage({ viewport: { width: 390, height: 1300 }, deviceScaleFactor: 2 });
const fel = []; pg.on('pageerror', (e) => fel.push(e.message));
await pg.route('**/*.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await pg.addInitScript(() => {
  window.__kopForsok = 0; window.__alla = !!sessionStorage.getItem('alla');
  const PFX = 'io.eightbitcat.tcgcardshoppackopener.';
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: { NativePurchases: {
    getProducts: async () => ({ products: ['startlada', ...(window.__alla ? ['rygg', 'vintertema', 'pass'] : [])].map((k) => ({ identifier: PFX + k, priceString: '$1.99' })) }),
    purchaseProduct: async () => { window.__kopForsok++; throw new Error('Product not found'); },
    getPurchases: async () => ({ purchases: [] }), restorePurchases: async () => {}, addListener: () => {} } } };
  if (sessionStorage.getItem('x')) return; sessionStorage.setItem('x', 1);
  localStorage.setItem('tcgcardshop.spar', JSON.stringify({ v: 1, mynt: 2000, xp: 300, lager: [12, 0, 0, 0, 0], hyllor: [0, -1, -1, -1], bygg: {}, kort: { 0: 1 }, album: [0], lek: [0, 3, 6, 9, 12, 1, 4, 5], guide: { steg: 6, klar: true }, sessioner: 5, erbj: { ladaSedd: true, pase: true, hylla: true, parm: true, agare: true }, sett: { notisFragad: true } })); });
await pg.goto(`http://127.0.0.1:${PORT}/?lang=sv`);
await pg.waitForFunction(() => window.__S);
await pg.waitForTimeout(1500);
// 1.0.4: köpen rygg, vintertema och pass syns först när App Store svarar med dem (godkända, eller granskarens testmiljö)
const las = async () => { const ut = {}; for (const r of ['pass', 'butik']) {
  await pg.evaluate((r) => { while (window.__R.namn) window.__stang(); window.__visa(r); }, r); await pg.waitForTimeout(500);
  await pg.screenshot({ path: `shots/kommersnart-${r}-${await pg.evaluate(() => !!window.__alla)}.png` });
  Object.assign(ut, await pg.evaluate((r) => Object.fromEntries((r === 'pass' ? ['pass_kop', 'pass_b0'] : ['kop_startlada', 'kop_rygg', 'kop_vintertema']).map((k) => [k, !!window.__zon(k)])), r)); } return ut; };
const fore = await las();
await pg.evaluate(() => sessionStorage.setItem('alla', 1)); await pg.reload(); await pg.waitForFunction(() => window.__S); await pg.waitForTimeout(1500);
const efter = await las();
console.log('ej godkända:', JSON.stringify(fore)); console.log('godkända:', JSON.stringify(efter));
const ok = !fore.pass_kop && !fore.pass_b0 && fore.kop_startlada && !fore.kop_rygg && !fore.kop_vintertema && Object.values(efter).every(Boolean) && !fel.length;
console.log(ok ? 'GODKÄNT' : 'UNDERKÄNT', fel);
await br.close(); srv.close(); process.exit(ok ? 0 : 1);
