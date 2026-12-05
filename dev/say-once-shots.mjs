// Click-through review shots for the say-it-once screens, at 1440 and 375 px, English and Spanish:
//   node dev/say-once-shots.mjs <base url> <dir>
// Prints sideways scroll per screen. Against the local server (node dev/dev-server.js) the AI is the pretend one.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire((process.env.PLAYWRIGHT_DIR || new URL('../', import.meta.url).pathname).replace(/\/?$/, '/') + 'x.js');
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://localhost:8788', out = process.argv[3] || 'docs/say-once'; fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }));
const SIZES = { 1440: { viewport: { width: 1440, height: 900 } }, 375: { viewport: { width: 375, height: 760 }, isMobile: true, hasTouch: true } };
let bad = 0;
for (const lang of ['en', 'es']) for (const w of [1440, 375]) {
  const ctx = await browser.newContext(Object.assign({ bypassCSP: true }, SIZES[w], lang === 'es' ? { locale: 'es-MX' } : {}));
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  const shot = async (name) => { await p.waitForTimeout(500); const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > w) bad++; console.log(lang, w, name, sw > w ? 'SIDEWAYS ' + sw : 'fits'); await p.screenshot({ path: out + '/' + lang + '-' + w + '-' + name + '.png' }); };
  await p.goto(base + '/app/'); await p.waitForSelector('.opening h1');
  const hz = p.locator('[data-hz="wildfire"]'); if (await hz.count()) { await hz.click(); await p.waitForSelector('.opening .choice[data-open]'); }
  await shot('1-opening');
  await p.locator('.opening .choice[data-open="deep"]').click(); await shot('2-story');
  await p.fill('#composerIn', lang === 'es' ? 'Alquilo. Presenté el reclamo el 12 de agosto. Escribí a mi ajustador el 3 y el 20 de septiembre y llamé el 6 de octubre. No me responden.' : 'I rent. I filed on Aug 12. I emailed my adjuster on Sep 3 and Sep 20 and called on Oct 6. No reply since.');
  await p.click('#send'); await p.waitForSelector('.choices:not(.done) .choice[data-v="own"]'); await shot('3-asks');
  await p.locator('.choices:not(.done) .choice[data-v="own"]').click(); await shot('4-own-ask');
  await p.fill('#composerIn', lang === 'es' ? 'Que me den una fecha para decidir mi reclamo; y que paguen el hotel' : 'Give me a date for a decision on my claim; and pay for the hotel'); await p.click('#send');
  await p.waitForSelector('.choices:not(.done) .choice[data-key="ownPick"]'); await shot('5-one-ask');
  await p.locator('.choices:not(.done) .choice[data-key="ownPick"]').first().click();
  await p.waitForSelector('#letter p.subj', { state: 'attached' }); await shot('6-letter');
  if (errs.length) { bad++; console.log('errors', errs); }
  await ctx.close();
}
await browser.close(); console.log(bad ? bad + ' PROBLEMS' : 'ALL FIT'); process.exit(bad ? 1 : 0);
