// Review shots for the desk-polish branch: landing tour (demo beside the exchanges), Desk theme icon, chat delete and undo,
// the breathing figure. 1440 and 375 px, light and dark. Usage: node dev/review-desk-polish.mjs <out dir>
import fs from 'node:fs';
import { createRequire } from 'node:module';
let chromium;
for (const dir of [new URL('../', import.meta.url).pathname, process.env.PLAYWRIGHT_DIR].filter(Boolean)) {
  try { chromium = createRequire(dir.replace(/\/?$/, '/') + 'x.js')('playwright').chromium; break; } catch (e) {}
}
const { server } = await import('./dev-server.js');
const PORT = +(process.env.PORT || 8823); await new Promise((r) => server.listen(PORT, r));
const base = 'http://localhost:' + PORT, out = process.argv[2] || 'shots'; fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }));
const SEED = { chats: [
  { id: 'cA', at: Date.now() - 864e5, title: 'Offer far under my estimate', step: 'free', hazard: 'wildfire', msgs: [{ r: 'u', x: 'They offered less' }], letter: 'Subject: S\n\nDear Claims Team,\n\nText.' },
  { id: 'cB', at: Date.now() - 3 * 864e5, title: 'Adjuster visit Friday', step: 'free', hazard: 'wildfire', msgs: [{ r: 'u', x: 'visit' }] },
  { id: 'cC', at: Date.now() - 6 * 864e5, title: 'No reply for 7 weeks', step: 'free', hazard: 'wildfire', msgs: [{ r: 'u', x: 'quiet' }] }
], cur: null, record: [], hazard: 'wildfire' };
for (const theme of ['light', 'dark']) for (const [w, h, tag] of [[1440, 900, 'desk'], [375, 760, 'phone']]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', isMobile: w < 500, hasTouch: w < 500 });
  await ctx.addInitScript(([t, seed]) => { try { if (t === 'dark') localStorage.setItem('ns-theme', 'dark'); if (!localStorage.getItem('ns-desk-v1')) localStorage.setItem('ns-desk-v1', seed); } catch (e) {} }, [theme, JSON.stringify(SEED)]);
  const p = await ctx.newPage();
  const name = (n) => out + '/' + tag + '-' + theme + '-' + n + '.png';
  await p.goto(base + '/'); await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelector('.tour').scrollIntoView()); await p.waitForTimeout(400);
  await p.screenshot({ path: name('landing-tour') });
  await p.evaluate(() => scrollBy(0, 500)); await p.waitForTimeout(300);
  await p.screenshot({ path: name('landing-tour-scrolled') });
  await p.goto(base + '/app/'); await p.waitForTimeout(500);
  if (tag === 'phone') { await p.screenshot({ path: name('desk-topbar') }); await p.click('#sideOpen'); await p.waitForTimeout(350); }
  await p.screenshot({ path: name('desk-sidebar') });
  await p.locator('.h-del').nth(1).click(); await p.waitForTimeout(200);
  await p.screenshot({ path: name('desk-undo') });
  if (tag === 'desk') { await p.click('#sideFold'); await p.waitForTimeout(500); await p.screenshot({ path: name('desk-rail') }); await p.click('#sideUnfold'); }
  await p.goto(base + '/app/#/breathe'); await p.waitForTimeout(400);
  await p.screenshot({ path: name('breathe') });
  await ctx.close();
}
// the breath, moving: in and out, light, 1440
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const p = await ctx.newPage(); await p.goto(base + '/app/#/breathe'); await p.waitForSelector('#bstart');
await p.locator('.breath').screenshot({ path: out + '/breath-0-rest.png' });
await p.click('#bstart'); await p.waitForTimeout(4200); await p.locator('.breath').screenshot({ path: out + '/breath-1-in.png' });
await p.waitForTimeout(6100); await p.locator('.breath').screenshot({ path: out + '/breath-2-out.png' });
await browser.close(); server.close();
console.log('shots in', out);
