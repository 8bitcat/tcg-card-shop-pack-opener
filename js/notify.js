// Notiserna (grundreglerna: lokala påminnelser + push från vår egen server tcgcardshop.8bitcat.io).
// - Lokalt, schemalagt när appen går i bakgrunden: dagens gratispaket ligger på disken (vid den tid man brukar
//   spela, texterna roterar), duellkvällen börjar om en timme (fredag 16:00), hyllorna är tomma, och en sista efter
//   3 och 7 dagar. Högst 2 per dag, aldrig 21–08, och ingenting efter 14 dagar utan appen.
// - Frågan ställs efter första duellen eller tredje paketet: först spelets egen ruta (rutor.js «notis»), sedan Apples.
// - Pushkoden går till servern via vanner.reg({ token }) – servern skickar «din kompis vann 5 dueller den här veckan».
import { T, SPRAK, tal } from './sprak.js';
import { S, svitNu, idag, niva, totaltLager } from './lager.js';
import { KUND_TAKT, BORTA_MAX_H } from './data.js';
import { vanner } from './vanner.js';

const KEY = 'tcgcardshop.notis';
const plugins = () => { try { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins || {} : {}; } catch { return {}; } };
const TESTN = (() => { try { return new URLSearchParams(location.search).has('testnotis'); } catch { return false; } })();
const LN = () => plugins().LocalNotifications || (TESTN ? { checkPermissions: async () => ({ display: 'prompt' }), requestPermissions: async () => ({ display: 'granted' }) } : null);
const PN = () => plugins().PushNotifications || null;
const DAY = 864e5;
const IDS = { tom: 401, dag: 402, kvall: 403, back3: 404, back7: 405 };
const st8 = (h) => { try { window.stats8?.h(h); } catch { /* ingen statistik */ } };
function read() { try { return { asked: false, token: '', hour: 18, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { asked: false, token: '', hour: 18 }; } }
const N = read();
const persistN = () => { try { localStorage.setItem(KEY, JSON.stringify(N)); } catch { /* ok */ } };

export const DAGTEXT = [
  ['Today\'s free pack is on the counter. Who knows what\'s inside?', 'Dagens gratispaket ligger på disken. Vem vet vad som finns i?'],
  ['A collector was asking for you. Today\'s free pack is waiting!', 'En samlare frågade efter dig. Dagens gratispaket väntar!'],
  ['The regulars are at the game table, and a free pack is on the counter.', 'Stamkunderna sitter vid spelbordet, och ett gratispaket ligger på disken.'],
  ['A new daily challenger is in town. Your free pack is waiting.', 'En ny utmanare är i stan. Ditt gratispaket väntar.'],
  ['Wickport is waking up. Open the shop and grab today\'s free pack!', 'Wickport vaknar. Öppna butiken och ta dagens gratispaket!'],
];
function allowed(ms) { const d = new Date(ms); if (d.getHours() >= 21) { d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); } else if (d.getHours() < 8) d.setHours(9, 0, 0, 0); return d.getTime(); }
const at = (daysAhead, h, m = 0) => { const d = new Date(); d.setDate(d.getDate() + daysAhead); d.setHours(h, m, 0, 0); return d.getTime(); };

