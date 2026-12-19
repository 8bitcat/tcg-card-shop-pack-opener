// TCG Card Shop – servern (Cloudflare Worker + en SQLite-Durable Object + en cron, gratisnivån).
// Kompisar via sexsiffrig kod, dagens resultat, kompispush och kom tillbaka-push. Inget konto, ingen inloggning.
// Hela kontraktet står i README.md. Kort:
//   POST /reg       {id, namn, sprak, tz, token?, rang?, streak?}            → {kod}
//   POST /van       {id, kod}                                               → {ok, vanner} | {ok:false, fel:'kod'|'egen'|'full'|'id'}
//   POST /van/bort  {id, kod}                                               → {ok}
//   GET  /vanner?id=&dag=                                                   → {kod, vanner:[{kod, namn, rang, streak, idag, inne}]}
//   POST /dag       {id, dag, stjarnor, tips, ledtradar, streak, rang}      → {ok}   (+ push till kompisarna)
//   POST /bort      {id}                                                    → {ok}   (tar bort allt om installationen)
//   POST /dubb      {id, kort:[id…]}                                        → {ok}   (mina dubbletter, syns för kompisarna)
//   POST /byte      {id, kod, ge, vill}                                     → {ok, bid} | {ok:false, fel:'van'|'kort'|'manga'}
//   POST /byten     {id}                  → {ok, in:[{bid, kod, namn, ge, vill, t}], ut:[{bid, kod, namn, ge, vill, status, t}]}
//   POST /byte/svar {id, bid, ja}                                           → {ok}   (bara mottagaren, bara öppna byten)
//   POST /byte/klar {id, bid}                                               → {ok}   (avsändaren har tagit emot svaret)
//   GET  /v/<kod>   landningssida för en delad kompislänk          GET /   → en rad text
//   POST /test/skicka {nyckel, token} · POST /test/tillbaka {nyckel, nu, koder:[]}   (bara med TEST_NYCKEL)
// Lagras: id, kod, smeknamn, språk, tidszon, pushkod, rang, streak, dagens resultat och när appen senast hördes av.
// Hemligheter: APNS_KEY (Apples .p8), TEST_NYCKEL. Variabler: TEAM_ID, APNS_KEY_ID, TOPIC.
import { DurableObject } from 'cloudflare:workers';

