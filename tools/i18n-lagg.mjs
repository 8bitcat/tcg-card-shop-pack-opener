// Lägger till nya texter i js/i18n/<kod>.js: node tools/i18n-lagg.mjs nya.json
// nya.json = { "<engelsk text>": { "de": "…", "fr": "…", … }, … }. Finns nyckeln redan byts värdet ut.
import fs from 'node:fs';
const nya = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const SPRAK = ['de', 'fr', 'es', 'it', 'pt', 'nl', 'da', 'nb', 'fi', 'pl', 'tr', 'id', 'ms'];
for (const k of SPRAK) {
  const f = `js/i18n/${k}.js`; let s = fs.readFileSync(f, 'utf8');
  let n = 0;
  for (const [en, tr] of Object.entries(nya)) {
    if (!tr[k]) { console.log(`✗ ${k} saknar «${en}»`); continue; }
    const rad = `  ${JSON.stringify(en)}: ${JSON.stringify(tr[k])},`;
    const re = new RegExp('^  ' + JSON.stringify(en).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ': .*$', 'm');
    if (re.test(s)) s = s.replace(re, rad); else s = s.replace(/\n};\s*$/, `\n${rad}\n};\n`);
    n++;
  }
  fs.writeFileSync(f, s); console.log(`✓ ${k}: ${n}`);
}
