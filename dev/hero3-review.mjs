// Review shots of the film on the page, paused at chosen moments. node dev/hero3-review.mjs <folder>   (serve.mjs must run on 8793)
import { createRequire } from 'node:module'; import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright'); const dir = process.argv[2]; mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch());
for (const [w, h] of [[1440, 900], [375, 812]]) for (const lang of ['en', 'es']) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 500 ? 2 : 1, isMobile: w < 500, hasTouch: w < 500, locale: 'en-US' }), p = await c.newPage(); await p.goto('http://127.0.0.1:8793/dev/concepts-3d/hero3.html?lang=' + lang); await p.waitForTimeout(700);
  for (const t of [0.2, 2.2, 4.2, 5.6, 6.4, 7.4, 9.95]) { await p.evaluate((t) => new Promise((r) => { const v = document.getElementById('film'); v.pause(); v.onseeked = () => requestAnimationFrame(() => requestAnimationFrame(r)); v.currentTime = t; }), t); await p.waitForTimeout(120); await p.screenshot({ path: `${dir}/${w}-${lang}-${t.toFixed(1)}.png` }); }
  await c.close();
}
await b.close();