const APPSTORE = 'https://apps.apple.com/app/id6849284116';
const TILLATNA = new Set(['capacitor://localhost', 'https://tcgcardshop.8bitcat.io']);
const LOKALT = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/; // utveckling i webbläsaren
function cors(req) {
  const o = req.headers.get('origin') || '';
  const h = { 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400', vary: 'origin' };
  if (TILLATNA.has(o) || LOKALT.test(o)) h['access-control-allow-origin'] = o;
  return h;
}

const ID_RE = /^[0-9A-Za-z-]{16,64}$/;
const KOD_RE = /^[0-9]{6}$/;
const TOKEN_RE = /^[0-9a-f]{64,200}$/i;
const DAG_RE = /^\d{4}-\d{2}-\d{2}$/;
const MIN = 60e3, H = 3600e3, DAG = 24 * H;
const MAX_VANNER = 30, INNE = 5 * MIN;
const TB1 = 3 * DAG, TB2 = 7 * DAG, TB3 = 14 * DAG, GLOM = 180 * DAG;
const PER_VARV = 40; // gratisnivån: högst 50 utgående anrop per körning

const TITEL = 'TCG Card Shop';
const SPRAK = new Set(['en', 'sv', 'de', 'fr', 'es', 'it', 'pt', 'nl', 'da', 'nb', 'fi', 'pl', 'tr', 'id', 'ms']);
const TEXT = {
  van: {
    en: (n, t) => `${n} has won ${t} duels this week. Can you beat that?`,
    sv: (n, t) => `${n} har vunnit ${t} dueller den här veckan. Kan du slå det?`,
    de: (n, t) => `${n} hat diese Woche ${t} Duelle gewonnen. Schaffst du mehr?`,
    fr: (n, t) => `${n} a gagné ${t} duels cette semaine. Tu fais mieux ?`,
    es: (n, t) => `${n} ha ganado ${t} duelos esta semana. ¿Puedes superarlo?`,
    it: (n, t) => `${n} ha vinto ${t} duelli questa settimana. Riesci a fare di meglio?`,
    pt: (n, t) => `${n} venceu ${t} duelos nesta semana. Você consegue superar?`,
    nl: (n, t) => `${n} heeft deze week ${t} duels gewonnen. Kun jij dat verslaan?`,
    da: (n, t) => `${n} har vundet ${t} dueller i denne uge. Kan du slå det?`,
    nb: (n, t) => `${n} har vunnet ${t} dueller denne uken. Klarer du å slå det?`,
    fi: (n, t) => `${n} on voittanut tällä viikolla ${t} duellia. Pystytkö parempaan?`,
    pl: (n, t) => `${n}: ${t} wygranych pojedynków w tym tygodniu. Pobijesz to?`,
    tr: (n, t) => `${n} bu hafta ${t} düello kazandı. Geçebilir misin?`,
    id: (n, t) => `${n} sudah menang ${t} duel minggu ini. Bisa kalahkan?`,
    ms: (n, t) => `${n} telah menang ${t} duel minggu ini. Boleh kamu atasi?`,
  },
  // «vi saknar dig» (grundregel 15): steg 1 efter 3 dagar, 2 efter 7, 3 efter 14. Spelet ger en välkommen-tillbaka-gåva.
  tillbaka: {
    en: () => 'Your regulars miss you, and a welcome-back gift is waiting in the shop!',
    sv: () => 'Dina stamkunder saknar dig, och en välkommen tillbaka-gåva väntar i butiken!',
    de: () => 'Deine Stammkunden vermissen dich, und im Laden wartet ein Willkommensgeschenk!',
    fr: () => 'Tu manques à tes habitués, et un cadeau de retour t\'attend à la boutique !',
    es: () => 'Tus habituales te echan de menos, ¡y te espera un regalo de bienvenida en la tienda!',
    it: () => 'I tuoi abituali sentono la tua mancanza e un regalo di bentornato ti aspetta nel negozio!',
    pt: () => 'Seus fregueses sentem sua falta, e um presente de volta está esperando na loja!',
    nl: () => 'Je vaste klanten missen je, en er wacht een welkom-terug-cadeau in de winkel!',
    da: () => 'Dine stamkunder savner dig, og en velkommen-tilbage-gave venter i butikken!',
    nb: () => 'Stamkundene dine savner deg, og en velkommen-tilbake-gave venter i butikken!',
    fi: () => 'Kanta-asiakkaasi kaipaavat sinua, ja tervetuliaislahja odottaa kaupassa!',
    pl: () => 'Twoi bywalcy tęsknią, a w sklepie czeka prezent na powrót!',
    tr: () => 'Müdavimlerin seni özledi, dükkanda bir dönüş hediyesi bekliyor!',
    id: () => 'Pelanggan setiamu rindu, dan hadiah selamat datang kembali menunggu di toko!',
    ms: () => 'Pelanggan tetap kamu rindu, dan hadiah selamat kembali menanti di kedai!',
  },
};
const text = (typ, sprak, ...a) => (TEXT[typ][sprak] || TEXT[typ].en)(...a);
// veckan (måndag–söndag) som 'YYYY-MM-DD' för måndagen, räknat på spelarens kalenderdag
function veckaAv(dag) { const d = new Date(dag + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); }

// ---------- App Store Server Notifications V2 (G6) ----------
const b64url = (s) => { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0))); };
const jwsBody = (jws) => { const p = String(jws || '').split('.'); if (p.length !== 3) return null; try { return JSON.parse(b64url(p[1])); } catch { return null; } };
function asnLas(t) {
  let d; try { d = JSON.parse(t); } catch { return null; }
  const p = jwsBody(d && d.signedPayload);
  if (!p || typeof p.notificationType !== 'string') return null;
  const tr = jwsBody(p.data && p.data.signedTransactionInfo) || {};
  const s = (v, n = 80) => (v == null ? null : String(v).slice(0, n));
  return { uuid: s(p.notificationUUID), typ: s(p.notificationType, 40), sub: s(p.subtype, 40), miljo: s(p.data && p.data.environment, 20),
    produkt: s(tr.productId), trans: s(tr.transactionId), orig: s(tr.originalTransactionId), pris: Number.isFinite(+tr.price) ? +tr.price : null, valuta: s(tr.currency, 3), land: s(tr.storefront, 3) };
}

