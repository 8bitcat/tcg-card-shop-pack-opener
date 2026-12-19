// TCG Card Shop – språken. Varje text i spelet skrivs som paret [engelska, svenska] och slås upp med T().
// De andra tretton språken ligger i js/i18n/<kod>.js som en ordbok { "engelsk text": "översättning" }.
// Saknas en översättning visas engelskan. {0}, {1} … byts mot argumenten.
//   ?lang=fi   tvingar ett språk (prov och skärmbilder)
// Bara språk med latinska bokstäver, eftersom pixeltypsnittet (font.js) ritar dem (BESLUT.md).
export const SPRAKLISTA = [
  ['en', 'English'], ['sv', 'Svenska'], ['de', 'Deutsch'], ['fr', 'Français'], ['es', 'Español'],
  ['it', 'Italiano'], ['pt', 'Português'], ['nl', 'Nederlands'], ['da', 'Dansk'], ['nb', 'Norsk'],
  ['fi', 'Suomi'], ['pl', 'Polski'], ['tr', 'Türkçe'], ['id', 'Bahasa Indonesia'], ['ms', 'Bahasa Melayu'],
];
const KODER = SPRAKLISTA.map(([k]) => k);
const MINNE = 'tcgcardshop.sprak';

function valj() {
  const fraga = (() => { try { return new URLSearchParams(location.search).get('lang'); } catch { return null; } })();
  if (fraga && KODER.includes(fraga)) return fraga;
  const sparat = (() => { try { return localStorage.getItem(MINNE); } catch { return null; } })();
  if (sparat && KODER.includes(sparat)) return sparat;
  const lista = (typeof navigator !== 'undefined' && (navigator.languages || [navigator.language])) || [];
  for (const l of lista) {
    let k = String(l || '').toLowerCase().slice(0, 2);
    if (k === 'no' || k === 'nn') k = 'nb';
    if (k === 'in') k = 'id';
    if (KODER.includes(k)) return k;
  }
  return 'en';
}

export const SPRAK = typeof window === 'undefined' ? 'en' : valj();
let ordbok = {};
if (SPRAK !== 'en' && SPRAK !== 'sv') {
  try { ordbok = (await import(`./i18n/${SPRAK}.js`)).default || {}; } catch (e) { console.warn('språkfilen saknas', SPRAK, e?.message); }
}

export function T(par, ...arg) {
  let s;
  if (Array.isArray(par)) s = SPRAK === 'sv' ? par[1] : SPRAK === 'en' ? par[0] : (ordbok[par[0]] ?? par[0]);
  else s = String(par ?? '');
  for (let i = 0; i < arg.length; i++) s = s.split('{' + i + '}').join(String(arg[i]));
  return s;
}
export const sprakNamn = (k = SPRAK) => (SPRAKLISTA.find((x) => x[0] === k) || SPRAKLISTA[0])[1];
export function bytSprak(k) {
  if (!KODER.includes(k) || k === SPRAK) return;
  try { localStorage.setItem(MINNE, k); } catch { /* spärrat */ }
  try { const u = new URL(location.href); u.searchParams.delete('lang'); location.replace(u.toString()); } catch { location.reload(); }
}
// tal med tusentalsavgränsare utan Intl (som pixeltypsnittet kan rita)
export function tal(n) {
  n = Math.floor(+n || 0);
  const s = String(Math.abs(n)), sep = SPRAK === 'en' || SPRAK === 'ms' || SPRAK === 'id' ? ',' : ' ';
  let ut = '';
  for (let i = 0; i < s.length; i++) { if (i && (s.length - i) % 3 === 0) ut += sep; ut += s[i]; }
  return (n < 0 ? '-' : '') + ut;
}
export function tid(sek) {
  sek = Math.max(0, Math.floor(sek));
  return Math.floor(sek / 60) + ':' + String(sek % 60).padStart(2, '0');
}
