// Delning: inbjudan med kompiskoden i texten och appens RIKTIGA App Store-länk (flerspel8.dela, aldrig en egen webbsida).
import { T } from './sprak.js';
import { APP_STORE_ID } from './config.js';

export async function shareInvite(code) {
  const msg = T(['Run a card shop with me in TCG Card Shop! Add my friend code {0} and let\'s see who wins the most duels this week.', 'Driv en kortbutik med mig i TCG Card Shop! Lägg till min kompiskod {0}, så ser vi vem som vinner flest dueller den här veckan.'], code);
  try { const r = await window.flerspel8.dela({ id: APP_STORE_ID, text: msg, titel: 'TCG Card Shop' }); return r !== 'avbruten'; } catch { return false; }
}
export async function shareCard(namn) {
  const msg = T(['I just pulled {0} in TCG Card Shop! What\'s in your next pack?', 'Jag drog precis {0} i TCG Card Shop! Vad finns i ditt nästa paket?'], namn);
  try { const r = await window.flerspel8.dela({ id: APP_STORE_ID, text: msg, titel: 'TCG Card Shop' }); return r !== 'avbruten'; } catch { return false; }
}