// ---------- tvätt av indata ----------
const heltal = (v, min, max) => Math.max(min, Math.min(max, Math.round(+v || 0)));
const namnRen = (v) => String(v ?? '').replace(/[^\p{L}\p{N} '.\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 24);
function rangRen(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return heltal(v, 0, 9999);
  if (typeof v === 'string') return namnRen(v) || null;
  return null;
}
// tz: IANA-namn («Europe/Stockholm») eller Date.getTimezoneOffset() i minuter (UTC − lokal)
function tzRen(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return String(heltal(v, -840, 720));
  const s = String(v ?? '');
  if (s.length <= 40 && /^[A-Za-z_]+(\/[A-Za-z0-9_+\-]+){0,2}$/.test(s)) {
    try { new Intl.DateTimeFormat('en-CA', { timeZone: s }); return s; } catch { /* okänd zon */ }
  }
  return '0';
}
// mottagarens lokala timme och datum
function lokal(nu, tz) {
  if (!/^-?\d+$/.test(tz || '')) {
    try {
      const p = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(nu));
      const g = (t) => p.find((x) => x.type === t).value;
      return { h: +g('hour') % 24, dag: `${g('year')}-${g('month')}-${g('day')}` };
    } catch { tz = '0'; }
  }
  const d = new Date(nu - +tz * 60000);
  return { h: d.getUTCHours(), dag: d.toISOString().slice(0, 10) };
}
// dagens fall följer spelarens kalenderdag: godta UTC-dagen ± 1
const dagOk = (dag, nu) => DAG_RE.test(dag) && [-1, 0, 1].some((k) => new Date(nu + k * DAG).toISOString().slice(0, 10) === dag);

// ---------- APNs (samma upplägg som School Tycoon och Earn Your Time) ----------
let jwt = null, jwtT = 0;
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function apnsJwt(env) {
  const s = Math.floor(Date.now() / 1000);
  if (jwt && s - jwtT < 50 * 60) return jwt;
  const pem = String(env.APNS_KEY || '').replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const enc = (o) => b64u(new TextEncoder().encode(JSON.stringify(o)));
  const h = enc({ alg: 'ES256', kid: env.APNS_KEY_ID }), k = enc({ iss: env.TEAM_ID, iat: s });
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(`${h}.${k}`));
  jwt = `${h}.${k}.${b64u(sig)}`; jwtT = s;
  return jwt;
}
async function skickaPush(env, token, body, typ) {
  if (!env.APNS_KEY) return { status: 0, reason: 'ingen APNS_KEY' };
  try {
    const r = await fetch(`https://api.push.apple.com/3/device/${token}`, {
      method: 'POST',
      headers: {
        authorization: `bearer ${await apnsJwt(env)}`, 'apns-topic': env.TOPIC, 'apns-push-type': 'alert', 'apns-priority': '5',
        'apns-expiration': String(Math.floor(Date.now() / 1000) + 6 * 3600), 'apns-collapse-id': typ, 'content-type': 'application/json',
      },
      body: JSON.stringify({ aps: { alert: { title: TITEL, body }, sound: 'default' }, djup: 'dagens', typ }),
    });
    if (r.status === 200) return { status: 200 };
    const f = await r.json().catch(() => ({}));
    return { status: r.status, reason: f.reason || '' };
  } catch (e) { return { status: 0, reason: String(e) }; }
}
const borta = (r) => r.status === 410 || /BadDeviceToken|DeviceTokenNotForTopic|Unregistered/.test(r.reason || '');

const hubOf = (env) => env.HUB.get(env.HUB.idFromName('hub'));

// kompispush: listan kommer från hubben (som redan bokfört «en per mottagare och dag»)
async function kompisPush(env, namn, tips, lista) {
  const res = await Promise.all(lista.map((p) => skickaPush(env, p.token, text('van', p.sprak, namn, tips), 'van')));
  const bort = lista.filter((p, i) => borta(res[i])).map((p) => p.token);
  if (bort.length) await hubOf(env).glomToken(bort);
  return res;
}
// kom tillbaka-push (Durable Object-larm var 20:e minut): efter 3, 7 och 14 dagar utan besök, sedan tyst
async function tillbaka(env, nu) {
  const hub = hubOf(env);
  await hub.rensa(nu);
  const lista = await hub.plan(nu, null);
  const res = await Promise.all(lista.map((p) => skickaPush(env, p.token, text('tillbaka', p.sprak), 'tillbaka')));
  await hub.tbKlart(lista.filter((p, i) => res[i].status === 200).map((p) => ({ kod: p.kod, steg: p.steg })), nu);
  const bort = lista.filter((p, i) => borta(res[i])).map((p) => p.token);
  if (bort.length) await hub.glomToken(bort);
}

