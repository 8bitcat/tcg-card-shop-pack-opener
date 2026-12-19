import { chromium } from 'playwright';
import { startServer } from '../serve.mjs';
const srv = await startServer(9877); const br = await chromium.launch();
for (const [w,h] of [[390,844],[430,932],[375,667],[1032,1376]]) {
  const pg = await br.newPage({ viewport: { width: w, height: h } });
  await pg.goto('http://127.0.0.1:9877/?lang=sv&notch=1'); await pg.waitForFunction(() => window.__V && window.__S);
  await pg.waitForTimeout(500);
  console.log(w,h, JSON.stringify(await pg.evaluate(() => { const V = window.__V; return { W: V.W, H: V.H, S: V.S, top: V.top, bot: V.bot }; })));
  await pg.close();
}
await br.close(); srv.close();
