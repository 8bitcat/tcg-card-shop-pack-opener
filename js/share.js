// Delning: inbjudan med kompiskoden i texten och appens RIKTIGA App Store-länk (flerspel8.dela, aldrig en egen webbsida).
import { T } from './sprak.js';
import { APP_STORE_ID } from './config.js';
import { KORT, SALLSYNT } from './kort.js';
import * as GR from './grafik.js';
import { text } from './font.js';

export async function shareInvite(code) {
  const msg = T(['Run a card shop with me in TCG Card Shop! Add my friend code {0} and let\'s see who wins the most duels this week.', 'Driv en kortbutik med mig i TCG Card Shop! Lägg till min kompiskod {0}, så ser vi vem som vinner flest dueller den här veckan.'], code);
  try { const r = await window.flerspel8.dela({ id: APP_STORE_ID, text: msg, titel: 'TCG Card Shop' }); return r !== 'avbruten'; } catch { return false; }
}
export async function shareCard(namn) {
  const msg = T(['I just pulled {0} in TCG Card Shop! What\'s in your next pack?', 'Jag drog precis {0} i TCG Card Shop! Vad finns i ditt nästa paket?'], namn);
  try { const r = await window.flerspel8.dela({ id: APP_STORE_ID, text: msg, titel: 'TCG Card Shop' }); return r !== 'avbruten'; } catch { return false; }
}

// ---------- dela ditt drag (rapporten s9) ----------
// En bild av kortet med «Jag drog …!» och kompiskoden, i pixelstilen (heltalsförstoring, ingen utjämning).
const SK = 6, BW = 120, BH = 160;
export function dragBild(id, kod) {
  const c = KORT[id], glans = c.sallsynt === 'legend' ? ['#fff4b0', '#f6d050', '#c8862a'] : ['#f4e0ff', '#c8a8f0', '#7a5cc8'];
  const liten = document.createElement('canvas'); liten.width = BW; liten.height = BH;
  const g = liten.getContext('2d'); g.imageSmoothingEnabled = false;
  g.fillStyle = '#2c1d2e'; g.fillRect(0, 0, BW, BH);
  // strålar bakom kortet
  const cx = BW / 2, cy = 74;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    g.fillStyle = i % 2 ? glans[2] : glans[1];
    for (let r = 30; r < 70; r += 2) g.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 1, 1);
  }
  for (const [x, y] of [[14, 40], [104, 52], [22, 108], [98, 116], [60, 26]]) { g.fillStyle = '#fff8ec'; g.fillRect(x, y, 1, 1); g.fillStyle = glans[0]; g.fillRect(x - 1, y, 1, 1); g.fillRect(x + 1, y, 1, 1); g.fillRect(x, y - 1, 1, 1); g.fillRect(x, y + 1, 1, 1); }
  g.drawImage(GR.kortBild(id), cx - 24, cy - 32);
  text(g, T(['I pulled', 'Jag drog']), cx, 10, { align: 'c', color: '#e9dcc0' });
  text(g, c.namn + '!', cx, 20, { align: 'c', color: glans[0], shadow: '#2c1d2e' });
  text(g, T(SALLSYNT[c.sallsynt].namn), cx, 112, { align: 'c', color: SALLSYNT[c.sallsynt].farg });
  g.fillStyle = '#56321e'; g.fillRect(8, 126, BW - 16, 26); g.fillStyle = '#f6e6cf'; g.fillRect(9, 127, BW - 18, 24);
  if (kod) text(g, T(['Friend code {0}', 'Kompiskod {0}'], kod), cx, 130, { align: 'c', color: '#2c1d2e' });
  text(g, 'TCG Card Shop', cx, kod ? 141 : 135, { align: 'c', color: '#a8402c' });
  const stor = document.createElement('canvas'); stor.width = BW * SK; stor.height = BH * SK;
  const sg = stor.getContext('2d'); sg.imageSmoothingEnabled = false; sg.drawImage(liten, 0, 0, stor.width, stor.height);
  return stor;
}
// delar bilden med telefonens delningsruta när den finns, annars texten och App Store-länken (flerspel8.dela).
// Svarar med 'delad', 'kopierad' eller 'avbruten'.
export async function shareDrag(id, kod) {
  const namn = KORT[id].namn;
  const msg = kod ? T(['I just pulled {0} in TCG Card Shop! Add my friend code {1} and show me your best card.', 'Jag drog precis {0} i TCG Card Shop! Lägg till min kompiskod {1} och visa mig ditt bästa kort.'], namn, kod)
    : T(['I just pulled {0} in TCG Card Shop! What\'s in your next pack?', 'Jag drog precis {0} i TCG Card Shop! Vad finns i ditt nästa paket?'], namn);
  const url = `https://apps.apple.com/app/id${APP_STORE_ID}`;
  const cv = dragBild(id, kod);
  const P = window.Capacitor?.Plugins;
  try {
    // med de inbyggda pluginerna (kommer med nästa bygge): bilden som fil i delningsrutan
    if (P?.Share?.share && P?.Filesystem?.writeFile) {
      const data = cv.toDataURL('image/png').split(',')[1];
      const f = await P.Filesystem.writeFile({ path: 'drag.png', data, directory: 'CACHE' });
      await P.Share.share({ title: 'TCG Card Shop', text: msg, url, files: [f.uri] });
      return 'delad';
    }
    const blob = await new Promise((r) => cv.toBlob(r, 'image/png'));
    const fil = blob && new File([blob], 'tcg-card-shop.png', { type: 'image/png' });
    if (fil && navigator.canShare?.({ files: [fil] })) { await navigator.share({ title: 'TCG Card Shop', text: `${msg} ${url}`, files: [fil] }); return 'delad'; }
  } catch (e) {
    if (/cancel|abort/i.test(String(e && (e.message || e.name)))) return 'avbruten';
  }
  try { return await window.flerspel8.dela({ id: APP_STORE_ID, text: msg, titel: 'TCG Card Shop' }); } catch { return 'avbruten'; }
}