function landning(kod) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="apple-itunes-app" content="app-id=6849284116"><meta name="robots" content="noindex"><title>TCG Card Shop</title>
<style>html,body{height:100%;margin:0}body{background:#1b1420;color:#f6ecd8;font:17px/1.5 Georgia,'Times New Roman',serif;display:flex;align-items:center;justify-content:center;text-align:center}
main{padding:32px 24px;max-width:360px}h1{font-size:28px;margin:0 0 8px;letter-spacing:.5px}p{margin:0 0 20px;color:#d9c7a8}
.kod{font:700 34px/1 ui-monospace,Menlo,monospace;letter-spacing:6px;color:#f2a03d;margin:0 0 28px}
a.knapp{display:block;background:#f2a03d;color:#2a2233;text-decoration:none;font-weight:700;padding:15px 20px;border-radius:12px;margin:0 0 18px}
a.lank{color:#e8c48a;font-size:15px}</style></head><body><main>
<h1>TCG Card Shop</h1><p>A friend wants you to dig with them under the meadow of TCG Card Shop.</p>
<div class="kod">${kod}</div>
<a class="knapp" href="tcgcardshop://v/${kod}">Open TCG Card Shop</a>
<a class="lank" href="${APPSTORE}">Don't have the game? Get it on the App Store</a>
</main></body></html>`;
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), C = cors(req), sok = url.pathname.replace(/\/+$/, '') || '/';
    const svar = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...C } });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: C });
    const hub = hubOf(env), nu = Date.now();

    if (req.method === 'GET' || req.method === 'HEAD') {
      if (sok === '/') return new Response('TCG Card Shop – the shop is open.\n', { headers: { 'content-type': 'text/plain; charset=utf-8', ...C } });
      if (sok.startsWith('/v/')) {
        const kod = sok.slice(3);
        if (!KOD_RE.test(kod)) return new Response('Not found\n', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
        return new Response(landning(kod), { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
      }
      if (sok === '/vanner') {
        const id = url.searchParams.get('id') || '', dag = url.searchParams.get('dag') || '';
        if (!ID_RE.test(id)) return svar({ ok: false, fel: 'id', kod: null, vanner: [] }, 400);
        return svar(await hub.vanner(id, dagOk(dag, nu) ? dag : null, nu));
      }
      if (sok === '/topp') {
        const id = url.searchParams.get('id') || '', dag = url.searchParams.get('dag') || '';
        if (!ID_RE.test(id)) return svar({ ok: false, fel: 'id', topp: [] }, 400);
        return svar(await hub.topp(id, dagOk(dag, nu) ? veckaAv(dag) : veckaAv(new Date(nu).toISOString().slice(0, 10)), nu));
      }
      if (sok === '/test/asn') return svar({ ok: true, rader: await hub.asnLista() });
      return svar({ ok: false, fel: 'okänd adress' }, 404);
    }
    if (req.method !== 'POST') return svar({ ok: false, fel: 'metod' }, 405);
    ctx.waitUntil(hub.vakt().catch(() => {}));
    // köp och återbetalningar loggas (signaturkedjan verifieras inte än, så raden ger aldrig något i spelet)
    if (sok === '/asn') {
      const t = await req.text();
      if (t.length > 60000) return svar({ ok: false }, 413);
      const n = asnLas(t);
      if (!n) return svar({ ok: false }, 400);
      await hub.asn(n, nu);
      return svar({ ok: true });
    }

    let d;
    try { const t = await req.text(); if (t.length > 4000) return svar({ ok: false, fel: 'för stort' }, 413); d = JSON.parse(t); } catch { return svar({ ok: false, fel: 'trasig JSON' }, 400); }
    if (!d || typeof d !== 'object' || Array.isArray(d)) return svar({ ok: false, fel: 'trasig JSON' }, 400);
    const test = !!env.TEST_NYCKEL && typeof d.nyckel === 'string' && d.nyckel === env.TEST_NYCKEL;

    if (sok.startsWith('/test/')) {
      if (!test) return svar({ ok: false, fel: 'fel nyckel' }, 403);
      if (sok === '/test/skicka') {
        const tok = String(d.token || '');
        if (!TOKEN_RE.test(tok)) return svar({ ok: false, fel: 'token' }, 400);
        return svar({ ok: true, apple: await skickaPush(env, tok, text('tillbaka', d.sprak), 'tillbaka') });
      }
      // torrkörning av cronens plan vid tiden `nu`, bara för de uppräknade testkoderna (skickar inget, men bokför)
      if (sok === '/test/tillbaka') {
        const koder = (Array.isArray(d.koder) ? d.koder : []).map(String).filter((k) => KOD_RE.test(k));
        const vid = +d.nu || nu, lista = koder.length ? await hub.plan(vid, koder) : [];
        await hub.tbKlart(lista.map((p) => ({ kod: p.kod, steg: p.steg })), vid);
        return svar({ ok: true, plan: lista.map((p) => ({ kod: p.kod, steg: p.steg, text: text('tillbaka', p.sprak) })) });
      }
      return svar({ ok: false, fel: 'okänd adress' }, 404);
    }

    const id = String(d.id || '');
    if (!ID_RE.test(id)) return svar({ ok: false, fel: 'id' }, 400);

    if (sok === '/reg') {
      const p = {
        namn: d.namn == null ? null : namnRen(d.namn) || null,
        sprak: d.sprak == null ? null : SPRAK.has(String(d.sprak).toLowerCase().slice(0, 2).replace('no', 'nb')) ? String(d.sprak).toLowerCase().slice(0, 2).replace('no', 'nb') : 'en',
        tz: d.tz == null ? null : tzRen(d.tz),
        rang: d.rang == null ? null : rangRen(d.rang),
        streak: d.streak == null ? null : heltal(d.streak, 0, 99999),
      };
      // token: utelämnad = oförändrad, null/'' = notiserna avstängda, annars APNs-koden
      if ('token' in d) {
        const tok = String(d.token || '');
        if (tok && !TOKEN_RE.test(tok)) return svar({ ok: false, fel: 'token' }, 400);
        p.token = tok ? tok.toLowerCase() : '';
      }
      return svar(await hub.reg(id, p, nu));
    }
    if (sok === '/van' || sok === '/van/bort') {
      const kod = String(d.kod ?? '').replace(/\D/g, '');
      if (!KOD_RE.test(kod)) return svar({ ok: false, fel: 'kod' });
      return svar(sok === '/van' ? await hub.van(id, kod, nu) : await hub.vanBort(id, kod, nu));
    }
    if (sok === '/dag') {
      const dag = String(d.dag || '');
      if (!dagOk(dag, nu)) return svar({ ok: false, fel: 'dag' });
      const p = {
        dag, stjarnor: heltal(d.stjarnor, 0, 99), tips: heltal(d.tips, 0, 99999), ledtradar: heltal(d.ledtradar, 0, 99999),
        streak: d.streak == null ? null : heltal(d.streak, 0, 99999), rang: d.rang == null ? null : rangRen(d.rang),
      };
      const r = await hub.dag(id, p, nu);
      if (!r.ok) return svar(r);
      if (test && d.torr) return svar({ ok: true, push: r.push.map((x) => ({ kod: x.kod, text: text('van', x.sprak, r.namn, p.stjarnor) })) });
      if (r.push.length) ctx.waitUntil(kompisPush(env, r.namn, p.stjarnor, r.push));
      return svar({ ok: true });
    }
    if (sok === '/bort') return svar(await hub.bort(id));
    // byten av dubbletter med kompisar (rapporten s3)
    const kortId = (v) => (Number.isInteger(v) && v >= 0 && v < 1000 ? v : null);
    if (sok === '/dubb') {
      const kort = (Array.isArray(d.kort) ? d.kort : []).map(kortId).filter((v) => v != null).slice(0, 80);
      return svar(await hub.dubb(id, kort, nu));
    }
    if (sok === '/byte') {
      const kod = String(d.kod ?? '').replace(/\D/g, ''), ge = kortId(d.ge), vill = kortId(d.vill);
      if (!KOD_RE.test(kod)) return svar({ ok: false, fel: 'kod' });
      if (ge == null || vill == null) return svar({ ok: false, fel: 'kort' });
      return svar(await hub.byte(id, kod, ge, vill, nu));
    }
    if (sok === '/byten') return svar(await hub.byten(id, nu));
    if (sok === '/byte/svar' || sok === '/byte/klar') {
      const bid = Number.isInteger(d.bid) ? d.bid : -1;
      return svar(sok === '/byte/svar' ? await hub.byteSvar(id, bid, !!d.ja, nu) : await hub.byteKlar(id, bid, nu));
    }
    return svar({ ok: false, fel: 'okänd adress' }, 404);
  },
  async scheduled(ev, env, ctx) { ctx.waitUntil(tillbaka(env, ev.scheduledTime || Date.now())); },
};

// ---------- Hubben: allt i en SQLite-Durable Object ----------
// spelare  id (installationens uuid), kod (sex siffror), namn, sprak, tz, token, rang, streak,
//          sedd (ms, senast hörd), dag + stjarnor/tips/ledtradar/dag_t (senaste dagens fall),
//          vpush (lokalt datum för senaste kompispush), tb (0/1/2 = skickade kom tillbaka-push), tb_t
// vanner   (a, b) = två koder, en rad åt varje håll
export class Hub extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS spelare (id TEXT PRIMARY KEY, kod TEXT NOT NULL UNIQUE, namn TEXT NOT NULL, sprak TEXT NOT NULL, tz TEXT NOT NULL,
        token TEXT, rang, streak INTEGER NOT NULL DEFAULT 0, sedd INTEGER NOT NULL, dag TEXT, stjarnor INTEGER, tips INTEGER, ledtradar INTEGER, dag_t INTEGER,
        vpush TEXT, tb INTEGER NOT NULL DEFAULT 0, tb_t INTEGER, vecka TEXT, vlager INTEGER, vpoang INTEGER);
      CREATE INDEX IF NOT EXISTS spelare_vecka ON spelare (vecka, vlager, vpoang);
      CREATE INDEX IF NOT EXISTS spelare_sedd ON spelare (sedd);
      CREATE INDEX IF NOT EXISTS spelare_token ON spelare (token);
      CREATE TABLE IF NOT EXISTS vanner (a TEXT NOT NULL, b TEXT NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (a, b));
      CREATE TABLE IF NOT EXISTS kop (uuid TEXT PRIMARY KEY, t INTEGER NOT NULL, typ TEXT, sub TEXT, miljo TEXT, produkt TEXT,
        trans TEXT, orig TEXT, pris REAL, valuta TEXT, land TEXT);
      CREATE TABLE IF NOT EXISTS byten (bid INTEGER PRIMARY KEY AUTOINCREMENT, fran TEXT NOT NULL, till TEXT NOT NULL, ge INTEGER NOT NULL,
        vill INTEGER NOT NULL, status TEXT NOT NULL, t INTEGER NOT NULL, svar_t INTEGER);
      CREATE INDEX IF NOT EXISTS byten_till ON byten (till, status);
      CREATE INDEX IF NOT EXISTS byten_fran ON byten (fran);`);
    try { this.sql.exec('ALTER TABLE spelare ADD COLUMN dubb TEXT'); } catch { /* finns redan */ }
  }
  async asn(n, nu) {
    this.sql.exec('INSERT OR IGNORE INTO kop (uuid, t, typ, sub, miljo, produkt, trans, orig, pris, valuta, land) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
      n.uuid || ('x' + nu), nu, n.typ, n.sub, n.miljo, n.produkt, n.trans, n.orig, n.pris, n.valuta, n.land);
    this.sql.exec('DELETE FROM kop WHERE uuid IN (SELECT uuid FROM kop ORDER BY t DESC LIMIT -1 OFFSET 5000)');
    return true;
  }
  async asnLista() { return this.rader('SELECT * FROM kop ORDER BY t DESC LIMIT 50'); }
  // kom tillbaka-push via larm (kontot har inga lediga cron-triggers): startas av första POST, sedan var 20:e minut
  async vakt() { if ((await this.ctx.storage.getAlarm()) == null) await this.ctx.storage.setAlarm(Date.now() + MIN); return true; }
  async alarm() {
    try { await tillbaka(this.env, Date.now()); }
    finally { await this.ctx.storage.setAlarm(Date.now() + 20 * MIN); }
  }
  rader(q, ...a) { return this.sql.exec(q, ...a).toArray(); }
  rad(q, ...a) { return this.rader(q, ...a)[0] || null; }
  // den som anropar: slår upp raden och noterar besöket (nollställer kom tillbaka-räknaren)
  jag(id, nu) {
    const r = this.rad('SELECT * FROM spelare WHERE id = ?', id);
    if (r && (nu - r.sedd > MIN || r.tb)) this.sql.exec('UPDATE spelare SET sedd = ?, tb = 0, tb_t = NULL WHERE id = ?', nu, id);
    return r;
  }
  nyKod() {
    const b = new Uint32Array(1);
    for (let i = 0; i < 200; i++) {
      crypto.getRandomValues(b);
      const k = String(100000 + (b[0] % 900000));
      if (!this.rad('SELECT 1 AS x FROM spelare WHERE kod = ?', k)) return k;
    }
    throw new Error('inga lediga koder');
  }
  reg(id, p, nu) {
    let r = this.rad('SELECT kod FROM spelare WHERE id = ?', id);
    if (!r) {
      r = { kod: this.nyKod() };
      this.sql.exec('INSERT INTO spelare (id, kod, namn, sprak, tz, rang, streak, sedd) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        id, r.kod, p.namn || 'Collector', p.sprak || 'en', p.tz || '0', p.rang, p.streak || 0, nu);
    } else {
      this.sql.exec(`UPDATE spelare SET namn = COALESCE(?, namn), sprak = COALESCE(?, sprak), tz = COALESCE(?, tz), rang = COALESCE(?, rang),
        streak = COALESCE(?, streak), sedd = ?, tb = 0, tb_t = NULL WHERE id = ?`, p.namn, p.sprak, p.tz, p.rang, p.streak, nu, id);
    }
    if (p.token !== undefined) {
      if (p.token) this.sql.exec('UPDATE spelare SET token = NULL WHERE token = ? AND id <> ?', p.token, id); // en telefon = en spelare
      this.sql.exec('UPDATE spelare SET token = ? WHERE id = ?', p.token || null, id);
    }
    return { kod: r.kod };
  }
  antal(kod) { return this.rad('SELECT COUNT(*) AS n FROM vanner WHERE a = ?', kod).n; }
  lista(kod, dag, nu) {
    return this.rader(`SELECT s.kod, s.namn, s.rang, s.streak, s.dag, s.stjarnor, s.tips, s.ledtradar, s.dag_t, s.sedd, s.dubb
      FROM vanner v JOIN spelare s ON s.kod = v.b WHERE v.a = ? ORDER BY v.t`, kod).map((s) => ({
      kod: s.kod, namn: s.namn, rang: s.rang ?? null, streak: s.streak, dubb: (() => { try { return JSON.parse(s.dubb || '[]'); } catch { return []; } })(),
      idag: s.dag && s.dag === dag ? { stjarnor: s.stjarnor, tips: s.tips, ledtradar: s.ledtradar, t: s.dag_t } : null,
      inne: nu - s.sedd < INNE,
    }));
  }
  vanner(id, dag, nu) {
    const jag = this.jag(id, nu);
    if (!jag) return { ok: false, fel: 'id', kod: null, vanner: [] };
    return { kod: jag.kod, vanner: this.lista(jag.kod, dag || lokal(nu, jag.tz).dag, nu) };
  }
  van(id, kod, nu) {
    const jag = this.jag(id, nu);
    if (!jag) return { ok: false, fel: 'id' };
    if (kod === jag.kod) return { ok: false, fel: 'egen' };
    if (!this.rad('SELECT 1 AS x FROM spelare WHERE kod = ?', kod)) return { ok: false, fel: 'kod' };
    if (!this.rad('SELECT 1 AS x FROM vanner WHERE a = ? AND b = ?', jag.kod, kod)) {
      if (this.antal(jag.kod) >= MAX_VANNER || this.antal(kod) >= MAX_VANNER) return { ok: false, fel: 'full' };
      this.sql.exec('INSERT OR IGNORE INTO vanner (a, b, t) VALUES (?, ?, ?), (?, ?, ?)', jag.kod, kod, nu, kod, jag.kod, nu);
    }
    return { ok: true, vanner: this.lista(jag.kod, lokal(nu, jag.tz).dag, nu) };
  }
  vanBort(id, kod, nu) {
    const jag = this.jag(id, nu);
    if (!jag) return { ok: false, fel: 'id' };
    this.sql.exec('DELETE FROM vanner WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)', jag.kod, kod, kod, jag.kod);
    return { ok: true };
  }
  // sparar dagens resultat (första gången per dag) och svarar med vilka kompisar som ska få push
  dag(id, p, nu) {
    const jag = this.jag(id, nu);
    if (!jag) return { ok: false, fel: 'id' };
    this.sql.exec('UPDATE spelare SET streak = COALESCE(?, streak), rang = COALESCE(?, rang) WHERE id = ?', p.streak, p.rang, id);
    if (jag.dag && p.dag <= jag.dag) return { ok: true, namn: jag.namn, push: [] };
    this.sql.exec('UPDATE spelare SET dag = ?, stjarnor = ?, tips = ?, ledtradar = ?, dag_t = ? WHERE id = ?', p.dag, p.stjarnor, p.tips, p.ledtradar, nu, id);
    // veckans flest vunna dueller (sedan antal kort i albumet)
    const v = veckaAv(p.dag);
    if (jag.vecka !== v || p.stjarnor > (jag.vlager || 0) || (p.stjarnor === jag.vlager && p.tips > (jag.vpoang || 0)))
      this.sql.exec('UPDATE spelare SET vecka = ?, vlager = ?, vpoang = ? WHERE id = ?', v, p.stjarnor, p.tips, id);
    const push = [];
    for (const f of this.rader(`SELECT s.id, s.kod, s.token, s.sprak, s.tz, s.dag, s.vpush FROM vanner v JOIN spelare s ON s.kod = v.b
      WHERE v.a = ? AND s.token IS NOT NULL`, jag.kod)) {
      if (f.dag && f.dag >= p.dag) continue;          // har redan löst dagens fall
      const l = lokal(nu, f.tz);
      if (l.h < 8 || l.h >= 22) continue;             // tysta timmar 22–08 hos mottagaren
      if (f.vpush === l.dag) continue;                // högst en kompispush per mottagare och dag
      this.sql.exec('UPDATE spelare SET vpush = ? WHERE id = ?', l.dag, f.id);
      push.push({ kod: f.kod, token: f.token, sprak: f.sprak });
    }
    return { ok: true, namn: jag.namn, push };
  }
  // veckotopplistan: de 20 bästa den här veckan + min egen plats
  topp(id, vecka, nu) {
    const jag = this.jag(id, nu);
    const topp = this.rader('SELECT kod, namn, vlager, vpoang FROM spelare WHERE vecka = ? ORDER BY vlager DESC, vpoang DESC LIMIT 20', vecka)
      .map((r, i) => ({ plats: i + 1, namn: r.namn, lager: r.vlager, poang: r.vpoang, jag: !!jag && r.kod === jag.kod }));
    let min = null;
    if (jag && jag.vecka === vecka) {
      const n = this.rad('SELECT COUNT(*) AS n FROM spelare WHERE vecka = ? AND (vlager > ? OR (vlager = ? AND vpoang > ?))', vecka, jag.vlager, jag.vlager, jag.vpoang).n;
      min = { plats: n + 1, lager: jag.vlager, poang: jag.vpoang };
    }
    const antal = this.rad('SELECT COUNT(*) AS n FROM spelare WHERE vecka = ?', vecka).n;
    return { ok: true, vecka, topp, min, antal };
  }
  // ---------- byten (s3): ett erbjudande «jag ger ge, du ger vill». Avsändaren har redan lagt undan sitt kort lokalt.
  dubb(id, kort, nu) {
    const jag = this.jag(id, nu);
    if (!jag) return { ok: false, fel: 'id' };
    this.sql.exec('UPDATE spelare SET dubb = ? WHERE id = ?', JSON.stringify(kort), id);
    return { ok: true };
  }
  byte(id, kod, ge, vill, nu) {
    const jag = this.jag(id, nu);
    if (!jag) return { ok: false, fel: 'id' };
    if (!this.rad('SELECT 1 AS x FROM vanner WHERE a = ? AND b = ?', jag.kod, kod)) return { ok: false, fel: 'van' };
    if (this.rad("SELECT COUNT(*) AS n FROM byten WHERE fran = ? AND status = 'ny'", jag.kod).n >= 5) return { ok: false, fel: 'manga' };
    this.sql.exec("INSERT INTO byten (fran, till, ge, vill, status, t) VALUES (?, ?, ?, ?, 'ny', ?)", jag.kod, kod, ge, vill, nu);
    return { ok: true, bid: this.rad('SELECT last_insert_rowid() AS b').b };
  }
  byten(id, nu) {
    const jag = this.jag(id, nu);
    if (!jag) return { ok: false, fel: 'id', in: [], ut: [] };
    this.sql.exec("UPDATE byten SET status = 'ut', svar_t = ? WHERE status = 'ny' AND t < ?", nu, nu - 7 * DAG);   // en vecka utan svar
    const namn = (k) => this.rad('SELECT namn FROM spelare WHERE kod = ?', k)?.namn || '?';
    return {
      ok: true,
      in: this.rader("SELECT bid, fran, ge, vill, t FROM byten WHERE till = ? AND status = 'ny' ORDER BY t", jag.kod).map((b) => ({ bid: b.bid, kod: b.fran, namn: namn(b.fran), ge: b.ge, vill: b.vill, t: b.t })),
      ut: this.rader('SELECT bid, till, ge, vill, status, t FROM byten WHERE fran = ? ORDER BY t', jag.kod).map((b) => ({ bid: b.bid, kod: b.till, namn: namn(b.till), ge: b.ge, vill: b.vill, status: b.status, t: b.t })),
    };
  }
  byteSvar(id, bid, ja, nu) {
    const jag = this.jag(id, nu);
    if (!jag) return { ok: false, fel: 'id' };
    const b = this.rad("SELECT bid FROM byten WHERE bid = ? AND till = ? AND status = 'ny'", bid, jag.kod);
    if (!b) return { ok: false, fel: 'byte' };
    this.sql.exec('UPDATE byten SET status = ?, svar_t = ? WHERE bid = ?', ja ? 'ja' : 'nej', nu, bid);
    return { ok: true };
  }
  byteKlar(id, bid, nu) {
    const jag = this.jag(id, nu);
    if (!jag) return { ok: false, fel: 'id' };
    this.sql.exec("DELETE FROM byten WHERE bid = ? AND fran = ? AND status <> 'ny'", bid, jag.kod);
    return { ok: true };
  }
  bort(id) {
    const r = this.rad('SELECT kod FROM spelare WHERE id = ?', id);
    if (r) { this.sql.exec('DELETE FROM byten WHERE fran = ? OR till = ?', r.kod, r.kod); this.sql.exec('DELETE FROM vanner WHERE a = ? OR b = ?', r.kod, r.kod); this.sql.exec('DELETE FROM spelare WHERE id = ?', id); }
    return { ok: true };
  }
  glomToken(tokens) { for (const t of tokens) this.sql.exec('UPDATE spelare SET token = NULL WHERE token = ?', t); }
  // installationer som varit tysta i ett halvår glöms helt (vi sparar inte mer än funktionen kräver)
  rensa(nu) {
    this.sql.exec('DELETE FROM vanner WHERE a IN (SELECT kod FROM spelare WHERE sedd < ?) OR b IN (SELECT kod FROM spelare WHERE sedd < ?)', nu - GLOM, nu - GLOM);
    this.sql.exec('DELETE FROM spelare WHERE sedd < ?', nu - GLOM);
    this.sql.exec('DELETE FROM byten WHERE t < ?', nu - 30 * DAG);
  }
  // kom tillbaka: steg 1 efter 3 dagar utan besök, steg 2 efter 7, steg 3 efter 14, sedan tyst. Bara 17–20 i mottagarens egen tid.
  plan(nu, bara) {
    return this.rader(`SELECT kod, token, sprak, tz, sedd, tb FROM spelare WHERE token IS NOT NULL AND tb < 3 AND sedd < ?
      AND (tb_t IS NULL OR tb_t < ?) ORDER BY sedd LIMIT 2000`, nu - TB1, nu - TB1)
      .filter((r) => !bara || bara.includes(r.kod))
      .map((r) => ({ kod: r.kod, token: r.token, sprak: r.sprak, tz: r.tz, steg: nu - r.sedd >= TB3 ? 3 : nu - r.sedd >= TB2 ? 2 : 1, tb: r.tb }))
      .filter((r) => r.steg > r.tb)
      .filter((r) => { const h = lokal(nu, r.tz).h; return h >= 17 && h < 20; })
      .slice(0, PER_VARV);
  }
  tbKlart(lista, nu) { for (const p of lista) this.sql.exec('UPDATE spelare SET tb = ?, tb_t = ? WHERE kod = ?', p.steg, nu, p.kod); }
}
