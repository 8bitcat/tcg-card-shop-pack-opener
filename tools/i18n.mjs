// Språken: node tools/i18n.mjs ut     → tools/i18n/kalla.json (alla engelska texter med svenskan som stöd) och butik-kalla.json
//          node tools/i18n.mjs koll   → varje js/i18n/<kod>.js har alla texter, samma {0}-platser och bara tecken som typsnittet har,
//                                       och varje tools/i18n/butik-<kod>.json håller App Store-gränserna
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const JS = path.join(ROT, 'js'), UT = path.join(ROT, 'tools', 'i18n');
const SPRAK = ['de', 'fr', 'es', 'it', 'pt', 'nl', 'da', 'nb', 'fi', 'pl', 'tr', 'id', 'ms'];
const STR = String.raw`'((?:[^'\\]|\\.)*)'`;
const PAR = new RegExp(String.raw`\[\s*${STR}\s*,\s*${STR}\s*\]`, 'g');
const avEsc = (s) => s.replace(/\\'/g, "'").replace(/\\\\/g, '\\').replace(/\\n/g, '\n');

function samla() {
  const ut = new Map();
  for (const f of fs.readdirSync(JS).filter((f) => f.endsWith('.js') && !['stats8.js', 'flerspel8.js', 'kit.js', 'font.js', 'folk.js', 'i18n'].includes(f))) {
    const src = fs.readFileSync(path.join(JS, f), 'utf8');
    for (const m of src.matchAll(PAR)) {
      const en = avEsc(m[1]), sv = avEsc(m[2]);
      if (en.startsWith('#') || !/[A-Za-z]/.test(en) || /^\d+$/.test(en)) continue;
      if (f === 'main.js' && /^\d{10}$/.test(en)) continue;
      if (!ut.has(en)) ut.set(en, { en, sv, fil: f });
    }
  }
  // texterna i serverns push (inte i spelet) tas inte med; RESERV-listan i main.js är appnamn
  return [...ut.values()].filter((x) => !/^\d{10}$/.test(x.en));
}

function butik() {
  const md = fs.readFileSync(path.join(ROT, 'app', 'appstore-en.md'), 'utf8').replace(/\r\n/g, '\n');
  const b = (r) => (md.match(new RegExp(`\\*\\*${r}\\*\\*[^\\n]*\\n\`\`\`\\n([\\s\\S]*?)\\n\`\`\``)) || [])[1];
  return { name: b('Name'), subtitle: b('Subtitle'), promo: b('Promotional Text'), description: b('Description'), keywords: b('Keywords'), whatsNew: b("What's New") };
}

const cmd = process.argv[2] || 'koll';
if (cmd === 'ut') {
  fs.mkdirSync(UT, { recursive: true });
  const l = samla();
  fs.writeFileSync(path.join(UT, 'kalla.json'), JSON.stringify(l.map(({ en, sv }) => ({ en, sv })), null, 1));
  fs.writeFileSync(path.join(UT, 'butik-kalla.json'), JSON.stringify({ store: butik() }, null, 1));
  console.log(`${l.length} texter → tools/i18n/kalla.json, butik → tools/i18n/butik-kalla.json`);
} else {
  const { known } = await import('../js/font.js');
  const l = samla();
  let fel = 0;
  for (const k of SPRAK) {
    const f = path.join(JS, 'i18n', `${k}.js`);
    if (!fs.existsSync(f)) { console.log(`✗ ${k}: js/i18n/${k}.js saknas`); fel++; continue; }
    const ord = (await import('file:///' + f.replace(/\\/g, '/') + '?t=' + Date.now())).default;
    const saknas = l.filter((x) => !(x.en in ord));
    const plats = l.filter((x) => x.en in ord && (x.en.match(/\{\d\}/g) || []).sort().join() !== (String(ord[x.en]).match(/\{\d\}/g) || []).sort().join());
    const tecken = new Set();
    for (const v of Object.values(ord)) for (const ch of String(v).replace(/\{\d\}/g, '')) if (ch !== '\n' && !known(ch)) tecken.add(ch);
    const B = fs.existsSync(path.join(UT, `butik-${k}.json`)) ? JSON.parse(fs.readFileSync(path.join(UT, `butik-${k}.json`), 'utf8')).store : null;
    const bf = [];
    if (!B) bf.push('butik saknas');
    else for (const [f2, max] of [['name', 30], ['subtitle', 30], ['promo', 170], ['description', 4000], ['keywords', 100], ['whatsNew', 4000]]) { if (!B[f2]) bf.push(f2 + ' saknas'); else if (B[f2].length > max) bf.push(`${f2} ${B[f2].length}/${max}`); }
    const ok = !saknas.length && !plats.length && !tecken.size && !bf.length;
    if (!ok) fel++;
    console.log(`${ok ? '✓' : '✗'} ${k}: ${Object.keys(ord).length} texter${saknas.length ? `, ${saknas.length} saknas (t.ex. «${saknas[0].en}»)` : ''}${plats.length ? `, fel {0} i ${plats.length} (t.ex. «${plats[0].en}»)` : ''}${tecken.size ? `, tecken utan glyf: ${[...tecken].join(' ')}` : ''}${bf.length ? `, butik: ${bf.join(', ')}` : ''}`);
  }
  process.exit(fel ? 1 : 0);
}
