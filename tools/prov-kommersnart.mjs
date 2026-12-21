// Prov (1.0.2): ett köp som App Store inte har gett något pris för (ej godkänt än) visar «Kommer snart» i stället för
// «Köpet gick inte igenom». Låtsad StoreKit som bara känner till startlådan.
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const PORT = 9500 + Math.floor(Math.random() * 200), srv = await startServer(PORT);
const br = await chromium.launch(); const pg = await br.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const fel = []; pg.on('pageerror', (e) => fel.push(e.message));
await pg.route('**/*.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await pg.addInitScript(() => {
  window.__kopForsok = 0;
  const PFX = 'io.eightbitcat.tcgcardshoppackopener.';
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: { NativePurchases: {
    getProducts: async () => ({ products: [{ identifier: PFX + 'startlada', priceString: '$1.99' }] }),
    purchaseProduct: async () => { window.__kopForsok++; throw new Error('Product not found'); },
    getPurchases: async () => ({ purchases: [] }), restorePurchases: async () => {}, addListener: () => {} } } };
  if (sessionStorage.getItem('x')) return; sessionStorage.setItem('x', 1);
  localStorage.setItem('tcgcardshop.spar', JSON.stringify({ v: 1, mynt: 2000, xp: 300, lager: [12, 0, 0, 0, 0], hyllor: [0, -1, -1, -1], bygg: {}, kort: { 0: 1 }, album: [0], lek: [0, 3, 6, 9, 12, 1, 4, 5], guide: { steg: 6, klar: true }, sessioner: 5, erbj: { ladaSedd: true, pase: true, hylla: true, parm: true, agare: true }, sett: { notisFragad: true } })); });
await pg.goto(`http://127.0.0.1:${PORT}/?lang=sv`);
await pg.waitForFunction(() => window.__S);
await pg.waitForTimeout(1500);
await pg.evaluate(() => { while (window.__R.namn) window.__stang(); window.__visa('pass'); });
await pg.waitForTimeout(600);
// den låtsade appmiljön lägger till notchens marginal, så tryck via zonens egen handling
const z = await pg.evaluate(() => { const z = window.__zon('pass_kop'); if (z) z.gor(); return !!z; });
await pg.waitForTimeout(900);
await pg.screenshot({ path: 'shots/kommersnart-pass.png' });
const ut = await pg.evaluate(() => ({ ruta: window.__R.namn, forsok: window.__kopForsok }));
console.log('knapp:', !!z, JSON.stringify(ut));
const ok = !!z && ut.ruta === 'info' && ut.forsok === 0 && !fel.length;
console.log(ok ? 'GODKÄNT' : 'UNDERKÄNT', fel);
await br.close(); srv.close(); process.exit(ok ? 0 : 1);
