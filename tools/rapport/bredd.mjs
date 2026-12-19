// Kollar att korta knapptexter får plats på alla språk: node tools/rapport/bredd.mjs "Build:60:19" "Menu:64:23" …
// varje argument = engelsk text:knappens bredd:plats för ikon och marginal (logiska punkter, smalaste skärmen W=195)
globalThis.window = globalThis; globalThis.document = { createElement: () => ({ getContext: () => ({}) }) };
const { textW } = await import('../../js/font.js');
const SPRAK = ['de', 'fr', 'es', 'it', 'pt', 'nl', 'da', 'nb', 'fi', 'pl', 'tr', 'id', 'ms'];
let fel = 0;
for (const a of process.argv.slice(2)) {
  const [en, w, plats] = a.split(':'); const max = +w - +plats;
  for (const k of ['en', ...SPRAK]) {
    const s = k === 'en' ? en : (await import(`../../js/i18n/${k}.js`)).default[en];
    if (s == null) { console.log(`? ${k} saknar ${en}`); continue; }
    const tw = textW(s);
    if (tw > max) { console.log(`✗ ${k} «${s}» ${tw} > ${max}`); fel++; }
  }
}
console.log(fel ? `${fel} för långa` : 'alla får plats');