// alla notiser som borde ligga i kö just nu: [{ id, prio, t, body }]
export function plan(now = Date.now()) {
  const out = [], h = Math.min(20, Math.max(9, N.hour | 0));
  const dayNo = Math.floor(now / DAY);
  // hyllorna tar slut: ungefär när lagret är sålt (högst 8 timmar, som försäljningen medan man är borta)
  const lager = totaltLager();
  if (lager > 0) { const t = now + Math.min(BORTA_MAX_H * 3600e3, lager * KUND_TAKT * 2 * 1000 / 0.6); out.push({ id: IDS.tom, prio: 0, t, body: T(['Your shelves are almost empty. Order a new box before the customers walk out!', 'Hyllorna är nästan tomma. Beställ en ny låda innan kunderna går!']) }); }
  out.push({ id: IDS.dag, prio: 1, t: at(1, h, 5), body: T(DAGTEXT[(dayNo + 1) % DAGTEXT.length]) });
  // duellkvällen: fredag 16:00, en timme innan den öppnar
  const fre = new Date(now); fre.setHours(16, 0, 0, 0); fre.setDate(fre.getDate() + ((5 - fre.getDay() + 7) % 7));
  if (fre.getTime() > now && niva() >= 1) out.push({ id: IDS.kvall, prio: 0, t: fre.getTime(), body: T(['Duel Night starts in an hour. The regulars have their decks ready!', 'Duellkvällen börjar om en timme. Stamkunderna har lekarna redo!']) });
  out.push({ id: IDS.back3, prio: 2, t: at(3, h, 5), body: T(['Your regulars keep asking when the shop opens. A welcome-back gift is waiting!', 'Stamkunderna undrar när butiken öppnar. En välkommen-tillbaka-gåva väntar!']) });
  out.push({ id: IDS.back7, prio: 2, t: at(7, h, 5), body: T(['A new box of Glimmerbeasts just arrived at the wholesaler. Time to open the shop?', 'En ny låda Glimmerbeasts har kommit till grossisten. Dags att öppna butiken?']) });
  for (const n of out) { n.t = allowed(n.t); n.title = 'TCG Card Shop'; }
  const perDay = new Map(), keep = [];
  for (const n of out.sort((a, b) => a.prio - b.prio)) { const d = new Date(n.t).toDateString(), k = perDay.get(d) || 0; if (k < 2) { perDay.set(d, k + 1); keep.push(n); } }
  return keep.filter((n) => n.t > now && n.t < now + 14 * DAY).sort((a, b) => a.t - b.t);
}
async function granted() { const ln = LN(); if (!ln) return false; try { return (await ln.checkPermissions())?.display === 'granted'; } catch { return false; } }
async function clearLocal() { const ln = LN(); if (!ln?.cancel) return; try { await ln.cancel({ notifications: Object.values(IDS).map((id) => ({ id })) }); } catch { /* ok */ } }
async function schedule() {
  const ln = LN(); if (!ln?.schedule || N.on === false || !(await granted())) return;
  try {
    await clearLocal();
    const list = plan();
    if (list.length) await ln.schedule({ notifications: list.map((n) => ({ id: n.id, title: n.title, body: n.body, extra: { djup: n.id === IDS.kvall ? 'duell' : n.id === IDS.tom ? 'lager' : 'gava' }, schedule: { at: new Date(n.t), allowWhileIdle: true } })) });
  } catch (e) { console.warn('notiser:', e?.message || e); }
}
// servern får veta att vi finns (och pushkoden om lov getts); anropas vid start och när appen kommer fram
export function tellServer() {
  try { vanner.reg({ namn: S.nick, sprak: SPRAK, rang: niva(), streak: svitNu(), ...(N.token ? { token: N.on === false ? null : N.token } : {}) }); } catch { /* inget nät */ }
}
async function registerPush() {
  const pn = PN(); if (!pn) return;
  try { const p = await pn.checkPermissions(); if (p?.receive === 'prompt') await pn.requestPermissions(); if ((await pn.checkPermissions())?.receive === 'granted') await pn.register(); } catch { /* ok */ }
}
// Apples ruta, en gång (efter spelets egen ruta)
export async function askOnce() {
  const ln = LN(); if (N.asked) return;
  N.asked = true; N.on = true; persistN();
  if (!ln) return;
  try { if ((await ln.checkPermissions())?.display === 'prompt') { const r = await ln.requestPermissions(); st8(r?.display === 'granted' ? 'notis_ja' : 'notis_nej'); } } catch { /* ok */ }
  registerPush();
}
export const canAsk = () => !N.asked && !!LN();
export function declineAsk() { N.asked = true; N.on = false; persistN(); st8('notis_nej'); }
export const notisOn = () => N.asked && N.on !== false;
export function setNotis(on) {
  N.on = !!on; persistN();
  if (on && !N.asked) askOnce(); else if (on) registerPush();
  if (!on) clearLocal();
  tellServer();
}
export function startNotify(onOpen) {
  const ln = LN(), pn = PN();
  N.hour = new Date().getHours(); persistN();
  if (ln?.addListener) ln.addListener('localNotificationActionPerformed', (a) => { st8('notis_oppnad'); onOpen?.(a?.notification?.extra?.djup || 'gava'); });
  if (pn?.addListener) {
    pn.addListener('registration', (tok) => { if (tok?.value) { N.token = tok.value; persistN(); tellServer(); } });
    pn.addListener('pushNotificationActionPerformed', (a) => { st8('notis_oppnad'); onOpen?.(a?.notification?.data?.djup || 'vanner'); });
    if (N.asked && N.on !== false) registerPush();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) schedule(); else { clearLocal(); tellServer(); } });
  clearLocal(); tellServer();
}
export const _notis = { N, plan };
