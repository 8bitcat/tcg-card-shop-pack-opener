// Köpen i App Store (StoreKit 2 via @capgo/native-purchases, samma tillägg som Santa Surfer och Kurvkungen).
// Produkterna skapas i App Store Connect med asc/asc-iap.mjs (id io.eightbitcat.tcgcardshoppackopener.<nyckel>).
// Fyra engångsköp (går att återställa) och två förbrukningsköp med glimmer (G3: prisstegen). Webben har inga köp ("Finns i appen"). ?testkop=1 låtsas köpa (testerna).
import { known } from './font.js';
import { S, spara, geProdukt } from './lager.js';
import { KOP } from './data.js';

const PFX = 'io.eightbitcat.tcgcardshoppackopener.';
const TEST = (() => { try { return new URLSearchParams(location.search).has('testkop'); } catch { return false; } })();
const plug = () => { try { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.NativePurchases || null : null; } catch { return null; } };
export const canBuy = () => !!plug() || TEST;
const prices = {};
let laddat = false;   // App Store har svarat med produkterna
// Finns köpet i App Store? Ett nytt köp som Apple inte har godkänt än saknas i svaret (1.0.1 har rygg, vintertema
// och pass före deras granskning) och ska då inte ge «Köpet gick inte igenom».
export const iButiken = (k) => !plug() || TEST || !laddat || !!prices[k];
// Köp som skickats till Apple efter 1.0 (inskicket 22 dec 2026): visas i appen först när App Store svarar med dem,
// alltså när de är godkända. Granskaren ser dem, eftersom Apples testmiljö har dem redan före godkännandet.
const NYA = ['rygg', 'vintertema', 'pass'];
export const synligt = (k) => !NYA.includes(k) || !plug() || TEST || !!prices[k];
const st8 = (h) => { try { window.stats8?.h(h); } catch { /* ingen statistik */ } };
let kopPagar = false;
export const priceText = (k) => prices[k] || (plug() ? '...' : KOP[k].usd);   // kopkollen: inget pris förrän App Store har svarat

function book(tx) {
  const id = String(tx?.productIdentifier || '');
  if (!id.startsWith(PFX)) return null;
  const k = id.slice(PFX.length);
  if (!KOP[k] || tx.revocationDate) return null;
  const tid = String(tx.transactionId || tx.id || '');
  if (tid && S.kop.tx.includes(tid)) return null;
  const ny = KOP[k].forbruk || !S.kop.own[k];
  geProdukt(k);
  if (tid) { S.kop.tx.push(tid); if (S.kop.tx.length > 200) S.kop.tx.splice(0, S.kop.tx.length - 200); }
  spara(true);
  return ny ? k : null;
}

// → 'ok' | 'cancel' | 'pending' | 'error' | 'web' | 'owned'
export async function buy(k) {
  if (!KOP[k]) return 'error';
  if (!KOP[k].forbruk && S.kop.own[k]) return 'owned';
  const NP = plug();
  if (!NP) { if (TEST) { geProdukt(k); st8('kop'); return 'ok'; } return 'web'; }
  kopPagar = true;
  try {
    const tx = await NP.purchaseProduct({ productIdentifier: PFX + k, productType: 'inapp', quantity: 1, isConsumable: !!KOP[k].forbruk });
    if (!book(tx) && !tx?.transactionId && (KOP[k].forbruk || !S.kop.own[k])) geProdukt(k);
    st8('kop');
    return 'ok';
  } catch (e) {
    const m = String(e?.message || e || '');
    return /pending|deferred/i.test(m) ? 'pending' : /cancel/i.test(m) ? 'cancel' : 'error';
  } finally { kopPagar = false; }
}
// → antal köp som kom tillbaka, eller 'web' / 'error'
export async function restore(quiet = false) {
  const NP = plug();
  if (!NP) return TEST ? 0 : 'web';
  try {
    if (!quiet) await NP.restorePurchases();
    const r = await NP.getPurchases({ productType: 'inapp', onlyCurrentEntitlements: true });
    let n = 0;
    for (const tx of r?.purchases || []) if (book(tx)) n++;
    return n;
  } catch { return 'error'; }
}
// vid start: priser i rätt valuta och köp som blir klara senare (t.ex. när en förälder godkänner)
export function startShop(onBought) {
  const NP = plug();
  if (!NP) return;
  try { NP.addListener?.('transactionUpdated', (tx) => { const k = book(tx); if (k) { if (!kopPagar) st8('kop'); onBought?.(k); } }); } catch { /* ok */ }
  NP.getProducts({ productIdentifiers: Object.keys(KOP).map((k) => PFX + k), productType: 'inapp', vantaTills: true })
    .then((r) => { laddat = true; for (const pr of r?.products || []) { const k = String(pr.identifier || pr.productIdentifier || '').slice(PFX.length); if (KOP[k] && pr.priceString) { const ps = String(pr.priceString).replace(/[\u00a0\u202f\u2009]/g, ' '); prices[k] = known(ps) ? ps : (pr.price != null && pr.currencyCode ? `${pr.price} ${pr.currencyCode}` : ps.replace(/[^0-9.,' ]/g, '').trim() || KOP[k].usd); } } onBought?.(null); })
    .catch(() => {});
  setTimeout(() => { restore(true).then((n) => { if (n > 0) onBought?.(null); }).catch(() => {}); }, 3000);
}
