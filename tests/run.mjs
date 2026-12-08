import { createRequire } from 'node:module';
import fs from 'node:fs';
// Playwright: from this folder's node_modules, from PLAYWRIGHT_DIR, or from the old shared tools folder.
let chromium;
for (const dir of [new URL('../', import.meta.url).pathname, process.env.PLAYWRIGHT_DIR, '/opt/npm-tools/'].filter(Boolean)) {
  try { chromium = createRequire(dir.replace(/\/?$/, '/') + 'x.js')('playwright').chromium; break; } catch (e) {}
}
if (!chromium) { console.log('Playwright not found. Run: npm i -D playwright && npx playwright install chromium (or set PLAYWRIGHT_DIR)'); process.exit(1); }
import { server, calls, counts, feedback } from '../dev/dev-server.js';

const PORT = Number(process.env.TEST_PORT || 8799);
await new Promise((r) => server.listen(PORT, r));
const base = 'http://localhost:' + PORT;
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
// Playwright's own Chromium if installed, otherwise the Chrome already on this computer.
const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }));
// Tests never launch the computer's real mail app: the mailto link is read, then its navigation is cancelled.
const NO_MAIL = () => document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a[href^="mailto:"]'); if (a) e.preventDefault(); });
const newCtx = browser.newContext.bind(browser);
browser.newContext = async (o) => { const c = await newCtx(o); await c.addInitScript(NO_MAIL); return c; };
const SOURCES = JSON.parse(fs.readFileSync(new URL('../public/sources.json', import.meta.url), 'utf8'));
const SRC_TEXT = Object.values(SOURCES).map((s) => s.notes).join(' ');
const DESK = { width: 1440, height: 900 };
const PHONE = { viewport: { width: 375, height: 760 }, isMobile: true, hasTouch: true };
// The Desk asks "What happened?" first. Unless a test says which disaster (hazard), or wants the question itself
// (hazard: null), it answers "A wildfire", so every older test runs the wildfire path as before.
async function page(opts, path) {
  opts = Object.assign({}, opts || {});
  const hz = 'hazard' in opts ? opts.hazard : 'wildfire';
  delete opts.hazard;
  const ctx = await browser.newContext(Object.assign({ viewport: DESK }, opts));
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(base + (path || '/app/')); p.errs = errs;
  if (!path || path.startsWith('/app')) {
    await p.waitForSelector('.opening h1, .thread .m-a');
    if (hz) await answerHazard(p, hz);
  }
  return p;
}
async function answerHazard(p, hz) {
  if (await p.locator('.opening [data-hz]').count()) { await p.locator('.opening [data-hz="' + hz + '"]').click(); await p.waitForSelector('.opening h1, .thread .m-a'); }
}
const lastA = (p) => p.locator('.thread .m-a').last();
const tap = async (p, text) => { await p.locator('.choices:not(.done) .choice', { hasText: text }).first().click(); };
const send = async (p, text) => { await p.fill('#composerIn', text); await p.click('#send'); };
// The core task, all by tapping: pushed back, what they did, own or rent, one ask, a few words, the letter.
async function toLetter(p, { sit = 'They went quiet', role = 'I own it', askIx = 0, notes = 'My adjuster has not answered for 7 weeks.' } = {}) {
  await tap(p, 'They pushed back on my claim'); await tap(p, sit); await tap(p, role);
  await p.locator('.choices:not(.done) .choice').nth(askIx).click();
  await p.waitForSelector('#composerIn[placeholder*="own words"]');
  if (notes) await send(p, notes); else await tap(p, 'Skip');
  await p.waitForSelector('#letter p.subj', { state: 'attached' });
  await p.waitForSelector('.choices:not(.done) .choice:has-text("Write another letter")');
}
// Links inside a sentence are exempt from the target size rule (WCAG 2.5.8), so only non-inline controls are measured.
const minSize = (p, sel) => p.$$eval(sel, (els) => els.filter((e) => e.offsetParent && getComputedStyle(e).display !== 'inline' && e.getBoundingClientRect().width).map((e) => { const r = e.getBoundingClientRect(); return Math.min(r.width, r.height); }));
// Contrast of every visible piece of text against what is actually behind it (WCAG ratio).
const contrastScan = (p, root) => p.evaluate((rootSel) => {
  const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const bgOf = (e) => { for (let n = e; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c.length === 3 || (c.length === 4 && c[3] > 0.5)) return c.slice(0, 3); } return [255, 255, 255]; };
  const out = [];
  for (const e of document.querySelectorAll((rootSel || 'body') + ' *')) {
    if (!e.offsetParent && getComputedStyle(e).position !== 'fixed') continue;
    const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!own) continue;
    const cs = getComputedStyle(e);
    if (cs.visibility === 'hidden' || parseFloat(cs.opacity) < 1) continue;
    let o = 1; for (let n = e; n; n = n.parentElement) o *= parseFloat(getComputedStyle(n).opacity);
    if (o < 0.99) continue;
    if (e.closest(':disabled, [disabled]')) continue;
    const fg = rgb(cs.color).slice(0, 3), bg = bgOf(e);
    const a = lum(fg), b = lum(bg), r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    out.push({ t: e.textContent.trim().slice(0, 30), r: Math.round(r * 100) / 100, size: parseFloat(cs.fontSize) });
  }
  return out;
}, root);
const worst = (list) => list.reduce((m, x) => (x.r < m.r ? x : m), { r: 99 });

// 1. landing (rebuilt in phase 2): still opens the Desk, keeps the disclaimer and the real CDI line, new type only
let p = await page({}, '/');
ok((await p.locator('#startBtn').getAttribute('href')) === '/app/', 'landing Start opens the Desk');
ok(/not legal or insurance advice/i.test(await p.locator('#disclaimer').innerText()), 'landing keeps the plain disclaimer');
ok(await p.locator('a[href="tel:18009274357"]').count() >= 1, 'landing lists the CDI number');
let fams = await p.evaluate(async () => { await document.fonts.ready; return [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, '')))]; });
ok(fams.every((f) => f === 'Instrument Sans' || f === 'Source Serif 4') && fams.includes('Instrument Sans'), 'landing loads only Instrument Sans, plus Source Serif 4 for the paper in the demo: ' + fams.join(','));
await p.setViewportSize({ width: 375, height: 700 });
ok((await p.evaluate(() => document.documentElement.scrollWidth)) <= 375, 'landing: no sideways scroll at 375px');
await p.context().close();

// 2. the Desk opening: one question, three taps, a box to type or paste, no paper yet
p = await page({ colorScheme: 'dark' });
ok((await p.locator('.opening h1').innerText()) === 'What’s happening with your insurer?', 'opening asks what is happening with the insurer');
ok((await p.locator('.opening .choice').allInnerTexts()).join('|') === 'They pushed back on my claim|They’re stalling or went quiet|I got a message from them|A call or visit is coming up|I’m deep in a claim and stuck', 'opening offers the exchanges, stalling on its own, and a way in for someone deep in a claim');
ok(await p.locator('.opening .breath-line a[href="#/breathe"]').innerText() === 'Take a breath', 'opening: Take a breath is one tap away on the first screen');
ok(await p.locator('#composerIn').isVisible() && /paste/i.test(await p.locator('#composerIn').getAttribute('placeholder')), 'a box to type or paste is always there');
ok(await p.locator('#paperwrap').isHidden() && !(await p.locator('#desk').evaluate((e) => e.classList.contains('has-paper'))), 'no paper until there is one to show; chat is centered');
ok((await p.evaluate(() => getComputedStyle(document.body).backgroundColor)) === 'rgb(244, 241, 234)', 'light loads first even on a dark device');
ok((await p.locator('.side').evaluate((e) => getComputedStyle(e).backgroundColor)) === 'rgb(31, 27, 23)', 'sidebar is deep ink');
ok((await p.locator('.side-links a').allInnerTexts()).join('|') === 'Record|Steps of a claim|Take a breath|Phone lines', 'sidebar has Record and the three quiet links');
ok(/not legal or insurance advice/.test(await p.locator('#fine').innerText()) && /not staffed/.test(await p.locator('#fine').innerText()), 'honesty is one plain line under the box');
fams = await p.evaluate(async () => { await document.fonts.ready; return [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, '')))]; });
ok(!fams.includes('EB Garamond') && !fams.includes('Outfit') && fams.includes('Instrument Sans'), 'UI type is Instrument Sans, old fonts gone: ' + fams.join(','));
const radii = await p.$$eval('.choice, .composer, .send, .side-new', (els) => els.map((e) => parseFloat(getComputedStyle(e).borderTopLeftRadius)));
ok(radii.every((r) => r >= 2 && r <= 6), 'corners are crisp, 4 to 6px (' + [...new Set(radii)].join(',') + ')');
ok((await p.locator('.opening h1').evaluate((e) => getComputedStyle(e).fontWeight)) === '400', 'headline is regular weight');
ok((await contrastScan(p)).every((x) => x.r >= 4.5), 'opening: every text passes AA contrast (worst ' + JSON.stringify(worst(await contrastScan(p))) + ')');
await p.context().close();

// 3. the letter, all by tapping, paper appears and eases in
p = await page();
await tap(p, 'They pushed back on my claim');
ok(await p.locator('.opening').count() === 0 && (await p.locator('.m-u').first().innerText()) === 'They pushed back on my claim', 'a tap becomes the person’s message');
ok((await p.locator('.choices:not(.done) .choice').allInnerTexts()).join('|') === 'They said no|They offered less|They went quiet or keep stalling|Something else', 'then: said no, offered less, went quiet or stalling, something else');
await tap(p, 'They offered less');
ok((await p.locator('.choices:not(.done) .choice').allInnerTexts()).join('|') === 'I own it|I rent it|Not sure', 'then own, rent or not sure, as one quick tap');
await tap(p, 'I own it');
ok(await p.locator('.choices:not(.done) .choice small').count() === 3 && /Pick this if/.test(await p.locator('.choices:not(.done) .choice small').first().innerText()), 'every ask shows a Pick this if note');
ok(await p.locator('.choices.done').count() === 2 && await p.locator('.choices.done').first().isHidden(), 'answered choices fold away; the answer stays as the person’s message');
ok(await p.locator('#paperwrap').isHidden(), 'still no paper before the letter');
const n0 = calls.length;
await p.locator('.choices:not(.done) .choice').nth(1).click();
await p.waitForSelector('#composerIn[placeholder*="own words"]');
await send(p, 'They offered $41,200 on Nov 3. My contractor quoted $68,000.');
await p.waitForSelector('#letter p.subj', { state: 'attached' });
ok(await p.locator('#paperwrap').isVisible() && await p.locator('#desk').evaluate((e) => e.classList.contains('has-paper')), 'the paper appears on the right');
ok(await p.locator('#paperNote').isHidden(), 'desktop: no extra note on the paper (the chat beside it says how to finish)');
const lc = calls.slice(n0).find((c) => c.sysHead.startsWith('Write a short letter'));
ok(lc && /second contractor estimate/.test(lc.userFull) && /\$68,000/.test(lc.userFull) && /HOME: home/.test(lc.userFull), 'letter request carries the ask, their words and own/rent');
ok(await p.locator('#letter p.in').count() >= 4, 'letter lines ease in as it is written');
ok((await p.locator('#letter').evaluate((e) => getComputedStyle(e).fontFamily)).startsWith('"Source Serif 4"') && (await p.locator('.thread').evaluate((e) => getComputedStyle(e).fontFamily)).startsWith('"Instrument Sans"'), 'serif only on the paper, sans everywhere else');
ok(await p.locator('#letter .blank').count() >= 1, 'blanks to fill in are marked on the letter');
await p.waitForSelector('.choices:not(.done) .choice:has-text("Write another letter")');
const after = await p.locator('.thread .m-a').allInnerTexts();
ok(after.some((t) => /15 days is your request, not a legal deadline/.test(t) && /1-800-927-4357/.test(t) && /Source: CDI wildfire page/.test(t)), 'says what happens next, with the CDI line and its source');
ok((await p.locator('.side-history a').first().innerText()).includes('letter'), 'the chat shows in history, marked with a letter');
ok((await contrastScan(p)).every((x) => x.r >= 4.5), 'letter screen: every text passes AA contrast (worst ' + JSON.stringify(worst(await contrastScan(p))) + ')');
// copy
await p.context().grantPermissions(['clipboard-read', 'clipboard-write']);
await p.click('#copyBtn');
ok(/Dear Claims Team/.test(await p.evaluate(() => navigator.clipboard.readText())) && (await p.locator('#copyBtn').innerText()) === 'Copied', 'Copy puts the letter on the clipboard and says so');
// edit by telling the chat
const before = await p.locator('#letter p').count();
const n1 = calls.length;
await send(p, 'Can you make it shorter');
await p.waitForSelector('.m-a .tx:has-text("changed lines are highlighted")');
ok(calls.slice(n1).some((c) => c.sysHead.startsWith('You edit a letter')), 'a chat request to change the letter rewrites the letter');
ok((await p.locator('#letter p').count()) === before - 1, 'the letter got shorter');
await send(p, 'my claim number is HO-55821');
await p.waitForSelector('#letter p.changed');
ok((await p.locator('#letter p.changed').first().innerText()).includes('HO-55821'), 'a chat edit briefly highlights the changed line');
await p.waitForFunction(() => !document.querySelector('#letter p.changed'), null, { timeout: 4000 });
ok(true, 'the highlight fades');
// edit by typing on the paper
await p.locator('#letter p').last().click(); await p.keyboard.press('End'); await p.keyboard.type(' Rivera');
await p.waitForTimeout(500);
ok((await p.evaluate(() => JSON.parse(localStorage.getItem('ns-desk-v1')).chats[0].letter)).includes('Rivera'), 'typing on the letter is kept');
// another letter keeps the situation and opens a new chat
await tap(p, 'Write another letter');
ok(await p.locator('#paperwrap').isHidden() && await p.locator('.choices:not(.done) .choice small').count() === 3, 'Write another letter starts fresh at the ask, same situation');
ok(await p.locator('.side-history li').count() === 2, 'the new letter is its own chat in history');
ok(p.errs.length === 0, 'no page errors in the letter flow ' + p.errs.join('|'));
await p.reload(); await p.waitForSelector('.thread');
await p.locator('.side-history a', { hasText: 'letter' }).first().click(); await p.waitForSelector('#letter p.subj', { state: 'attached' });
ok((await p.locator('#letter').innerText()).includes('HO-55821'), 'an earlier chat reopens with its letter from history');
await p.context().close();

// 4. their message: privacy line, plain explanation, suggested ask, reply letter; the paste is never saved
p = await page();
await tap(p, 'I got a message from them');
ok(/sent to the AI to read and is not saved/.test(await lastA(p).innerText()), 'paste screen says the text goes to the AI and is not saved');
ok(await p.locator('.composer.tall').count() === 1, 'the box grows for pasting');
const PASTE = 'Dear Policyholder, after review we are offering $41,200 for dwelling repairs per the adjuster estimate. Please sign and return the enclosed release by December 15. Account 99-1234-77.';
const n2 = calls.length;
await send(p, PASTE);
await p.waitForSelector('.choices:not(.done) .choice:has-text("suggested")');
ok(/\$41,200/.test(await p.locator('.thread').innerText()) && await p.locator('#explain').isVisible() && /What their message says/.test(await p.locator('#explain').innerText()), 'their message is explained in plain words, on the chat and the paper');
ok((await p.locator('.choices:not(.done) .choice').first().innerText()).includes('Show how the number was figured'), 'suggests the ask that fits');
await tap(p, 'suggested'); await tap(p, 'I own it');
await p.waitForSelector('#letter p.subj', { state: 'attached' });
const rc = calls.slice(n2).find((c) => c.sysHead.startsWith('Write a short letter'));
ok(rc && rc.userFull.includes('<insurer_message>') && rc.userFull.includes('December 15'), 'the reply letter is written with their message');
ok((await p.locator('#paperKind').innerText()) === 'Their message and your reply', 'one paper: explanation plus reply letter');
ok(!(await p.evaluate(() => localStorage.getItem('ns-desk-v1'))).includes('99-1234-77'), 'the pasted message is not saved on the device');
await p.reload(); await p.waitForSelector('.thread .m-u');
ok(/not saved on this device/.test(await p.locator('.m-u.paste').innerText()), 'after a reload the paste shows only as not saved');
await p.context().close();

// 5. typing instead of tapping: live answer, sourced, then the right next step; long text is checked before reading it as a paste
p = await page();
await send(p, 'My insurer has not answered in 7 weeks');
await p.waitForSelector('.choices:not(.done) .choice:has-text("I own it")');
ok(/15 days of notice/.test(await p.locator('.thread').innerText()) && await p.locator('.m-a .src a').count() >= 1, 'typed situation gets a sourced live answer');
ok(!/ACTION/.test(await p.locator('.thread').innerText()), 'the ACTION line is never shown');
await tap(p, 'I own it');
await p.locator('.choices:not(.done) .choice').first().click();
ok(/7 weeks/.test(await p.evaluate(() => JSON.stringify(window.__desk.state().chat.notes))), 'what they typed becomes the letter notes');
await p.context().close();
p = await page();
await send(p, PASTE + ' ' + PASTE + ' ' + PASTE);
await p.waitForSelector('.choices:not(.done) .choice:has-text("Yes, explain it")');
ok(true, 'a long pasted message at the start asks before treating it as their message');
await tap(p, 'Yes, explain it'); await p.waitForSelector('#explain:not([hidden])');
ok(true, 'and explains it on yes');
await p.context().close();
p = await page();
await tap(p, 'A call or visit is coming up');
await p.waitForSelector('.choices:not(.done) .choice:has-text("phone call with my insurer")');
ok(true, 'call or visit asks which one is coming up');
await p.context().close();

// 6. stress: offered once, gently, never repeated
p = await page();
await send(p, 'I am so overwhelmed and exhausted');
await p.waitForSelector('.m-a.care .care-go');
ok(true, 'an overwhelmed message gets one gentle card: a minute to breathe or real phone lines');
const careNums = await p.$$eval('.m-a.care a[href^="tel:"]', (a) => a.map((x) => x.textContent.trim()));
ok(careNums.includes('988') && careNums.every((n) => SRC_TEXT.includes(n)), 'the card shows sourced lines, including 988: ' + careNums.join(', '));
ok(!/!/.test(await p.locator('.m-a.care').innerText()), 'the card is calm: no exclamation marks');
await send(p, 'I am so overwhelmed and exhausted');
await p.waitForTimeout(400);
ok(await p.locator('.m-a.care').count() === 1 && /BREATHE OFFERED: yes/.test(calls[calls.length - 1].sys), 'the card is never repeated');
await p.click('.m-a.care .care-go'); await p.waitForTimeout(300);
ok(/Breathe in/.test(await p.locator('.m-a.care .care-word').innerText()), 'the minute of breathing runs right in the card');
await p.reload(); await p.waitForSelector('.thread');
await p.click('#newChat'); await send(p, 'This is too much for me, I am falling apart');
await p.waitForSelector('.thread .m-a .tx >> nth=0'); await p.waitForTimeout(500);
ok(await p.locator('.m-a.care').count() === 0, 'and not offered again in a new chat on the same device');
await p.context().close();

// 7. sidebar pages: steps, breath, phone lines; every phone number on screen is in sources.json
p = await page({}, '/app/#/phones'); await p.waitForSelector('#page h1');
const nums = await p.$$eval('a[href^="tel:"]', (a) => a.map((x) => x.textContent.trim()));
ok(nums.length >= 3 && nums.every((n) => SRC_TEXT.includes(n)), 'phone lines all come from sources.json: ' + nums.join(', '));
ok(/not staffed/.test(await p.locator('#page').innerText()), 'phone lines say Next Step is not staffed');
ok((await p.locator('#page .lines a').first().evaluate((e) => getComputedStyle(e).fontWeight)) === '300', 'numbers people need are set large and light');
await p.click('.side-links a[data-page="steps"]'); await p.waitForSelector('.stages');
ok(await p.locator('.stages > li').count() === 7, 'steps of a claim: seven stages for owners');
await p.click('.seg button[data-r="rent"]'); ok(await p.locator('.stages > li').count() === 5, 'and five for renters');
const stepNums = (await p.locator('#page').innerText()).match(/1-\d{3}-\d{3}-\d{4}/g) || [];
ok(stepNums.every((n) => SRC_TEXT.includes(n)), 'numbers in the steps are in sources.json');
await p.click('.side-links a[data-page="breathe"]'); await p.click('#bstart'); await p.waitForTimeout(300);
ok(/Breathe in/.test(await p.locator('#bword').innerText()), 'take a breath runs one minute of breathing');
await p.keyboard.press('Escape'); await p.waitForTimeout(200);
ok(await p.locator('#page').isHidden(), 'Escape returns to the chat');
await p.click('#newChat'); ok(await p.locator('.opening').count() === 1, 'New chat opens the first question');
ok(p.errs.length === 0, 'no page errors on the pages ' + p.errs.join('|'));
await p.context().close();

// 8. phone: chat fills the screen, the paper is a pinned card that opens full screen with Copy
p = await page(PHONE);
const sizes = [], widths = [];
const snap = async (name) => { widths.push([name, await p.evaluate(() => document.documentElement.scrollWidth)]); sizes.push([name, Math.min(...await minSize(p, '.thread .choice, .send, .topbar button, .pin, .paperbtns button, .side-links a'))]); };
await snap('open');
ok(await p.locator('.side').isHidden(), 'phone: sidebar is tucked away');
await p.click('#sideOpen'); await p.waitForTimeout(300); ok(await p.locator('.side').isVisible(), 'phone: menu opens the sidebar'); await snap('side');
await p.click('#scrim', { position: { x: 360, y: 400 } }); await p.waitForTimeout(300); ok(await p.locator('.side').isHidden(), 'phone: tapping outside closes the menu');
await toLetter(p);
await p.waitForSelector('.paperwrap.open'); await snap('paper');
ok(await p.locator('#copyBtn').isVisible() && await p.locator('#paperClose').isVisible(), 'phone: the letter opens full screen with Copy');
ok(await p.locator('#paperNote').isVisible() && /\[brackets\]/.test(await p.locator('#paperNote').innerText()), 'phone: the open letter says how to finish it ([brackets], Copy, email), since the chat is under it');
await p.click('#paperClose'); await snap('pinned');
ok(await p.locator('#pin').isVisible() && /Your letter/.test(await p.locator('#pin').innerText()), 'phone: the paper is a pinned card at the top');
await p.click('#pin'); ok(await p.locator('.paperwrap.open').isVisible(), 'phone: tapping the card opens it'); await p.click('#paperClose');
for (const r of ['steps', 'phones', 'breathe']) { await p.goto(base + '/app/#/' + r); await p.waitForSelector('#page h1'); await snap(r); }
ok(widths.every((s) => s[1] <= 375), 'phone: no sideways scroll ' + widths.filter((s) => s[1] > 375).map((s) => s[0]).join(','));
ok(sizes.every((s) => s[1] >= 44), 'phone: tap targets at least 44px ' + sizes.filter((s) => s[1] < 44).map((s) => s[0] + ':' + s[1]).join(','));
const small = await p.evaluate(() => Math.min(...[...document.querySelectorAll('body *')].filter((e) => e.offsetParent && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map((e) => parseFloat(getComputedStyle(e).fontSize))));
ok(small >= 15, 'phone: nothing under 15px (' + small + ')');
ok((await p.locator('#composerIn').evaluate((e) => parseFloat(getComputedStyle(e).fontSize))) >= 18 && (await p.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize))) === 18, 'phone: body and the box are 18px');
ok(p.errs.length === 0, 'phone: no page errors ' + p.errs.join('|'));
await p.context().close();

// 9. the honest pause: AI unavailable or out of quota. No fake reply; phone lines; try again; a plain basic letter
for (const mode of ['off', 'quota']) {
  process.env.MOCK = mode;
  p = await page();
  await send(p, 'What does replacement cost mean?');
  await p.waitForSelector('.m-a.pause');
  const t = await p.locator('.m-a.pause').innerText();
  ok(/paused|daily limit/.test(t) && /30 minutes/.test(t) && /1-800-927-4357/.test(t), mode + ': pause says so plainly, suggests 30 minutes, shows the phone lines');
  ok(await p.locator('.thread .m-a').count() === 1, mode + ': no made-up reply');
  await p.click('#newChat');
  await toLetter(p, { sit: 'They said no' }).catch(() => {});
  await p.waitForSelector('.choices:not(.done) .choice:has-text("basic letter")');
  ok(await p.locator('#paperwrap').isHidden(), mode + ': no letter appears by itself');
  await tap(p, 'basic letter'); await p.waitForSelector('#letter p.subj', { state: 'attached' });
  ok(/explain your decision in writing/.test(await p.locator('#letter').innerText()) && /not written by the assistant/.test(await p.locator('.thread').innerText()), mode + ': a basic letter on request, labelled as not from the assistant');
  ok(p.errs.filter((e) => !/Failed to load resource/.test(e)).length === 0, mode + ': no script errors ' + p.errs.join('|'));
  await p.context().close();
}
process.env.MOCK = 'ok';
p = await page();
process.env.MOCK = 'off'; await send(p, 'hello'); await p.waitForSelector('.m-a.pause');
process.env.MOCK = 'ok'; await tap(p, 'Try again'); await p.waitForSelector('.m-a:not(.pause) .tx');
ok(true, 'Try again works once the assistant is back');
await p.context().close();

// 10. reduced motion: the letter is simply there
p = await page({ reducedMotion: 'reduce' });
await toLetter(p);
ok(await p.locator('#letter p.in').count() === 0, 'reduced motion: no easing in');
await p.context().close();

// 11. banned things: no emoji, no em or en dashes, no gradients or blur, no exclamation marks in what the Desk says
p = await page();
await toLetter(p);
const txt = await p.evaluate(() => document.body.innerText);
ok(!/[–—]/.test(txt) && !/\p{Extended_Pictographic}/u.test(txt), 'no dashes or emoji on screen');
ok(!/!/.test(await p.locator('.thread').innerText()), 'no exclamation marks in the chat');
const css = fs.readFileSync(new URL('../public/desk.css', import.meta.url), 'utf8') + fs.readFileSync(new URL('../public/base.css', import.meta.url), 'utf8');
ok(!/gradient\(|backdrop-filter|blur\(/.test(css), 'no gradients, glows or blur in the CSS');
ok(!/\b(seamless|empower|effortless|peace of mind|unlock)\b/i.test(txt + fs.readFileSync(new URL('../public/desk.js', import.meta.url), 'utf8')), 'no banned words');
await p.context().close();
// 15. streaming: the person sees words arrive, and never sees the ACTION line or an unchecked source number
{
  const core = await import('../lib/core.js');
  const S = JSON.parse((await import('node:fs')).readFileSync(new URL('../public/sources.json', import.meta.url), 'utf8'));
  const all = new Set(Object.keys(S));
  // held back: whole and partial ACTION lines, half-written and unknown source numbers
  ok(core.visibleSoFar('Hello there.\nACT', S, all) === 'Hello there.', 'partial ACTION is held back');
  ok(core.visibleSoFar('Hello there. [1', S, all) === 'Hello there.', 'half-written source number is held back');
  ok(core.visibleSoFar('Hello [99] there [3].\nACTION: stage:sm', S, all) === 'Hello  there [3].', 'unknown source number dropped, ACTION line never shown');
  ok(core.visibleSoFar('See [9].', S, new Set(['2', '10'])) === 'See .', 'a source the model was not shown is dropped');
  ok(core.visibleSoFar('Fine ACTION: letter:low', S, all) === 'Fine', 'inline trailing ACTION is held back');
  // note selection: matches keep what the question needs, vague and non-English questions get everything
  const sel = (q, lang) => core.selectNoteIds(S, { lang: lang || 'en', query: q });
  const must = [
    ['What do you know about smoke damage in my house?', ['3', '2']],
    ['Do I need a list of everything I lost?', ['1', '9']],
    ['I need a place to stay, who pays for a hotel?', ['11', '1', '14']],
    ['Can FEMA help me?', ['4', '14']],
    ['They offered way less than my contractor quoted', ['10']],
    ['Can my landlord keep my deposit?', ['13']],
    ['My insurer has not answered in 7 weeks', ['10', '2']],
  ];
  for (const [q, ids] of must) { const got = sel(q); ok(got && ids.every((i) => got.includes(i)) && got.length < 15, 'notes for "' + q.slice(0, 40) + '" include ' + ids.join(',') + ' (got ' + (got ? got.join(',') : 'all') + ')'); }
  ok(sel('I do not know where to start') === null && sel('what are my first steps') === null, 'vague questions get all notes');
  ok(sel('Qué es el deducible de la casa?') === null && sel('hotel', 'es') === null && sel('我需要住的地方') === null, 'non-English questions get all notes');
  const full = core.chatSystemPrompt(S, { lang: 'en' }).length, part = core.chatSystemPrompt(S, { lang: 'en', noteIds: sel('Can FEMA help me?') }).length;
  ok(part < full * 0.6, 'FEMA question prompt is under 60% of the full prompt (' + part + ' of ' + full + ')');
  const pa = core.chatSystemParts(S, { lang: 'en', role: 'rent', who: 'other', stageLabel: 'x' }), pb = core.chatSystemParts(S, { lang: 'en', role: 'own', who: 'me', stageLabel: 'y', stress: 'ok' });
  ok(pa.stable === pb.stable && pa.volatile !== pb.volatile && /RENTS/.test(pa.volatile) && !/RENTS/.test(pa.stable), 'fixed prompt prefix does not change per person (cacheable); rent/who are at the end');
  // paid path: all notes, cache marker on the fixed prefix, stream parsed
  const realFetch = globalThis.fetch; let sent = null;
  globalThis.fetch = async (url, init) => {
    sent = JSON.parse(init.body);
    const enc = new TextEncoder(); const ev = (o) => enc.encode('event: x\ndata: ' + JSON.stringify(o) + '\n\n');
    return new Response(new ReadableStream({ start(c) { c.enqueue(ev({ type: 'message_start' })); for (const t of ['Smoke claims must be inves', 'tigated [3]. ', 'ACTION: stage', ':sm']) c.enqueue(ev({ type: 'content_block_delta', delta: { type: 'text_delta', text: t } })); c.enqueue(ev({ type: 'message_stop' })); c.close(); } }), { status: 200 });
  };
  const req = new Request('http://x/api/chat', { method: 'POST', body: JSON.stringify({ mode: 'chat', stream: true, lang: 'en', messages: [{ role: 'user', content: 'Can FEMA help me with smoke damage?' }] }) });
  const resp = await core.handle(req, { ANTHROPIC_API_KEY: 'k' }, S); const txt = await resp.text(); globalThis.fetch = realFetch;
  ok(sent.stream === true && Array.isArray(sent.system) && sent.system[0].cache_control && sent.system[0].cache_control.type === 'ephemeral' && !sent.system[1].cache_control, 'paid path marks the fixed prefix for caching');
  ok(Object.keys(S).filter((k) => !S[k].pending && (S[k].hazards || ['wildfire']).includes('wildfire')).every((k) => sent.system[0].text.includes('[' + k + '] ')), 'paid path sends all live notes of the pack so the prefix is identical every time');
  ok(Object.keys(S).filter((k) => S[k].pending).every((k) => !sent.system[0].text.includes('[' + k + '] ') && !sent.system[0].text.includes(S[k].title)), 'a pending source (TAC, until approved) is never sent to the model');
  const evs = txt.split('\n\n').filter(Boolean).map((l) => JSON.parse(l.replace(/^data: /, '')));
  const fin = evs[evs.length - 1];
  ok(fin.done && fin.text === 'Smoke claims must be investigated [3].' && fin.action && fin.action.arg === 'sm' && evs.every((e) => !/ACTION/.test(e.t || '')), 'paid path stream: text assembled, action parsed, ACTION never in a text event');
}
{
  // new server behaviour: explain picks a checked ask, revise keeps the letter shape, desk context reaches the prompt
  const core = await import('../lib/core.js');
  const S = SOURCES;
  const pe = core.parseExplain('They offer $10.\nPICK: low a2');
  ok(pe.sit === 'low' && pe.ask === 'a2' && pe.text === 'They offer $10.', 'explain: the PICK line is parsed and never shown');
  const bad = core.parseExplain('Unclear.\nPICK: low a9');
  ok(bad.sit === 'other' && bad.ask === 'a1', 'explain: an ask that is not on our list falls back to a safe one');
  ok(core.parseAction('Sure.\nACTION: edit').action.type === 'edit' && core.parseAction('x\nACTION: phones').action.type === 'phones', 'chat can ask the app to edit the letter or show phone lines');
  const withPaper = core.chatSystemPrompt(S, { lang: 'en', paper: true, ask: 'Please send me a status update.' });
  ok(/a letter to the insurer is written/.test(withPaper) && /status update/.test(withPaper) && /not staffed/.test(withPaper), 'chat prompt knows the letter on the desk and never offers a person');
  ok(core.stripBadPhones('Call 1-800-927-4357 or 1-800-555-1234.', S) === 'Call 1-800-927-4357 or [number removed: not in our sources].', 'a phone number the model invents is removed; ours stay');
  ok(core.visibleSoFar('Call 1-800-55', S, null) === 'Call', 'a half-written phone number is held back while streaming');
  const r = await core.handle(new Request('http://x/api/chat', { method: 'POST', body: JSON.stringify({ mode: 'revise', letter: '', instruction: 'x' }) }), {}, S);
  ok(r.status === 400, 'revise needs a letter and an instruction');
}
{
  // in the browser: slow stream on the Desk, record everything shown while the reply is written
  process.env.MOCK_DELAY = '45';
  p = await page();
  await p.evaluate(() => { window.__seen = []; new MutationObserver(() => { const m = document.querySelectorAll('.thread .m-a'); if (m.length) window.__seen.push(m[m.length - 1].innerText); }).observe(document.getElementById('thread'), { childList: true, subtree: true, characterData: true }); });
  const n0 = calls.length;
  await send(p, 'What do you know about smoke damage in my house?');
  await p.waitForFunction(() => { const m = document.querySelector('.thread .m-a .typing'); return m && m.parentElement.innerText.length > 20; }, null, { timeout: 5000 });
  ok(await p.locator('.thread .m-a .src').count() === 0, 'words are on screen before the reply is finished (no source line yet)');
  await p.waitForSelector('.thread .m-a .src a');
  const seen = await p.evaluate(() => window.__seen);
  ok(seen.length > 3 && seen.every((t) => !/ACTION/i.test(t)), 'the ACTION line never appeared while streaming (' + seen.length + ' updates)');
  ok(seen.every((t) => !/\[\d*\]?\s*$/.test(t.trim())), 'no half-written [n] shown while streaming');
  ok((await p.locator('.thread .m-a .src').innerText()).includes('CDI smoke damage order'), 'the reply ends with its source by name');
  const sys = calls[n0].sys;
  ok(calls[n0].stream === true && sys.includes('[3] ') && !sys.includes('[13] ') && sys.length < 10000, 'smoke question sends the smoke notes only (' + sys.length + ' chars)');
  ok(p.errs.length === 0, 'no page errors while streaming: ' + p.errs.join('|'));
  await p.context().close();
  delete process.env.MOCK_DELAY;
}

// 16. the call sheet, all by tapping: which one, what about, own or rent, one ask, notes, the sheet
{
  p = await page();
  const n0 = calls.length;
  await tap(p, 'A call or visit is coming up'); await tap(p, 'phone call with my insurer'); await tap(p, 'Their offer'); await tap(p, 'I own it');
  await p.locator('.choices:not(.done) .choice').first().click();
  await p.waitForSelector('#composerIn[placeholder*="own words"]');
  await send(p, 'They offered $42,300 on Nov 3. My contractor estimate is $96,000.');
  await p.waitForSelector('#sheetDoc .ss');
  const sheetTxt = await p.locator('#sheetDoc').innerText();
  ok(/Call sheet about their offer/.test(sheetTxt), 'call sheet: titled for the situation');
  ok(['What to say first', 'What to ask for', 'While you talk', 'After the call', 'Call log'].every((h) => sheetTxt.includes(h)), 'call sheet: what to say, what to ask for, and a log');
  ok(/\$42,300/.test(sheetTxt) && /from your notes/.test(sheetTxt), 'call sheet: the person’s own details appear, marked as from their notes');
  ok(/settle on the call/.test(sheetTxt), 'call sheet: offer calls get the do-not-agree-on-the-call line');
  ok(!/asthma|stucco/.test(sheetTxt), 'call sheet: visit-only lines stay off');
  ok(await p.locator('#sheetDoc sup').count() > 4 && await p.locator('#sheetDoc .srcs a').count() >= 3, 'call sheet: sourced lines carry source numbers, listed with links');
  const srcHrefs = await p.$$eval('#sheetDoc .srcs a', (a) => a.map((x) => x.href));
  ok(srcHrefs.every((h) => Object.values(SOURCES).some((x) => x.url === h)), 'call sheet: every source link is in sources.json');
  ok(/general guidance/.test(sheetTxt), 'call sheet: unsourced lines are marked general guidance');
  ok(calls.slice(n0).some((c) => c.sys.startsWith('You help a California wildfire survivor get ready for a phone call')), 'call sheet: the sheet prompt runs on the server');
  ok(await p.locator('.paperwrap').isVisible() && (await p.locator('#paperKind').innerText()) === 'Your call sheet', 'call sheet: on the paper, named');
  // the log, then Record, then the follow-up email
  await p.fill('#lg-date', '2026-11-20'); await p.fill('#lg-who', 'Dana Ortiz, adjuster'); await p.fill('#lg-said', 'She will send the line-by-line estimate.'); await p.fill('#lg-next', 'Estimate by Dec 1');
  await p.click('[data-sheet="record"]'); await p.waitForTimeout(300);
  await p.reload(); await p.waitForSelector('#sheetDoc .ss');
  ok((await p.inputValue('#lg-who')) === 'Dana Ortiz, adjuster', 'call log: what they type is kept on the device');
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await p.click('#copyBtn'); await p.waitForTimeout(200);
  const clip = await p.evaluate(() => navigator.clipboard.readText());
  ok(/WHAT TO SAY FIRST/.test(clip) && /Who you spoke with: Dana Ortiz/.test(clip), 'call sheet: Copy gives the whole sheet and the log as text');
  const fuN = calls.length;
  await p.click('[data-sheet="followup"]');
  await p.waitForSelector('#letter p.subj', { state: 'attached' });
  const fu = calls.slice(fuN).find((c) => c.sysHead.startsWith('Write a short letter'));
  ok(fu && /Dana Ortiz/.test(fu.userFull) && /line-by-line estimate/.test(fu.userFull) && /confirm in writing that this summary/i.test(fu.userFull), 'follow-up email: written from the log, asking them to confirm it');
  await p.goto(base + '/app/#/record'); await p.waitForSelector('#page h1:has-text("Record")');
  const rec = await p.locator('.record').innerText();
  ok(/Nov 20, 2026/.test(rec) && /Call/.test(rec) && /Dana Ortiz/.test(rec), 'Record: the saved call is listed with date, who and summary');
  ok(p.errs.length === 0, 'no page errors on the call sheet ' + p.errs.join('|'));
  await p.context().close();
}

// 17. the visit sheet: standing or destroyed changes the checklist
{
  p = await page();
  await tap(p, 'A call or visit is coming up'); await tap(p, 'adjuster is visiting'); await tap(p, 'standing'); await tap(p, 'I rent it');
  await p.waitForSelector('#composerIn[placeholder*="own words"]');
  await send(p, 'Soot on the kitchen ceiling. Smell in the bedroom closets.');
  await p.waitForSelector('#sheetDoc .ss');
  let v = await p.locator('#sheetDoc').innerText();
  ok(['What to have ready', 'What to say when they arrive', 'What to show them and ask', 'What to photograph', 'Visit log'].every((h) => v.includes(h)), 'visit sheet: what to have ready, what to ask, what to photograph, a log');
  ok(/Soot on the kitchen ceiling/.test(v), 'visit sheet: their own damage is on it');
  ok(/test for smoke and ash/.test(v) && /asthma/.test(v) && /stucco/.test(v), 'visit sheet: a standing home gets the smoke, health and inspection lines');
  ok(/N95 mask, gloves, long sleeves and pants, and goggles/.test(v), 'visit sheet: a standing home gets the protective gear line, from LA County public health');
  ok(/landlord/.test(v), 'visit sheet: renters get the renter line');
  await p.click('#newChat');
  await tap(p, 'A call or visit is coming up'); await tap(p, 'adjuster is visiting'); await tap(p, 'destroyed'); await tap(p, 'I own it'); await tap(p, 'Skip');
  await p.waitForSelector('#sheetDoc .ss');
  v = await p.locator('#sheetDoc').innerText();
  ok(!/asthma/.test(v) && /debris removal/.test(v) && !/landlord/.test(v), 'visit sheet: a destroyed home gets the debris and old-photos lines instead');
  ok(!/from your notes/.test(v), 'visit sheet: skipping notes adds nothing invented');
  await p.context().close();
}

// 18. Record: add by hand, copy as a summary, remove; letters land there when copied
{
  p = await page();
  await toLetter(p);
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await p.click('#copyBtn'); await p.waitForTimeout(200);
  await p.click('.side-links a[data-page="record"]'); await p.waitForSelector('.record');
  ok((await p.locator('.record li').count()) === 1 && /Letter/.test(await p.locator('.record').innerText()), 'Record: a copied letter is listed');
  await p.click('#recAdd'); await p.selectOption('#rfKind', 'visit'); await p.fill('#rfWho', 'Sam Lee, field adjuster'); await p.fill('#rfSum', 'Looked at the roof and the garage.'); await p.click('#recForm button[type="submit"]');
  ok((await p.locator('.record li').count()) === 2, 'Record: a visit can be added by hand');
  await p.click('#recCopy'); await p.waitForTimeout(200);
  const sum = await p.evaluate(() => navigator.clipboard.readText());
  ok(/My claim record/.test(sum) && /Visit, Sam Lee, field adjuster\. Looked at the roof/.test(sum), 'Record: copies as a plain summary');
  await p.locator('[data-del]').first().click();
  ok((await p.locator('.record li').count()) === 1, 'Record: an entry can be removed');
  ok(/stays on this device only/.test(await p.locator('#page .lead').innerText()), 'Record: says it stays on this device');
  await p.context().close();
}

// 19. handoffs and lines: United Policyholders shown, TAC hidden until approved, 988 sourced
{
  p = await page({}, '/app/#/phones'); await p.waitForSelector('#page h1');
  const t = await p.locator('#page').innerText();
  ok(/United Policyholders/.test(t) && await p.locator('#page a[href="https://uphelp.org/ask-an-expert/"]').count() === 1, 'phone lines page: United Policyholders is a handoff, linked');
  ok(!/After Collective/.test(t), 'phone lines page: The After Collective stays hidden until it approves');
  ok(SOURCES['24'] && SOURCES['24'].pending && /After Collective/.test(SOURCES['24'].title), 'TAC is in sources.json, flagged pending');
  ok(await p.locator('#page a[href="tel:988"]').count() === 1, 'phone lines page: 988 is listed, from a source');
  await p.context().close();
}

// 20. deep links from the landing page start each exchange
{
  for (const [h, want] of [['letter', 'What did they do?'], ['msg', 'Paste what they sent'], ['call', 'What is the call about?'], ['visit', 'Is the home still standing?']]) {
    p = await page({}, '/app/#/start/' + h);
    await p.waitForSelector('.thread .m-a');
    ok((await lastA(p).innerText()).includes(want), 'landing link #/start/' + h + ' opens that exchange');
    await p.context().close();
  }
}

// 21. AI paused while making a sheet: honest pause, and the checklist without the assistant
{
  p = await page();
  await tap(p, 'A call or visit is coming up'); await tap(p, 'phone call with my insurer'); await tap(p, 'I need an update'); await tap(p, 'I own it');
  await p.locator('.choices:not(.done) .choice').first().click(); await p.waitForSelector('#composerIn[placeholder*="own words"]');
  process.env.MOCK = 'off';
  await tap(p, 'Skip'); await p.waitForSelector('.m-a.pause');
  process.env.MOCK = 'ok';
  await tap(p, 'without the assistant'); await p.waitForSelector('#sheetDoc .ss');
  ok(/not written by the assistant/.test(await p.locator('.thread').innerText()) && /\[your name\]/.test(await p.locator('#sheetDoc').innerText()), 'paused: the checklist still comes, labelled, with a plain template');
  await p.context().close();
}

// 22. phone: the sheet is a pinned card that opens full screen; the log fits
{
  p = await page(PHONE);
  await tap(p, 'A call or visit is coming up'); await tap(p, 'phone call with my insurer'); await tap(p, 'They said no'); await tap(p, 'I own it');
  await p.locator('.choices:not(.done) .choice').first().click(); await tap(p, 'Skip');
  await p.waitForSelector('.paperwrap.open #sheetDoc .ss');
  ok((await p.evaluate(() => document.documentElement.scrollWidth)) <= 375, 'phone: the sheet has no sideways scroll');
  await p.click('#paperClose');
  ok((await p.locator('#pinKind').innerText()) === 'Your call sheet', 'phone: the pinned card names the call sheet');
  const small = await p.evaluate(() => Math.min(...[...document.querySelectorAll('body *')].filter((e) => e.offsetParent && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map((e) => parseFloat(getComputedStyle(e).fontSize))));
  ok(small >= 15, 'phone: nothing under 15px with a sheet (' + small + ')');
  await p.context().close();
}

// 23. landing: the Desk plays a scripted exchange in real HTML; reduced motion shows the finished state; the band
{
  p = await page({ reducedMotion: 'reduce' }, '/');
  await p.waitForTimeout(200);
  ok(await p.evaluate(() => { const v = document.querySelector('#demo video.dk-video'); return !!v && v.controls && !v.autoplay && v.preload === 'metadata' && v.querySelector('source').getAttribute('src') === '/demo/next-step-demo.mp4' && v.getAttribute('poster') === '/demo/poster.jpg'; }), 'landing demo: the recorded demo video, the same file as the /demo/ page, with controls and no autoplay');
  ok(fs.existsSync(new URL('../public/demo/next-step-demo.mp4', import.meta.url)) && fs.existsSync(new URL('../public/demo/poster.jpg', import.meta.url)) && !/dkFilm|__demo/.test(fs.readFileSync(new URL('../public/landing.js', import.meta.url), 'utf8')), 'landing demo: the video and poster exist, and the scripted replay is gone');
  ok(await p.locator('.band a[href="tel:18009274357"]').count() === 1 && await p.locator('.band a[href="tel:988"]').count() === 1, 'landing band: real public lines');
  ok(/not staffed|not a person/.test(await p.locator('.band').innerText()) && /not legal or insurance advice/.test(await p.locator('.band').innerText()), 'landing band: the honesty line, plain, in the band');
  ok(await p.locator('.btn:not(.ghost)').count() === 1, 'landing: one solid button');
  ok(await p.locator('.label:not(.dk .label)').count() === 0 && (await p.evaluate(() => [...document.querySelectorAll('*')].filter((e) => { const b = getComputedStyle(e, '::before'); return b.content !== 'none' && b.content !== 'normal' && parseFloat(b.width) <= 6 && b.borderRadius === '50%'; }).length)) === 0, 'landing: no section labels or dot ornaments above headings');
  const ltxt = await p.evaluate(() => document.body.innerText);
  ok(!/[–—!]/.test(ltxt) && !/\b(seamless|empower|effortless|peace of mind|unlock|get more money)\b/i.test(ltxt), 'landing: no dashes, exclamation marks, banned words or money promises');
  const lcss = fs.readFileSync(new URL('../public/landing.css', import.meta.url), 'utf8');
  ok((lcss.match(/gradient\(/g) || []).length === 1 && /\.hero::after \{[^}]*linear-gradient\(/.test(lcss) && !/backdrop-filter|blur\(/.test(lcss), 'landing: one gradient only, where the film melts into the page, and no blur');
  ok(await p.locator('.art, .art svg').count() === 0 && await p.locator('img').count() === 1 && await p.locator('img.film').getAttribute('alt') === '' && await p.locator('video').count() === 2 && await p.locator('video.dk-video').count() === 1, 'landing: the film is the one picture (its still, the film, and the same film opening the demo, all decorative), no drawing');
  // the film: under reduced motion it never loads; the finished street is shown at once
  const rest = await p.evaluate(() => { const i = document.querySelector('img.film'), v = document.getElementById('film'); return { film: document.documentElement.dataset.film, src: i.currentSrc.split('/').pop().split('?')[0], shown: getComputedStyle(i).visibility === 'visible' && i.naturalWidth > 0, video: !v.hidden || !!v.getAttribute('src'), skip: !!document.querySelector('.skip, #skip') }; });
  ok(rest.film === 'reduced-motion' && rest.src === 'end.jpg' && rest.shown && !rest.video && !rest.skip, 'landing film: reduced motion shows the finished street at once, no film, and Skip is gone from the page ' + JSON.stringify(rest));
  ok(!fs.existsSync(new URL('../public/rebuild.js', import.meta.url)) && !/rebuild\.js/.test(fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8')), 'landing: the drawing script is gone from this version');
  const tels = await p.$$eval('a[href^="tel:"]', (a) => a.map((x) => x.textContent.trim()));
  ok(tels.every((n) => SRC_TEXT.includes(n)), 'landing: every number is in sources.json: ' + tels.join(', '));
  await p.context().close();
  p = await page({}, '/');
  await p.waitForFunction(() => { const v = document.getElementById('film'); return !v.paused && v.currentTime > 0.3; }, null, { timeout: 10000 });
  // off screen the film stops, back on screen it goes on
  await p.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' })); await p.waitForTimeout(500);
  const off = await p.evaluate(() => ({ film: document.getElementById('film').paused, t: document.getElementById('film').currentTime, state: document.documentElement.dataset.film }));
  await p.waitForTimeout(700);
  ok(off.film && off.state === 'playing' && (await p.evaluate(() => document.getElementById('film').currentTime)) === off.t, 'landing: off screen the film stops ' + JSON.stringify(off));
  await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await p.waitForFunction((t) => { const v = document.getElementById('film'); return !v.paused && v.currentTime > t + 0.3; }, off.t, { timeout: 8000 });
  ok(true, 'landing film: back on screen it goes on from where it stopped');
  // it loops past its end
  const flen = await p.evaluate(() => document.getElementById('film').duration);
  await p.evaluate(() => { const v = document.getElementById('film'); v.currentTime = v.duration - 0.8; });
  await p.waitForFunction(() => { const v = document.getElementById('film'); return v.currentTime > 0.2 && v.currentTime < 3 && !v.paused && !v.ended; }, null, { timeout: 8000 });
  ok(Math.abs(flen - 14) < 0.1 && (await p.evaluate(() => document.documentElement.dataset.film)) === 'playing', 'landing film: 14 seconds, and it plays on past its end (' + flen + ' s)');
  ok(p.errs.length === 0, 'landing: no page errors ' + p.errs.join('|'));
  await p.setViewportSize({ width: 375, height: 760 });
  ok((await p.evaluate(() => document.documentElement.scrollWidth)) <= 375, 'landing demo: no sideways scroll at 375px');
  await p.context().close();
}

// 24. server: numbers the model invents never reach the paper, and sheets parse
{
  const core = await import('../lib/core.js');
  ok(core.guardNumbers('You offered $42,300 but my estimate is $96,000. Reply within 15 days.', 'offered 42,300 estimate 96000', ['15']) === 'You offered $42,300 but my estimate is $96,000. Reply within 15 days.', 'number guard: keeps the person’s own numbers');
  ok(/\[check this number\]/.test(core.guardNumbers('I waited 8 weeks and paid $3,200.', 'I waited a while', [])), 'number guard: an invented number becomes a blank to check');
  ok(core.guardNumbers('seven weeks ago, about 7 weeks', 'it has been seven weeks', []).indexOf('[') === -1, 'number guard: "seven" in the notes allows a 7');
  ok(/^Subject: Request for a line-by-line explanation of the settlement offer, claim HO-55821$/m.test(core.tidyLetter('Subject: Claim stuff\n\nDear Claims Team,\n\nText.', { subject: 'Request for a line-by-line explanation of the settlement offer', notes: 'My claim number is HO-55821.' })), 'letters: the subject comes from the ask, with the person’s claim number');
  const ASK = 'Please explain in writing how you calculated the offer, line by line, and what it does not include.';
  const fixed = core.restoreAsk('Subject: X\n\nDear Claims Team,\n\nMy estimate is $96,000. Please explain your number.\n\nPlease reply in writing within 15 calendar days of receiving this letter.\n\nThank you,\n[your name]', ASK);
  ok(fixed.includes('\n\n' + ASK + '\n\n') && fixed.includes('My estimate is $96,000.') && !/explain your number/.test(fixed), 'edits: a reworded request is put back word for word, facts kept');
  ok(/"you"/.test(core.explainSystemPrompt('en')) && /never write "the person"/.test(core.explainSystemPrompt('en')), 'explain: speaks to the reader as you');
  ok(/Never join two sentences with a comma/.test(core.sheetSystemPrompt({ kind: 'call' })) && /no "around"/.test(core.sheetSystemPrompt({ kind: 'visit', home: 'lost', role: 'rent' })) && !/scope of work/.test(core.sheetSystemPrompt({ kind: 'visit', home: 'lost', role: 'rent' }).split('\n')[2]), 'sheets: prompt bans comma splices and rounding; a lost rental does not ask for a scope of work');
  const scrubbed = core.scrubLetter('Dear Claims Team,\n\nI recently received your offer of $42,300, which seems to be lower than the estimated cost. My contractor estimated $96,000. I would like to know if my policy covers a hotel.\n\n' + ASK + '\n\nPlease reply in writing within 15 calendar days of receiving this letter.', ASK, 'offer 42300 contractor 96000');
  ok(/I received your offer of \$42,300\. My contractor estimated \$96,000\./.test(scrubbed) && !/recently|seems|hotel/.test(scrubbed) && scrubbed.includes(ASK), 'letters: added timing, opinions and a second request are removed, facts kept');
  const ASK5 = 'Please confirm in writing the deadlines that apply to my claim.';
  const lost = core.scrubLetter('Subject: S\n\nDear Claims Team,\n\nI am writing about my claim.\n\nI would like you to confirm in writing the deadlines that apply to my claim.\n\nPlease reply in writing within 15 calendar days of receiving this letter.\n\nThank you,\n[your name]', ASK5, '');
  ok(!core.hasAsk(lost, ASK5) && core.hasAsk(core.restoreAsk(lost, ASK5), ASK5) && core.restoreAsk(lost, ASK5).indexOf(ASK5) < core.restoreAsk(lost, ASK5).indexOf('within 15'), 'letters: an ask the clean-up removed is put back before the reply-by line');
  ok(core.scrubSpoken('I received an offer from the insurance company. I am concerned that it is not enough. My estimate is $96,000, which is significantly different from the offer.', '') === 'I received an offer from you. My estimate is $96,000.', 'sheets: spoken to the insurer as you, no added worries or comparisons');
  const ps = core.parseSheet('SAY: Hi, my name is [your name].\nI am calling about my claim.\nPOINT: The garage was left out.\n- POINT: none');
  ok(ps.say === 'Hi, my name is [your name]. I am calling about my claim.' && ps.points.length === 1, 'sheet parser: SAY and POINT lines');
  const ex = await (await fetch(base + '/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mode: 'explain', paste: 'To continue we need the following: a list of damaged items with receipts and photographs. Please upload these to the portal.' }) })).json();
  ok(ex.sit === 'other' && ex.ask === 'a2' && /^You are asked/.test(ex.text), 'explain: a message that already lists what they need gets "confirm nothing else is needed", and is said to you');
  const fb = await (await fetch(base + '/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mode: 'explain', paste: 'FALLBACK We are offering $42,300 for dwelling repairs. Please sign the release.' }) })).json();
  ok(fb.sit === 'low' && fb.ask === 'a1', 'explain: when the model falls back to "other" on a plain offer, the offer situation is used');
  const lf = await fetch(base + '/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mode: 'revise', sit: 'low', ask: ASK, instruction: 'LOSEFACTS', letter: 'Subject: S\n\nDear Claims Team,\n\nYou offered $42,300. My contractor estimated $96,000.\n\n' + ASK + '\n\nPlease reply in writing within 15 calendar days of receiving this letter.\n\nThank you,\n[your name]' }) });
  ok(lf.status === 422 && (await lf.json()).error === 'lost_facts', 'edits: a change that would lose an amount is refused, so the letter stays as it was');
  ok(/left it as it was/.test(fs.readFileSync(new URL('../public/desk.js', import.meta.url), 'utf8')), 'edits: the Desk says so plainly');
  const lw = await fetch(base + '/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mode: 'revise', sit: 'quiet', ask: 'Please send me a written update on my claim status and the next step.', instruction: 'LOSEWORDS', letter: 'Subject: S\n\nDear Claims Team,\n\nI emailed my adjuster three times since September 30.\n\nPlease send me a written update on my claim status and the next step.\n\nPlease reply in writing within 15 calendar days of receiving this letter.\n\nThank you,\n[your name]' }) });
  ok(lw.status === 422, 'edits: a change that turns "three times" into "multiple" is refused too (number words are facts)');
  const echo = await (await fetch(base + '/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mode: 'sheet', kind: 'call', sit: 'quiet', ask: 'Please send me a written update on my claim status and the next step.', notes: 'ECHO Claim HO-77812.' }) })).json();
  ok(echo.points.length === 0, 'sheets: points that only echo the ask or what to say are dropped (' + echo.points.join(' | ') + ')');
  const n0 = calls.length;
  const r = await fetch(base + '/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mode: 'sheet', kind: 'visit', home: 'lost', notes: '' }) });
  const j = await r.json();
  ok(r.ok && j.say && j.points.length === 0, 'sheet mode: empty notes give no points');
  ok(/HOME: destroyed/.test(calls[n0].userFull), 'sheet mode: the home state reaches the prompt');
}
// ---------------------------------------------------------------------------
// Phase 3: Spanish, dark mode, a real PDF
// ---------------------------------------------------------------------------
const ES = { locale: 'es-MX' };
const pick = async (p, i) => p.locator('.choices:not(.done) .choice').nth(i).click();
const pdfOf = async (p) => { const [d] = await Promise.all([p.waitForEvent('download'), p.click('#printBtn')]); const b = fs.readFileSync(await d.path()); return { name: d.suggestedFilename(), text: b.toString('latin1') }; };

// 25. server: the guards hold for Spanish input and for the Spanish copy
{
  const core = await import('../lib/core.js');
  const S = SOURCES;
  ok(core.guardNumbers('You offered $42,300. My estimate is $96,000. It has been 7 weeks.', 'Me ofrecieron $42.300. Mi contratista dice 96 mil. Hace siete semanas.', ['15']).indexOf('[') === -1, 'number guard: Spanish notes ($42.300, "96 mil", "siete semanas") allow the same numbers in the English letter');
  ok(/\[check this number\]/.test(core.guardNumbers('You offered $45,000.', 'Me ofrecieron $42.300.', [])), 'number guard: a number not in the Spanish notes is still blanked');
  ok((('mi número de reclamo es HO-55821'.match(core.CLAIM_RE)) || [])[1] === 'HO-55821' && (('reclamo #RN-20431'.match(core.CLAIM_RE)) || [])[1] === 'RN-20431', 'claim numbers are found when written in Spanish');
  const EN = 'You offered $42,300 to settle the claim for my home. My contractor’s estimate is $96,000.';
  ok(core.checkEs('Ustedes ofrecieron $42,300 para resolver el reclamo de mi vivienda. El presupuesto de mi contratista es de $96,000.', EN, S) !== null, 'Spanish copy: a faithful line is kept');
  ok(core.checkEs('Ustedes ofrecieron 42.300 dólares por mi vivienda. Mi contratista calcula 96.000 dólares para la reparación.', EN, S) !== null, 'Spanish copy: Spanish number style (42.300) is read as the same number');
  ok(core.checkEs('Ustedes ofrecieron $45,000 por mi vivienda. Mi contratista calcula $96,000 para todo.', EN, S) === null, 'Spanish copy: an invented number rejects the line');
  ok(core.checkEs('Ustedes ofrecieron $42,300, que parece muy baja. Mi contratista calcula $96,000 para la casa.', EN, S) === null, 'Spanish copy: an added opinion rejects the line');
  ok(core.checkEs('Recientemente ustedes ofrecieron $42,300. Mi contratista calcula $96,000 para la casa.', EN, S) === null, 'Spanish copy: an added timing word rejects the line');
  ok(core.checkEs('Ustedes ofrecieron $42,300. ¿Podrían explicar por qué mi contratista calcula $96,000?', EN, S) === null, 'Spanish copy: an added request rejects the line');
  ok(core.checkEs('Mi número es [claim number] y llamé al 1-800-555-1234 ayer por la tarde.', 'My number is [claim number] and I called 1-800-555-1234 yesterday afternoon.', S) === null, 'Spanish copy: a phone number not in sources.json rejects the line');
  ok(core.checkEs('Escribo sobre mi reclamo por mi vivienda.', 'I am writing about my claim [claim number] for my home.', S) === null, 'Spanish copy: a dropped blank rejects the line');
  ok(core.checkEs('Escribo sobre mi reclamo [claim number] por mi vivienda.', 'I am writing about my claim [claim number] for my home.', S) === 'Escribo sobre mi reclamo [número de reclamo] por mi vivienda.', 'Spanish copy: blanks are named in Spanish');
  ok(core.toUsted('La persona debe firmar. Se le pide a la persona enviar fotos del asegurado.') === 'Usted debe firmar. Se le pide a usted enviar fotos de usted.', 'Spanish explanation: "la persona" becomes usted');
  ok(core.LEAVES_OUT.test('No menciona el garaje.') && core.LEAVES_OUT.test('It does not mention the garage.') && !core.LEAVES_OUT.test('No pueden pagar.'), 'commentary on what a message leaves out is caught in both languages');
  ok(core.OPINION_ES.test('La oferta parece baja.') && core.OPINION_ES.test('Estoy preocupado.') && !core.OPINION_ES.test('La oferta es de $42,300.'), 'Spanish opinion words are recognised');
  ok(/translate the person’s facts faithfully/.test(core.letterSystemPrompt({})) && /letter stays in English/.test(core.reviseSystemPrompt('x')) && /SAY and POINT lines in English/.test(core.sheetSystemPrompt({ kind: 'call' })), 'prompts: Spanish notes and edits still give an English letter and sheet');
  ok(/usted/.test(core.explainSystemPrompt('es')) && !/usted/.test(core.explainSystemPrompt('en')), 'prompts: the Spanish explanation speaks as usted');
  ok(/LANGUAGE: the person reads Spanish/.test(core.chatSystemPrompt(S, { lang: 'es' })) && !/LANGUAGE:/.test(core.chatSystemPrompt(S, { lang: 'en' })), 'chat prompt: Spanish readers are told the letter goes in English with a Spanish copy');
  const post = async (b) => (await fetch(base + '/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })).json();
  const ASK = 'Please explain in writing how you calculated the offer, line by line, and what it does not include.';
  const ASK_ES = 'Les pido que expliquen por escrito cómo calcularon la oferta, partida por partida, y qué no incluye.';
  const L1 = await post({ mode: 'letter', lang: 'es', sit: 'low', role: 'own', ask: ASK, askEs: ASK_ES, subject: 'Request for a line-by-line explanation of the settlement offer', subjectEs: 'Solicitud de una explicación partida por partida de la oferta de liquidación', notes: 'Me ofrecieron $42.300.' });
  const LP = L1.text.split(/\n{2,}/);
  ok(/^Subject: /.test(L1.text) && L1.text.includes(ASK) && Array.isArray(L1.es) && L1.es.length === LP.length, 'letter in Spanish: the letter is English, with one Spanish line per paragraph');
  ok(L1.es[LP.indexOf(ASK)] === ASK_ES && L1.es[0].startsWith('Asunto: Solicitud') && L1.es.includes('Estimado equipo de reclamos:') && L1.es[L1.es.length - 1] === 'Gracias,\n[su nombre]', 'letter in Spanish: the ask, subject, greeting and sign-off are our own fixed Spanish, never the model’s');
  const L0 = await post({ mode: 'letter', lang: 'en', sit: 'low', role: 'own', ask: ASK, notes: 'x' });
  ok(!('es' in L0), 'letter in English: no Spanish copy is made');
  const bad = await post({ mode: 'gloss', lang: 'es', ask: ASK, askEs: ASK_ES, text: 'Subject: S\n\nDear Claims Team,\n\nGLOSSBAD You offered $42,300.\n\n' + ASK + '\n\nPlease reply in writing within 15 calendar days of receiving this letter.\n\nThank you,\n[your name]' });
  ok(bad.es && bad.es[2] === null && bad.es[3] === ASK_ES, 'Spanish copy: a translated line that invents a number is withheld (shown in English instead), the rest stays');
  const ex = await post({ mode: 'explain', lang: 'es', paste: 'Dear Policyholder, we are offering $41,200 for dwelling repairs. Please sign and return the release by December 15.' });
  ok(/^Su aseguradora le ofrece \$41,200/.test(ex.text) && /Usted debe firmar/.test(ex.text) && !/la persona|No menciona/i.test(ex.text) && ex.sit === 'low', 'their message in Spanish: explained to usted, no commentary on what it leaves out');
  const exEs = await post({ mode: 'explain', lang: 'es', paste: 'FALLBACK Estimado asegurado: le ofrecemos un acuerdo de $42,300 por las reparaciones.' });
  ok(exEs.sit === 'low', 'their message written in Spanish: a plain offer is still read as an offer');
  const sh = await post({ mode: 'sheet', lang: 'es', kind: 'call', sit: 'low', ask: ASK, notes: 'Ofrecieron $42,300. Quiero saber por qué no incluyeron el garaje.' });
  ok(sh.say && /^Hi, my name is/.test(sh.say) && typeof sh.sayEs === 'string' && Array.isArray(sh.pointsEs) && sh.pointsEs.length === sh.points.length, 'sheet in Spanish: what to say stays English (it is said to the insurer), each line with a checked Spanish copy');
}

// 26. the Desk in Spanish, all by tapping: every screen in Spanish, the letter in English with the Spanish copy beside it
{
  p = await page(ES);
  ok((await p.evaluate(() => document.documentElement.lang)) === 'es' && (await p.locator('.opening h1').innerText()) === '¿Qué está pasando con su aseguradora?', 'Spanish: a browser set to Spanish opens the Desk in Spanish');
  ok((await p.locator('.side-links a').allInnerTexts()).join('|') === 'Historial|Pasos de un reclamo|Respire un momento|Líneas telefónicas', 'Spanish: the sidebar is in Spanish');
  ok(/borrador sin revisar/.test(await p.locator('#fine').innerText()) && /no es asesoría legal/.test(await p.locator('#fine').innerText()), 'Spanish: the footer line says the Spanish is an unreviewed draft, and keeps the honesty line');
  const n0 = calls.length;
  await pick(p, 0); await pick(p, 1); await pick(p, 0);
  ok(/^Elija esto si/.test(await p.locator('.choices:not(.done) .choice small').first().innerText()), 'Spanish: every ask shows its "Elija esto si" note');
  await pick(p, 0); await p.waitForSelector('#composerIn[placeholder*="sus palabras"]');
  await send(p, 'Me ofrecieron $42.300 el 3 de noviembre. Mi contratista dice que son 96 mil.');
  await p.waitForSelector('#letter p.subj', { state: 'attached' }); await p.waitForSelector('#esCopy:not([hidden])');
  const lc = calls.slice(n0).find((c) => c.sysHead.startsWith('Write a short letter'));
  ok(lc && /ASK: Please explain in writing how you calculated/.test(lc.userFull) && /\$42\.300/.test(lc.userFull), 'Spanish: the letter request carries the English ask and the person’s Spanish words');
  ok(/^Subject:/.test(await p.locator('#letter p').first().innerText()) && (await p.locator('#letter').getAttribute('lang')) === 'en', 'Spanish: the letter itself is in English');
  const esTxt = await p.locator('#esCopy').innerText();
  ok(/Lo que dice su carta, en español/.test(esTxt) && /Les pido que expliquen por escrito cómo calcularon la oferta/.test(esTxt) && /Asunto: Solicitud/.test(esTxt), 'Spanish: under the letter, what it says in Spanish');
  const chatTxt = await p.locator('.thread').innerText();
  ok(/Va en inglés/.test(chatTxt) && /Fuente: página del CDI sobre incendios/.test(chatTxt), 'Spanish: the chat says the letter goes in English with the Spanish copy, sources named in Spanish');
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await p.click('#copyBtn');
  const clip = await p.evaluate(() => navigator.clipboard.readText());
  ok(/^Subject:/.test(clip) && !/Lo que dice su carta|Asunto/.test(clip), 'Spanish: Copy gives only the English letter, the one that is sent');
  const pdf = await pdfOf(p);
  ok(pdf.text.startsWith('%PDF-1.4') && /\(Dear Claims Team,\) Tj/.test(pdf.text) && !/Asunto/.test(pdf.text) && /^next-step-carta-\d{4}-\d{2}-\d{2}\.pdf$/.test(pdf.name), 'Spanish: Download PDF gives a real PDF of the English letter (' + pdf.name + ')');
  // edit by telling the chat, in Spanish
  const n1 = calls.length;
  await send(p, 'hágala más corta');
  await p.waitForSelector('.m-a .tx:has-text("líneas cambiadas")');
  ok(calls.slice(n1).some((c) => c.sysHead.startsWith('You edit a letter')) && await p.evaluate(() => { const c = window.__desk.state().chat; return Array.isArray(c.letterEs) && c.letterEs.length === c.letter.split(/\n{2,}/).length; }), 'Spanish: "hágala más corta" rewrites the letter and its Spanish copy, still one line per paragraph');
  await send(p, 'mi número de reclamo es HO-55821');
  await p.waitForSelector('#letter p.changed');
  ok((await p.locator('#letter p.subj').innerText()).includes('HO-55821') && (await p.locator('#esCopy p.subj').innerText()).includes('reclamo HO-55821'), 'Spanish: a claim number given in Spanish lands on the subject line, and on the Spanish copy');
  // typing on the letter makes the copy out of date, and it can be brought up to date
  await p.locator('#letter p').nth(2).click(); await p.keyboard.press('End'); await p.keyboard.type(' I sent photos.');
  await p.waitForSelector('#esUpdate');
  ok(/Esta copia es de antes del cambio/.test(await p.locator('#esCopy').innerText()), 'Spanish: after typing on the letter, the copy says it is from before the change');
  await p.click('#esUpdate'); await p.waitForFunction(() => !document.getElementById('esUpdate'));
  ok(/I sent photos/.test(await p.locator('#esCopy').innerText()), 'Spanish: "Actualizar la copia en español" translates the letter as it is now');
  const shown = await p.evaluate(() => document.body.innerText);
  ok(!/[–—!¡]/.test(shown) && !/\p{Extended_Pictographic}/u.test(shown), 'Spanish: no dashes, exclamation marks or emoji on screen');
  ok((await contrastScan(p)).every((x) => x.r >= 4.5), 'Spanish letter screen: every text passes AA contrast (worst ' + JSON.stringify(worst(await contrastScan(p))) + ')');
  ok(p.errs.length === 0, 'Spanish: no page errors in the letter flow ' + p.errs.join('|'));
  await p.context().close();
}

// 27. Spanish: care card words, sheets, pages, the landing page, switching language
{
  p = await page(ES);
  await send(p, 'Ya no puedo más, estoy agotada');
  await p.waitForSelector('.m-a.care .care-go');
  ok(/Esto es mucho para cargar/.test(await p.locator('.m-a.care').innerText()) && await p.locator('.m-a.care a[href="tel:988"]').count() === 1, 'Spanish: "ya no puedo más, estoy agotada" brings the care card once, with 988');
  await p.click('#newChat');
  await pick(p, 3); await pick(p, 0); await pick(p, 1); await pick(p, 0); await pick(p, 0);
  await p.waitForSelector('#composerIn[placeholder*="sus palabras"]');
  await send(p, 'Ofrecieron $42,300. Quiero saber por qué no incluyeron el garaje.');
  await p.waitForSelector('#sheetDoc .ss');
  const v = await p.locator('#sheetDoc').innerText();
  ok(/Hoja para la llamada sobre su oferta/.test(v) && ['Antes de llamar', 'Qué decir primero', 'Qué pedir', 'Mientras habla', 'Registro de la llamada'].every((h) => v.includes(h)), 'Spanish: the call sheet is in Spanish');
  ok(/intérprete/.test(v) && /orientación general/.test(v), 'Spanish: the call sheet adds the interpreter line, marked as general guidance');
  ok(/Hi, my name is/.test(v) && /En español: /.test(v), 'Spanish: what to say first stays in English, with what it means in Spanish');
  await p.fill('#lg-who', 'Dana Ortiz, ajustadora'); await p.fill('#lg-said', 'Enviará el presupuesto detallado.');
  await p.click('[data-sheet="record"]'); await p.waitForTimeout(200);
  const spdf = await pdfOf(p);
  ok(/\(HOJA PARA LA LLAMADA|\(Hoja para la llamada sobre su oferta\) Tj/.test(spdf.text) && /Qu\xe9 decir primero|QU\xc9 DECIR PRIMERO/.test(spdf.text) && /\(Dana Ortiz, ajustadora\) Tj/.test(spdf.text) && /insurance\.ca\.gov|uphelp\.org/.test(spdf.text), 'Spanish: the sheet PDF keeps the Spanish (accents encoded), the log and the source links');
  await p.goto(base + '/app/#/phones'); await p.waitForSelector('#page h1');
  const ph = await p.locator('#page').innerText();
  ok(/Líneas telefónicas/.test(ph) && /Departamento de Seguros de California/.test(ph) && /llame al 911/.test(ph) && /sin fines de lucro/.test(ph) && !/After Collective/.test(ph), 'Spanish: phone lines in Spanish, United Policyholders explained in Spanish, TAC still hidden');
  await p.goto(base + '/app/#/steps'); await p.waitForSelector('.stages');
  ok(/Pasos de un reclamo/.test(await p.locator('#page h1').innerText()) && /Reporte la pérdida/.test(await p.locator('.stages').innerText()), 'Spanish: steps of a claim in Spanish');
  await p.goto(base + '/app/#/record'); await p.waitForSelector('#page h1');
  ok(/Historial/.test(await p.locator('#page h1').innerText()) && /Llamada/.test(await p.locator('.record').innerText()), 'Spanish: Record (Historial) lists the saved call in Spanish');
  ok(p.errs.length === 0, 'Spanish: no page errors on sheets and pages ' + p.errs.join('|'));
  // switch back to English from the sidebar; the choice is remembered
  await p.goto(base + '/app/'); await p.waitForSelector('#langBtn');
  await Promise.all([p.waitForNavigation(), p.click('#langBtn')]); await p.waitForSelector('.thread');
  ok((await p.evaluate(() => document.documentElement.lang)) === 'en' && (await p.locator('.side-links a').first().innerText()) === 'Record', 'switching language in the sidebar switches the Desk, even on a Spanish browser');
  await p.context().close();
  // landing
  p = await page({}, '/?lang=es');
  ok(/Cada palabra a su aseguradora cuenta/.test(await p.locator('h1').innerText()) && (await p.locator('#startBtn').innerText()) === 'Empezar', 'landing: ?lang=es shows the landing page in Spanish');
  ok(await p.locator('[data-t="foot3"]').isVisible() && /borrador/.test(await p.locator('[data-t="foot3"]').innerText()), 'landing: the footer says the Spanish is an unreviewed draft');
  ok(/no es asesoría legal ni de seguros/i.test(await p.locator('#disclaimer').innerText()), 'landing: the honesty line in Spanish');
  const lt = await p.evaluate(() => document.body.innerText);
  ok(!/[–—!¡]/.test(lt), 'landing in Spanish: no dashes or exclamation marks');
  await p.setViewportSize({ width: 375, height: 760 });
  ok((await p.evaluate(() => document.documentElement.scrollWidth)) <= 375, 'landing in Spanish: no sideways scroll at 375px');
  await p.goto(base + '/app/'); await p.waitForSelector('.opening h1');
  ok((await p.locator('.opening h1').innerText()).startsWith('¿Qué'), 'the language chosen on the landing page carries into the Desk');
  await p.context().close();
}

// 28. dark mode: a toggle, light first always, remembered; every text passes AA in both themes, measured
{
  p = await page({ colorScheme: 'dark' });
  ok((await p.evaluate(() => getComputedStyle(document.body).backgroundColor)) === 'rgb(244, 241, 234)', 'dark: light still loads first on a dark device');
  await p.click('#themeBtn');
  ok((await p.evaluate(() => getComputedStyle(document.body).backgroundColor)) === 'rgb(26, 23, 20)' && (await p.locator('#themeBtn').getAttribute('aria-label')) === 'Light mode', 'dark: the theme icon turns it on, and offers light again');
  await p.reload(); await p.waitForSelector('.opening h1');
  ok((await p.evaluate(() => document.documentElement.dataset.theme)) === 'dark', 'dark: the choice is remembered on this device');
  const scan = async (name) => { const s = await contrastScan(p); ok(s.length > 5 && s.every((x) => x.r >= 4.5), 'dark ' + name + ': every text passes AA (worst ' + JSON.stringify(worst(s)) + ')'); };
  await scan('opening');
  ok((await p.locator('.side').evaluate((e) => getComputedStyle(e).backgroundColor)) === 'rgb(15, 13, 11)' && (await p.locator('.side-links a').first().evaluate((e) => getComputedStyle(e).color)) === 'rgb(238, 233, 223)', 'dark: the sidebar stays a deep surface with light text');
  await toLetter(p); await scan('letter');
  await p.click('#newChat'); await pick(p, 3); await pick(p, 0); await pick(p, 1); await pick(p, 0); await pick(p, 0); await tap(p, 'Skip');
  await p.waitForSelector('#sheetDoc .ss'); await scan('call sheet');
  for (const r of ['phones', 'steps', 'record']) { await p.goto(base + '/app/#/' + r); await p.waitForSelector('#page h1'); await scan(r); }
  await p.goto(base + '/'); await p.waitForTimeout(300); await scan('landing');
  ok((await p.locator('.band').evaluate((e) => getComputedStyle(e).backgroundColor)) === 'rgb(15, 13, 11)', 'dark: the landing band stays deep');
  await p.click('#themeBtn');
  ok((await p.evaluate(() => getComputedStyle(document.body).backgroundColor)) === 'rgb(244, 241, 234)', 'dark: the landing toggle turns it back to light');
  ok(p.errs.length === 0, 'dark: no page errors ' + p.errs.join('|'));
  await p.context().close();
  // light, measured on the screens the earlier checks do not scan
  p = await page();
  await tap(p, 'A call or visit is coming up'); await tap(p, 'adjuster is visiting'); await tap(p, 'standing'); await tap(p, 'I own it'); await tap(p, 'Skip');
  await p.waitForSelector('#sheetDoc .ss');
  const ls = async (name) => { const s = await contrastScan(p); ok(s.every((x) => x.r >= 4.5), 'light ' + name + ': every text passes AA (worst ' + JSON.stringify(worst(s)) + ')'); };
  await ls('visit sheet');
  for (const r of ['phones', 'steps', 'record']) { await p.goto(base + '/app/#/' + r); await p.waitForSelector('#page h1'); await ls(r); }
  await p.goto(base + '/'); await p.waitForTimeout(300); await ls('landing');
  await p.context().close();
}

// 29. a real PDF for every paper, in English: letter, reply, call sheet, visit sheet
{
  p = await page();
  await toLetter(p);
  const L = await pdfOf(p);
  ok(L.text.startsWith('%PDF-1.4') && /%%EOF$/.test(L.text) && /\/BaseFont \/Times-Roman/.test(L.text) && /\(Dear Claims Team,\) Tj/.test(L.text) && /Subject: Request/.test(L.text), 'PDF: the letter downloads as a real PDF, set in Times');
  ok(/startxref\n(\d+)\n%%EOF$/.test(L.text) && L.text.slice(Number(L.text.match(/startxref\n(\d+)/)[1])).startsWith('xref'), 'PDF: the cross-reference table points where it should');
  await p.click('.side-links a[data-page="record"]'); await p.waitForSelector('.record');
  ok(/Letter/.test(await p.locator('.record').innerText()), 'PDF: a letter saved as a PDF is listed in the Record');
  await p.goto(base + '/app/'); await p.click('#newChat'); await tap(p, 'I got a message from them');
  await send(p, 'Dear Policyholder, after review we are offering $41,200 for dwelling repairs per the adjuster estimate. Please sign and return the enclosed release by December 15.');
  await p.waitForSelector('.choices:not(.done) .choice:has-text("suggested")'); await tap(p, 'suggested'); await tap(p, 'I own it');
  await p.waitForSelector('#letter p.subj', { state: 'attached' });
  const R = await pdfOf(p);
  ok(/\(Dear Claims Team,\) Tj/.test(R.text) && /next-step-reply-/.test(R.name), 'PDF: the reply letter downloads as a PDF');
  await p.click('#newChat'); await tap(p, 'A call or visit is coming up'); await tap(p, 'phone call with my insurer'); await tap(p, 'Their offer'); await tap(p, 'I own it');
  await pick(p, 0); await send(p, 'They offered $42,300 on Nov 3.');
  await p.waitForSelector('#sheetDoc .ss'); await p.fill('#lg-who', 'Dana Ortiz, adjuster');
  const C1 = await pdfOf(p);
  ok(/\(CALL LOG\) Tj/.test(C1.text) && /\(WHAT TO SAY FIRST\) Tj/.test(C1.text) && /Dana Ortiz, adjuster/.test(C1.text) && /\(general/.test(C1.text) && /\/Count \d+/.test(C1.text), 'PDF: the call sheet downloads with its sections, log, source numbers and general-guidance marks');
  await p.click('#newChat'); await tap(p, 'A call or visit is coming up'); await tap(p, 'adjuster is visiting'); await tap(p, 'destroyed'); await tap(p, 'I own it'); await tap(p, 'Skip');
  await p.waitForSelector('#sheetDoc .ss');
  const V = await pdfOf(p);
  ok(/\(VISIT LOG\) Tj/.test(V.text) && /debris/.test(V.text) && /next-step-visit-sheet-/.test(V.name), 'PDF: the visit sheet downloads as a PDF');
  ok(p.errs.length === 0, 'PDF: no page errors ' + p.errs.join('|'));
  await p.context().close();
}

// 30. landing intro: says what the tool is at a glance, letter first; Demo; one honesty line under the buttons
{
  p = await page({}, '/');
  // the theme button shows what a tap gives, and switches back and forth, remembered
  const look = () => p.evaluate(() => [document.documentElement.dataset.theme || 'light', [...document.querySelectorAll('#themeBtn svg')].filter((s) => getComputedStyle(s).display !== 'none').map((s) => s.getAttribute('class')).join(), document.getElementById('themeBtn').getAttribute('aria-label'), getComputedStyle(document.body).backgroundColor].join(' '));
  const th = [await look()]; await p.click('#themeBtn'); th.push(await look()); await p.click('#themeBtn'); th.push(await look());
  ok(th[0] === 'light moon Dark mode rgb(244, 241, 234)' && th[1] === 'dark sun Light mode rgb(26, 23, 20)' && th[2] === th[0], 'landing: the theme button switches the page, its icon and its name, there and back ' + JSON.stringify(th));
  const big = p.locator('.hero .lede-big');
  ok((await big.innerText()) === 'A free tool that helps you communicate with your insurer after a California natural disaster.', 'landing intro: the first line under the headline names the tool');
  // on the film the full-strength colour is the headline's white, not the page's ink
  const st = await big.evaluate((e) => { const c = getComputedStyle(e); return { color: c.color, size: parseFloat(c.fontSize), body: getComputedStyle(document.querySelector('.hero h1')).color }; });
  ok(st.color === st.body && st.size >= 21, 'landing intro: the first line is in the headline’s full-strength colour, not grey, at least 21px (' + st.size + 'px)');
  const grey = await p.locator('.intro .lede').innerText();
  ok(/^Start with a letter/.test(grey) && /replies/.test(grey) && /calls/.test(grey) && /adjuster’s visit/.test(grey), 'landing intro: the grey line starts with the letter and mentions replies, calls and the visit');
  const hero = await p.locator('.hero').innerText();
  ok((hero.match(/\bfree\b/gi) || []).length === 1 && !/negotiat/i.test(await p.evaluate(() => document.body.innerText)), 'landing intro: "free" once in the hero, and "negotiate" nowhere');
  ok((await p.locator('#watchBtn').innerText()) === 'Demo' && (await p.locator('#watchBtn').getAttribute('href')) === '#demo', 'landing: the ghost button says Demo and goes to the demo');
  ok((await p.locator('.hero .words .cta + .honest').innerText()) === 'General information from public sources, not legal or insurance advice.' && (await p.locator('.hero .honest').evaluate((e) => e.nextElementSibling === null)), 'landing: only the general information line sits under Start, on the film');
  const tags = await p.evaluate(() => [document.title, ...[...document.querySelectorAll('meta[name=description], meta[property="og:title"], meta[property="og:description"], meta[name="twitter:title"], meta[name="twitter:description"]')].map((m) => m.content)]);
  ok(tags.length === 6 && tags.every((t) => /after a California natural disaster/i.test(t)) && !/wildfire|disaster in California/i.test(tags.join(' ')), 'landing: the title and every link preview line say California natural disaster');
  const hb = await p.locator('.hero').evaluate((e) => ({ hero: e.getBoundingClientRect().bottom, vh: innerHeight }));
  ok(hb.hero >= hb.vh, 'landing: the film fills the first screen ' + JSON.stringify(hb));
  await p.context().close();
  p = await page(PHONE, '/');
  const sb = await p.locator('#startBtn').boundingBox();
  const hl = await p.locator('.hero .honest').boundingBox();
  ok(hl.y + hl.height <= 760 && hl.y > sb.y + sb.height, 'landing intro: the general information line is on the first screen too, under Start (ends at ' + Math.round(hl.y + hl.height) + ')');
  ok(sb.y + sb.height <= 760, 'landing intro: Start is above the fold on a 375 by 760 phone (ends at ' + Math.round(sb.y + sb.height) + ')');
  await p.context().close();
  p = await page(Object.assign({ locale: 'es-MX' }, PHONE), '/?lang=es');
  ok((await p.locator('.hero .lede-big').innerText()).startsWith('Una herramienta gratuita que le ayuda a comunicarse') && /^Empiece con una carta/.test(await p.locator('.intro .lede').innerText()) && (await p.locator('#watchBtn').innerText()) === 'Demo', 'landing intro in Spanish: both lines and Demo');
  ok(/después de un desastre natural en California\.$/.test(await p.locator('.hero .lede-big').innerText()) && /desastre natural en California/.test(await p.title()), 'landing in Spanish: desastre natural en California');
  ok((await p.locator('.hero .cta + .honest').innerText()) === 'Información general de fuentes públicas, no es asesoría legal ni de seguros.', 'landing in Spanish: only the general information line under the buttons');
  const sbe = await p.locator('#startBtn').boundingBox();
  ok(sbe.y + sbe.height <= 760 && (await p.evaluate(() => document.documentElement.scrollWidth)) <= 375, 'landing intro in Spanish: Empezar above the fold on a 375 by 760 phone, no sideways scroll');
  await p.context().close();
}

// 31. the Desk's sidebar on a computer opens and closes, like a drawer; remembered; labelled; the phone menu is unchanged
{
  p = await page();
  const fold = p.locator('#sideFold'), unfold = p.locator('#sideUnfold');
  ok(await fold.isVisible() && !(await unfold.isVisible()) && (await fold.getAttribute('aria-expanded')) === 'true' && (await fold.getAttribute('aria-label')) === 'Close sidebar' && (await fold.getAttribute('aria-controls')) === 'side', 'sidebar: open first, with a labelled close control (aria-expanded true)');
  await toLetter(p);
  const w0 = (await p.locator('#sheet').boundingBox()).width, t0 = (await p.locator('#talk').boundingBox()).width;
  await fold.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(450);
  const w1 = (await p.locator('#sheet').boundingBox()).width, t1 = (await p.locator('#talk').boundingBox()).width;
  ok((await p.locator('#side').boundingBox()).width < 1 && w1 > w0 && t1 > t0, 'sidebar: closing it by keyboard gives the room to the chat and the paper (sheet ' + Math.round(w0) + ' to ' + Math.round(w1) + ')');
  ok(await unfold.isVisible() && (await p.evaluate(() => document.activeElement.id)) === 'sideUnfold' && (await unfold.getAttribute('aria-expanded')) === 'false' && (await unfold.getAttribute('aria-label')) === 'Open sidebar', 'sidebar: the open control appears top left, takes focus, aria-expanded false');
  const ub = await unfold.boundingBox();
  ok(ub.x < 40 && ub.y < 20 && ub.width >= 44 && ub.height >= 44, 'sidebar: the open control sits at the top left of the Desk, 44px or more');
  ok(await p.locator('#side').evaluate((e) => getComputedStyle(e).visibility) === 'hidden', 'sidebar: closed, its links leave the tab order');
  const tb = (await p.locator('#thread').boundingBox()).y;
  ok(tb >= ub.y + ub.height, 'sidebar: closed, the chat scrolls below the open control, never under it');
  ok((await p.evaluate(() => document.documentElement.scrollWidth)) <= 1440, 'sidebar: closed, no sideways scroll');
  await p.reload(); await p.waitForSelector('.thread .m-a');
  ok(await unfold.isVisible() && (await p.evaluate(() => document.documentElement.dataset.side)) === 'shut' && (await fold.getAttribute('aria-expanded')) === 'false', 'sidebar: the closed choice is remembered on this device');
  await unfold.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(450);
  ok((await p.locator('#side').boundingBox()).width > 200 && (await p.evaluate(() => document.activeElement.id)) === 'sideFold' && !(await unfold.isVisible()), 'sidebar: opening it again by keyboard brings it back and focus returns to the close control');
  await p.reload(); await p.waitForSelector('.thread .m-a');
  ok((await p.locator('#side').boundingBox()).width > 200, 'sidebar: the open choice is remembered too');
  const tr = await p.locator('.app').evaluate((e) => getComputedStyle(e).transitionDuration);
  ok(/0\.24s/.test(tr), 'sidebar: the motion is gentle, a quarter second (' + tr + ')');
  ok(p.errs.length === 0, 'sidebar: no page errors ' + p.errs.join('|'));
  await p.context().close();
  p = await page({ reducedMotion: 'reduce' });
  ok(/^0s/.test(await p.locator('.app').evaluate((e) => getComputedStyle(e).transitionDuration)), 'sidebar: no motion under reduced motion');
  await p.context().close();
  p = await page(Object.assign({ locale: 'es-MX' }, { viewport: DESK }));
  ok((await p.locator('#sideFold').getAttribute('aria-label')) === 'Cerrar la barra lateral' && (await p.locator('#sideUnfold').getAttribute('aria-label')) === 'Abrir la barra lateral', 'sidebar in Spanish: both controls labelled in Spanish');
  await p.context().close();
  // phone: the menu still opens from the top bar; the desktop control is not shown, even if the sidebar was closed on a computer
  p = await page(PHONE);
  await p.evaluate(() => { localStorage.setItem('ns-side', 'shut'); }); await p.reload(); await p.waitForSelector('.opening h1, .thread .m-a');
  ok(!(await p.locator('#sideFold').isVisible()) && !(await p.locator('#sideUnfold').isVisible()) && await p.locator('#sideOpen').isVisible(), 'sidebar on a phone: the menu button stays, the desktop controls do not show');
  await p.click('#sideOpen'); await p.waitForTimeout(350);
  ok((await p.locator('#side').boundingBox()).x >= -1 && (await p.locator('#sideOpen').getAttribute('aria-expanded')) === 'true', 'sidebar on a phone: the menu still slides in');
  await p.context().close();
}


// ---------------------------------------------------------------------------
// Handover polish (Dec 8): open in email, the 15-day check-in, the sidebar on a medium screen, the drawing at first paint,
// the New chat icon, search engines, the link preview, cookie-free counts and the hidden "Tell us" form.
// ---------------------------------------------------------------------------
const iso = (daysAgo) => { const d = new Date(); d.setDate(d.getDate() - daysAgo); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
const SITE = 'https://next-step-2fg.pages.dev';
const headersText = fs.readFileSync(new URL('../public/_headers', import.meta.url), 'utf8');
const flat = (t) => t.replace(/\s+/g, ' ');

// the film's first frame is there at first paint, and the ending is never shown first
{
  const ctx = await browser.newContext({ viewport: DESK }); p = await ctx.newPage();
  await p.goto(base + '/', { waitUntil: 'domcontentloaded' });
  const t0 = Date.now();
  const first = await p.evaluate(() => { const v = document.getElementById('film'), i = document.querySelector('img.film'); return { film: document.documentElement.dataset.film, poster: v.poster.split('/').pop().split('?')[0], video: !v.hidden, endHidden: getComputedStyle(i).visibility === 'hidden' }; });
  ok(['pending', 'playing'].includes(first.film) && first.poster === 'start.jpg' && first.video && first.endHidden && Date.now() - t0 < 2000, 'landing film: at first paint the film shows its first frame (the poster), never its ending ' + JSON.stringify(first));
  await p.waitForFunction(() => { const v = document.getElementById('film'); return v.readyState >= 2 || document.documentElement.dataset.film !== 'pending'; }, null, { timeout: 10000 });
  const shot = await p.locator('.hero').screenshot();
  await p.evaluate(() => { document.querySelectorAll('.film').forEach((e) => { e.style.visibility = 'hidden'; }); });
  const blank = await p.locator('.hero').screenshot();
  ok(shot.length > blank.length * 1.5, 'landing film: the first screenshot has the picture in it, not a blank ground (' + shot.length + ' bytes against ' + blank.length + ' blank)');
  await ctx.close();
  const ctx2 = await browser.newContext({ viewport: DESK, reducedMotion: 'reduce' }); p = await ctx2.newPage(); await p.goto(base + '/');
  await p.waitForFunction(() => document.querySelector('img.film').complete);
  const rs = await p.locator('.hero').screenshot(); await p.evaluate(() => { document.querySelector('img.film').style.visibility = 'hidden'; });
  ok(rs.length > (await p.locator('.hero').screenshot()).length * 1.5, 'landing film: under reduced motion it is the finished street at once');
  await ctx2.close();
}

// the film is served with byte ranges (Pages ignores Range on static files, and Safari needs 206 to play a video)
{
  const fn = await import('../functions/hero/[name].js');
  const film = fs.readFileSync(new URL('../public/hero/hero.mp4', import.meta.url));
  const ASSETS = { fetch: async (r) => { const name = new URL(r.url).pathname.split('/').pop(), f = new URL('../public/hero/' + name, import.meta.url); if (r.headers.get('range')) throw new Error('range passed on'); return fs.existsSync(f) ? new Response(fs.readFileSync(f), { headers: { 'content-type': name.endsWith('.mp4') ? 'video/mp4' : 'image/jpeg', 'content-length': String(fs.statSync(f).size) } }) : new Response('not found', { status: 404 }); } };
  const get = (h, method = 'GET', name = 'hero.mp4') => fn.onRequest({ request: new Request('https://x.test/hero/' + name, { method, headers: h || {} }), env: { ASSETS } });
  let r = await get({ range: 'bytes=0-1' }); let b = Buffer.from(await r.arrayBuffer());
  ok(r.status === 206 && r.headers.get('content-range') === 'bytes 0-1/' + film.length && b.length === 2 && b.equals(film.subarray(0, 2)) && r.headers.get('content-type') === 'video/mp4', 'film ranges: Safari’s first probe (bytes=0-1) gets 206 and the right two bytes');
  r = await get({ range: 'bytes=1000000-' }); b = Buffer.from(await r.arrayBuffer());
  ok(r.status === 206 && b.equals(film.subarray(1000000)) && r.headers.get('content-length') === String(film.length - 1000000), 'film ranges: an open range runs to the end');
  r = await get({ range: 'bytes=-500' }); b = Buffer.from(await r.arrayBuffer());
  ok(r.status === 206 && b.equals(film.subarray(film.length - 500)), 'film ranges: a suffix range gives the last bytes');
  r = await get({ range: 'bytes=' + (film.length + 10) + '-' }); ok(r.status === 416 && r.headers.get('content-range') === 'bytes */' + film.length, 'film ranges: a range past the end is refused with 416');
  r = await get(); b = Buffer.from(await r.arrayBuffer());
  ok(r.status === 200 && b.equals(film) && r.headers.get('accept-ranges') === 'bytes' && /max-age=86400/.test(r.headers.get('cache-control')), 'film ranges: no range gives the whole film, says it takes ranges, keeps the cache rule');
  r = await get({ range: 'bytes=0-1' }, 'HEAD'); ok(r.status === 206 && !(await r.arrayBuffer()).byteLength, 'film ranges: HEAD answers without a body');
  r = await get({}, 'GET', 'nothing.mp4'); ok(r.status === 404, 'film ranges: a missing file stays a 404');
  r = await get({}, 'POST'); ok(r.status === 405, 'film ranges: only GET and HEAD');
}

// search engines and the link preview
{
  const idx = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  const app = fs.readFileSync(new URL('../public/app/index.html', import.meta.url), 'utf8');
  const robots = fs.readFileSync(new URL('../public/robots.txt', import.meta.url), 'utf8');
  const starBlock = headersText.split(/\n(?=\S)/).find((b) => b.startsWith('/*')) || '';
  ok(!/name="robots"/i.test(idx) && !/noindex/i.test(idx), 'search: the landing page has no noindex tag');
  ok(!/x-robots-tag/i.test(starBlock), 'search: _headers no longer blocks the whole site');
  ok(!/^Disallow:\s*\/\s*$/m.test(robots) && /^Allow:\s*\/\s*$/m.test(robots) && /^Sitemap:\s*https:\/\/next-step-2fg\.pages\.dev\/sitemap\.xml/m.test(robots), 'search: robots.txt lets crawlers in and names the sitemap');
  ok(/Disallow:\s*\/api\//.test(robots), 'search: robots.txt keeps crawlers off the API');
  ok(/name="robots" content="noindex, follow"/.test(app) && /\/app\/\*?\n\s+X-Robots-Tag: noindex, follow/.test(headersText), 'search: the Desk shell stays out of results (noindex, follow) and says so');
  const sm = await (await fetch(base + '/sitemap.xml')).text();
  ok(sm.includes('<loc>' + SITE + '/</loc>'), 'search: sitemap lists the landing page');
  const meta = (name, attr = 'property') => (idx.match(new RegExp('<meta ' + attr + '="' + name + '" content="([^"]*)"')) || [])[1];
  ok(idx.includes('<link rel="canonical" href="' + SITE + '/">') && meta('og:url') === SITE + '/', 'preview: canonical and og:url point at the live address');
  ok(meta('og:title') && meta('og:description') && meta('og:type') === 'website' && meta('og:site_name') === 'Next Step', 'preview: Open Graph title, description, type and site name');
  ok(meta('og:image') === SITE + '/og.png' && meta('twitter:image', 'name') === SITE + '/og.png' && meta('twitter:card', 'name') === 'summary_large_image' && meta('og:image:alt') && meta('og:image:width') === '1200' && meta('og:image:height') === '630', 'preview: absolute image address, large card, alt text and size');
  const png = Buffer.from(await (await fetch(base + '/og.png')).arrayBuffer());
  ok(png.slice(1, 4).toString() === 'PNG' && png.readUInt32BE(16) === 1200 && png.readUInt32BE(20) === 630 && png.length < 300000, 'preview: og.png is a 1200 by 630 PNG under 300 KB (' + png.length + ' bytes)');
  ok(!/[–—!]/.test([meta('og:title'), meta('og:description'), meta('twitter:description')].join(' ')), 'preview: no dashes or exclamation marks in the preview words');
  ok(!/(guarantee|more money|maximi[sz]e)/i.test(meta('og:description')) && /not legal or insurance advice/.test(meta('og:description')), 'preview: no promise of money, keeps the plain disclaimer');
}

// the CSP still covers everything: same-origin only, and nothing new is allowed in for the counts, the email button or the form
{
  const csp = (headersText.match(/Content-Security-Policy: (.*)/) || [])[1] || '';
  ok(/default-src 'self'/.test(csp) && /connect-src 'self'(;|$)/.test(csp) && /script-src 'self'(;|$)/.test(csp) && !/https?:\/\/|\*/.test(csp.replace(/frame-ancestors 'none'/, '')), 'csp: every source is this site only; no outside host was added');
  ok(/form-action 'none'/.test(csp), 'csp: forms cannot submit natively (the Tell us form sends with script instead)');
  // A whole visit under the real policy: landing, Desk, a letter, Copy, Open in email, PDF, counts, the Tell us form.
  process.env.CSP = 'on';
  const r = await fetch(base + '/app/'); ok(/default-src 'self'/.test(r.headers.get('content-security-policy') || '') && /noindex, follow/.test(r.headers.get('x-robots-tag') || ''), 'csp: the local server sends the real headers for this check');
  const ctx = await browser.newContext({ viewport: DESK }); await ctx.route('**/config.js', (rt) => rt.fulfill({ contentType: 'text/javascript', headers: { 'content-security-policy': r.headers.get('content-security-policy') }, body: 'window.NS_CONFIG = { feedback: true };' }));
  const q = await ctx.newPage(); const bad = []; q.on('console', (m) => { if (m.type() === 'error') bad.push(m.text()); }); q.on('pageerror', (e) => bad.push(String(e))); q.on('requestfailed', (rq) => { if (!rq.url().startsWith('mailto:')) bad.push('failed ' + rq.url()); });
  await q.goto(base + '/'); await q.waitForSelector('#startBtn'); await q.waitForTimeout(500);
  await q.goto(base + '/app/'); await q.waitForSelector('.opening h1'); await answerHazard(q, 'wildfire');
  await toLetter(q); await q.click('#copyBtn'); await q.locator('#emailBtn').click();
  await Promise.all([q.waitForEvent('download'), q.click('#printBtn')]);
  await q.click('#tellBtn'); await q.fill('#tellIn', 'test'); process.env.FEEDBACK = 'on'; await q.click('#tellSend'); await q.waitForTimeout(500); delete process.env.FEEDBACK;
  await q.goto(base + '/app/#/record'); await q.waitForTimeout(300);
  ok(bad.length === 0, 'csp: a whole visit under the real policy (counts, copy, email, PDF, the form, the Record) breaks nothing ' + bad.join('|'));
  await ctx.close();
  process.env.CSP = 'off';
}

// open in email
{
  p = await page(); await toLetter(p);
  const row = await p.evaluate(() => { const b = (id) => document.getElementById(id).getBoundingClientRect(); return { copy: b('copyBtn'), email: b('emailBtn'), pdf: b('printBtn') }; });
  ok(await p.locator('#emailBtn').isVisible() && (await p.locator('#emailBtn').innerText()) === 'Open in email', 'email: an "Open in email" button shows on the letter');
  ok(row.email.left >= row.copy.right - 1 && row.email.right <= row.pdf.left + 1 && Math.abs(row.email.top - row.copy.top) < 2, 'email: it sits beside Copy, between Copy and Download PDF');
  ok(await p.locator('#copyBtn').evaluate((e) => !e.classList.contains('ghost')) && await p.locator('#emailBtn').evaluate((e) => e.classList.contains('ghost')), 'email: Copy stays the one solid button, email is a ghost');
  const letter = await p.evaluate(() => window.__desk.state().chat.letter);
  const subj = letter.match(/^Subject:\s*(.+)$/m)[1];
  await p.locator('#letter p').last().click(); await p.keyboard.type(' P.S. Typed by hand.'); await p.waitForTimeout(450);
  await p.locator('#emailBtn').click();
  const href = await p.locator('#emailBtn').getAttribute('href');
  const q = new URL(href.replace('mailto:', 'http://x/')).searchParams;
  ok(/^mailto:\?subject=/.test(href) && q.get('subject') === subj, 'email: the mailto link carries the letter’s subject line: ' + q.get('subject'));
  ok(q.get('body').startsWith('Dear Claims Team,') && !/^Subject:/m.test(q.get('body')) && /P\.S\. Typed by hand\./.test(q.get('body')) && /\r\n\r\n/.test(q.get('body')), 'email: the body is the letter as it is now, with the person’s own typing, paragraphs kept');
  ok(!/%0A(?!%)/.test(href.replace(/%0D%0A/g, '')), 'email: line breaks are real mail line breaks');
  await p.waitForFunction(() => /also copied/.test(document.getElementById('toast').innerText), null, { timeout: 2000 }).catch(() => {}); // the toast follows the clipboard write
  ok(/also copied/.test(await p.locator('#toast').innerText()), 'email: it says the letter is also copied, in case no email app opens');
  ok(counts.some((c) => c.blobs[0] === 'email' && c.blobs[2] === 'letter'), 'email: one count, nothing about the letter');
  ok((await p.evaluate(() => window.__desk.state().store.record.some((r) => r.kind === 'letter'))), 'email: the letter goes into the Record, like Copy');
  // a very long letter: the subject opens, the letter is copied, and it says so
  await p.evaluate(() => { const l = document.getElementById('letter'); const x = document.createElement('p'); x.textContent = 'word '.repeat(1800); l.appendChild(x); });
  await p.waitForTimeout(450); await p.locator('#emailBtn').click(); await p.waitForTimeout(400);
  ok(!/body=/.test(await p.locator('#emailBtn').getAttribute('href')) && /long/.test(await p.locator('#toast').innerText()), 'email: a very long letter opens with the subject and is copied, and says so');
  ok(p.errs.length === 0, 'email: no page errors or blocked requests ' + p.errs.join('|'));
  await p.context().close();
  for (const [loc, nm] of [['en-US', 'English'], ['es-MX', 'Spanish']]) {
    p = await page(Object.assign({ locale: loc }, PHONE));
    if (loc === 'en-US') await toLetter(p); else { await pick(p, 0); await pick(p, 2); await pick(p, 0); await pick(p, 0); await pick(p, 0); await p.waitForSelector('#letter p.subj', { state: 'attached' }); }
    await p.waitForSelector('#paperwrap.open'); await p.waitForTimeout(300);
    const bx = await p.evaluate(() => ['paperClose', 'copyBtn', 'emailBtn', 'printBtn'].map((id) => { const r = document.getElementById(id).getBoundingClientRect(); return { id, l: r.left, r: r.right, t: r.top, h: r.height }; }));
    ok(bx.every((b) => b.l >= 0 && b.r <= 375 && b.h >= 44) && (await p.evaluate(() => document.documentElement.scrollWidth)) <= 375, 'email on a 375px phone in ' + nm + ': Close, Copy, Open in email and Download PDF all fit, 44px tall, no sideways scroll ' + JSON.stringify(bx.map((b) => [b.id, Math.round(b.l), Math.round(b.r)])));
    ok(Math.abs(bx[2].t - bx[3].t) < 2 && bx[2].t > bx[1].t, 'email on a 375px phone in ' + nm + ': Open in email and Download PDF share the second row');
    await p.context().close();
  }
  p = await page({ colorScheme: 'dark' }); await toLetter(p); await p.click('#themeBtn'); await p.locator('#emailBtn').hover(); await p.waitForTimeout(300);
  const hv = await p.$eval('#emailBtn', (e) => getComputedStyle(e).backgroundColor + '|' + getComputedStyle(e).color);
  ok(hv.split('|')[0] !== 'rgb(255, 255, 255)', 'dark mode: a ghost button hovered keeps its dark fill and readable text (' + hv + ')');
  await p.context().close();
  p = await page({}, '/app/#/start/call'); await p.waitForSelector('.choices:not(.done) .choice');
  ok(await p.locator('#emailBtn').isHidden(), 'email: not on a call or visit sheet, only on a letter');
  await p.context().close();
  p = await page({ locale: 'es-MX' });
  await pick(p, 0); await pick(p, 2); await pick(p, 0); await pick(p, 0); await pick(p, 0);
  await p.waitForSelector('#letter p.subj', { state: 'attached' });
  ok((await p.locator('#emailBtn').innerText()) === 'Abrir en el correo', 'email in Spanish: the button is labelled in Spanish');
  ok(/^mailto:\?subject=Request/.test(await p.locator('#emailBtn').getAttribute('href')), 'email in Spanish: what opens is the English letter, the one the insurer reads');
  await p.context().close();
}

// the 15-day check-in
{
  const seed = (daysAgo, extra = {}) => ({ chats: [{ id: 'cold', at: Date.now() - (daysAgo + 1) * 86400000, title: 'They went quiet', step: 'free', flow: 'letter', sit: 'quiet', role: 'own', ask: 'a1', notes: 'Seven weeks.', msgs: [{ r: 'u', x: 'They pushed back on my claim' }, { r: 'a', x: 'Your letter is ready.' }], letter: 'Subject: Request for a written update on my claim\n\nDear Claims Team,\n\nI have not had a reply.\n\nThank you,\n[your name]' }], cur: 'cold', record: [Object.assign({ id: 'r1', chat: 'cold', kind: 'letter', date: iso(daysAgo), who: 'Your insurer', summary: 'Request for a written update on my claim' }, extra)] });
  const open = async (data, o = {}, path) => { const ctx = await browser.newContext(Object.assign({ viewport: DESK }, o)); const pg = await ctx.newPage(); pg.errs = []; pg.on('pageerror', (e) => pg.errs.push(String(e))); pg.on('console', (m) => { if (m.type() === 'error') pg.errs.push(m.text()); }); pg.reqs = []; pg.on('request', (r) => pg.reqs.push(new URL(r.url()).pathname)); await pg.addInitScript((d) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('ns-desk-v1', JSON.stringify(d)); sessionStorage.setItem('seeded', '1'); } }, data); await pg.goto(base + (path || '/app/')); await pg.waitForSelector('.thread .m-a, .opening h1'); return pg; };
  p = await open(seed(20));
  ok(await p.locator('.checkin').isVisible() && /It has been 20 days since the letter you copied on/.test(await p.locator('.ci-lead').innerText()) && /Did your insurer reply\?/.test(await p.locator('.ci-lead').innerText()), 'check-in: after 15 days or more the Desk asks whether the insurer replied');
  ok((await p.locator('.checkin .ci-sub').innerText()) === 'Request for a written update on my claim', 'check-in: it names which letter');
  ok((await p.locator('.checkin .choice').allInnerTexts()).join('|') === 'They replied. Explain it|No reply yet. Write a follow-up', 'check-in: offers to explain the reply or write a follow-up');
  ok(await p.locator('.opening .choice').count() === 7 && await p.locator('.opening h1').isVisible(), 'check-in: it sits on a clean Desk, above the usual five choices (the old chat is in the history)');
  ok((await p.locator('#history li').count()) === 1 && !(await p.evaluate(() => window.__desk.state().chat.letter)), 'check-in: the old letter chat is untouched in the history and the Desk starts on a new chat');
  const nets = p.reqs.filter((u) => u.startsWith('/api/') && u !== '/api/count'); ok(nets.length === 0, 'check-in: working it out sends nothing; it only reads this device (' + nets.join(',') + ')');
  ok(/stays?|only what is saved on this device/i.test(await p.locator('.ci-foot').innerText()), 'check-in: says it uses only what is on this device');
  ok(!/[–—!]/.test(await p.locator('.checkin').innerText()), 'check-in: no dashes or exclamation marks');
  const sizes = await minSize(p, '.checkin button'); ok(sizes.every((x) => x >= 44), 'check-in: every tap target is 44px or more');
  ok(worst(await contrastScan(p, '.checkin')).r >= 4.5, 'check-in: text passes AA contrast, light');
  await p.locator('.checkin [data-ci="later"]').click();
  ok(await p.locator('.checkin').count() === 0 && await p.evaluate(() => window.__desk.state().store.record[0].snooze > new Date().toISOString().slice(0, 10)), 'check-in: "Not now" puts it off a week and hides it');
  await p.reload(); await p.waitForSelector('.opening h1, .thread .m-a');
  ok(await p.locator('.checkin').count() === 0, 'check-in: put off, it does not come back on reload');
  await p.context().close();
  p = await open(seed(20));
  await p.locator('.checkin [data-ci="replied"]').click();
  await p.waitForSelector('#composerIn[placeholder*="Paste"]');
  ok(/Paste what they sent/.test(await lastA(p).innerText()) && (await p.evaluate(() => window.__desk.state().store.record[0].checked)) === true, 'check-in: "They replied" goes straight to pasting their message, and is not asked again');
  await p.context().close();
  p = await open(seed(20));
  calls.length = 0;
  await p.locator('.checkin [data-ci="none"]').click();
  await p.waitForSelector('#letter p.subj', { state: 'attached' });
  const fu = await p.evaluate(() => window.__desk.state().chat);
  ok(/Following up on my earlier letter/.test(fu.letter) && fu.ask === 'nr' && fu.sit === 'quiet', 'check-in: "No reply yet" writes a follow-up letter whose subject says so');
  ok(calls.some((c) => /I sent a letter on .* titled “Request for a written update on my claim”\. It has been 20 days and I have not received a reply\./.test(c.userFull)), 'check-in: the follow-up is written from the saved letter: date, subject and days, nothing invented');
  ok(calls.some((c) => /Please respond to the request in my earlier letter\./.test(c.userFull)), 'check-in: the one ask is to respond to the request in the earlier letter');
  await p.reload(); await p.waitForSelector('.thread .m-a');
  ok(await p.locator('.checkin').count() === 0, 'check-in: answered, it is gone');
  await p.context().close();
  p = await open(seed(14)); ok(await p.locator('.checkin').count() === 0 && (await p.evaluate(() => window.__desk.state().chat.letter)).length > 0, 'check-in: at 14 days it stays quiet and the chat is left as it was'); await p.context().close();
  p = await open(seed(15)); ok(await p.locator('.checkin').count() === 1, 'check-in: it starts at exactly 15 days'); await p.context().close();
  p = await open({ chats: [], cur: null, record: [{ id: 'r2', kind: 'call', date: iso(30), who: 'Adjuster', summary: 'Spoke.' }] }); ok(await p.locator('.checkin').count() === 0, 'check-in: a call alone does not trigger it; only a letter does'); await p.context().close();
  p = await open(seed(20), { locale: 'es-MX' });
  ok(/Han pasado 20 días desde la carta que copió el/.test(await p.locator('.ci-lead').innerText()) && (await p.locator('.checkin .choice').allInnerTexts()).join('|') === 'Respondieron. Explíquemelo|Aún no responden. Escribir un seguimiento', 'check-in in Spanish: words and buttons');
  await p.locator('.checkin [data-ci="none"]').click(); await p.waitForSelector('#letter p.subj', { state: 'attached' });
  ok(/Following up on my earlier letter/.test(await p.locator('#letter').innerText()) && /Seguimiento de mi carta anterior/.test(await p.locator('#esCopy').innerText()), 'check-in in Spanish: the follow-up letter is English, with its Spanish copy beside it');
  await p.context().close();
  p = await open(seed(20), { colorScheme: 'dark' }); await p.evaluate(() => window.nsTheme.toggle()); ok(worst(await contrastScan(p, '.checkin')).r >= 4.5, 'check-in: text passes AA contrast, dark'); await p.context().close();
  p = await open(seed(20), PHONE);
  ok((await p.evaluate(() => document.documentElement.scrollWidth)) <= 375 && await p.locator('.checkin .choice').first().isVisible(), 'check-in on a phone: no sideways scroll, the choices are there');
  ok(await p.evaluate(() => { const r = document.querySelector('.ci-lead').getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight; }), 'check-in on a phone: the question is in view when the Desk opens, not scrolled past');
  await p.context().close();
}

// the sidebar steps aside on a medium screen, and the New chat icon sits beside the open icon
{
  const W = (w, h = 800) => ({ viewport: { width: w, height: h } });
  p = await page(W(1000));
  ok((await p.locator('#side').boundingBox()).width > 200, 'medium screen: the sidebar is open before there is a paper');
  await toLetter(p);
  await p.waitForTimeout(450);
  ok((await p.locator('#side').boundingBox()).width < 1 && await p.locator('#sideUnfold').isVisible(), 'medium screen (1000px): the sidebar closes by itself when the paper opens');
  ok((await p.evaluate(() => localStorage.getItem('ns-side'))) === null && (await p.evaluate(() => document.activeElement.id)) !== 'sideUnfold', 'medium screen: closing by itself is not remembered and does not grab focus');
  const sw = (await p.locator('#sheet').boundingBox()).width;
  ok(sw >= 440, 'medium screen: the letter has room (' + Math.round(sw) + 'px wide)');
  ok((await p.evaluate(() => document.documentElement.scrollWidth)) <= 1000, 'medium screen: no sideways scroll');
  const bar = await p.evaluate(() => { const r = document.querySelector('.paperbar').getBoundingClientRect(), b = document.querySelector('.paperbtns').getBoundingClientRect(); return { r: r.right, b: b.right, h: r.height }; });
  ok(bar.b <= bar.r && bar.h < 90, 'medium screen: Copy, Open in email and Download PDF fit on one row');
  // the New chat icon beside the open icon
  const ub = await p.locator('#sideUnfold').boundingBox(), nb = await p.locator('#newChatRail').boundingBox();
  ok(await p.locator('#newChatRail').isVisible() && nb.x >= ub.x + ub.width - 1 && nb.x - (ub.x + ub.width) < 12 && Math.abs(nb.y - ub.y) < 2 && nb.width >= 44 && nb.height >= 44, 'new chat icon: beside the open sidebar icon, 44px or more');
  ok((await p.locator('#newChatRail').getAttribute('aria-label')) === 'New chat' && (await p.locator('#newChatRail').getAttribute('title')) === 'New chat', 'new chat icon: labelled New chat');
  await p.locator('#sideUnfold').focus(); await p.keyboard.press('Tab');
  ok((await p.evaluate(() => document.activeElement.id)) === 'newChatRail', 'new chat icon: the next stop after the open sidebar icon in tab order');
  const chatsBefore = await p.evaluate(() => window.__desk.state().store.chats.length);
  await p.keyboard.press('Enter'); await p.waitForTimeout(450);
  ok(await p.locator('.opening h1').isVisible() && await p.locator('#paperwrap').isHidden() && (await p.evaluate(() => window.__desk.state().store.chats.length)) === chatsBefore, 'new chat icon: starts a fresh chat and keeps the old one in the history');
  ok((await p.locator('#side').boundingBox()).width > 200 && !(await p.locator('#newChatRail').isVisible()), 'medium screen: with no paper the sidebar comes back by itself, and the icon goes with the closed state');
  ok((await p.evaluate(() => localStorage.getItem('ns-side'))) === null, 'medium screen: still nothing remembered, so the person’s own choice is never overwritten');
  await toLetter(p); await p.waitForTimeout(450);
  await p.click('#sideUnfold'); await p.waitForTimeout(450);
  ok((await p.locator('#side').boundingBox()).width > 200 && (await p.evaluate(() => localStorage.getItem('ns-side'))) === 'open', 'medium screen: opening it by hand with a paper up is allowed and remembered');
  ok(p.errs.length === 0, 'medium screen: no page errors ' + p.errs.join('|'));
  await p.context().close();
  // closed by hand first: opening a paper and starting a new chat leave it closed
  p = await page(W(1000));
  await p.click('#sideFold'); await p.waitForTimeout(450); await toLetter(p); await p.click('#newChatRail'); await p.waitForTimeout(450);
  ok((await p.locator('#side').boundingBox()).width < 1 && await p.locator('#newChatRail').isVisible(), 'medium screen: a sidebar the person closed stays closed through a new chat');
  await p.context().close();
  for (const [w, shut] of [[901, true], [1150, true], [1151, false], [1440, false]]) {
    p = await page(W(w)); await toLetter(p); await p.waitForTimeout(450);
    ok(((await p.locator('#side').boundingBox()).width < 1) === shut, 'sidebar and paper at ' + w + 'px: ' + (shut ? 'closes itself' : 'stays open'));
    await p.context().close();
  }
  p = await page(PHONE); await p.evaluate(() => 0);
  ok(!(await p.locator('#newChatRail').isVisible()) && await p.locator('#newChatTop').isVisible(), 'phone: the top bar keeps its own New chat; the rail icon is not shown');
  await p.context().close();
  p = await page(Object.assign({ locale: 'es-MX' }, W(1000))); await p.click('#sideFold'); await p.waitForTimeout(450);
  ok((await p.locator('#newChatRail').getAttribute('aria-label')) === 'Nueva conversación', 'new chat icon in Spanish: labelled');
  await p.context().close();
  p = await page({ colorScheme: 'dark', viewport: DESK }); await p.click('#themeBtn'); await p.click('#sideFold'); await p.waitForTimeout(450);
  const ic = await p.$eval('#newChatRail', (e) => getComputedStyle(e).color), bgc = await p.evaluate(() => getComputedStyle(document.body).backgroundColor);
  ok(ic !== bgc, 'new chat icon: visible against the paper in dark mode (' + ic + ' on ' + bgc + ')');
  await p.context().close();
}

// 31. desk polish: delete a chat (with Undo), the theme as an icon in the Desk, a person breathing, the demo beside the exchanges
{
  const SEED = JSON.stringify({ chats: [
    { id: 'cA', at: Date.now() - 864e5, title: 'Offer far under my estimate', step: 'free', hazard: 'wildfire', msgs: [{ r: 'u', x: 'a' }], letter: 'Subject: S\n\nDear Claims Team,\n\nText.' },
    { id: 'cB', at: Date.now() - 2 * 864e5, title: 'Adjuster visit Friday', step: 'free', hazard: 'wildfire', msgs: [{ r: 'u', x: 'b' }] },
    { id: 'cC', at: Date.now() - 3 * 864e5, title: 'No reply for 7 weeks', step: 'free', hazard: 'wildfire', msgs: [{ r: 'u', x: 'c' }] }
  ], cur: 'cA', hazard: 'wildfire', record: [{ id: 'r1', chat: 'cB', kind: 'visit', date: '2026-12-01', who: 'Adjuster', summary: 'Walked the house' }] });
  const seeded = async (opts) => {
    const ctx = await newCtx(Object.assign({ viewport: DESK }, opts || {}));
    await ctx.addInitScript((seed) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('ns-desk-v1', seed); sessionStorage.setItem('seeded', '1'); } }, SEED);
    const q = await ctx.newPage(); q.errs = []; q.on('pageerror', (e) => q.errs.push(String(e)));
    await q.goto(base + '/app/'); await q.waitForSelector('#history li', { state: 'attached' });
    return q;
  };
  const stored = (q) => q.evaluate(() => JSON.parse(localStorage.getItem('ns-desk-v1')).chats.map((c) => c.id).join());
  let q = await seeded();
  const bins = await q.locator('#history .h-del').evaluateAll((b) => b.map((x) => [x.getAttribute('aria-label'), x.tagName, getComputedStyle(x).opacity, Math.round(x.getBoundingClientRect().height)]));
  ok(bins.length === 3 && bins[1][0] === 'Delete chat: Adjuster visit Friday' && bins.every((b) => b[1] === 'BUTTON' && b[2] === '1' && b[3] >= 44), 'delete: every chat in the history has its own visible, named delete button, big enough to tap ' + JSON.stringify(bins[1]));
  await q.locator('#history .h-del').nth(1).click();
  ok((await stored(q)) === 'cA,cC' && await q.locator('#history a').count() === 2, 'delete: the chat is gone from the history and from this device at once');
  ok((await q.evaluate(() => document.activeElement.id)) === 'histUndo' && /Chat deleted\./.test(await q.locator('#history .h-gone').innerText()) && (await q.locator('#histSay').innerText()) === 'Chat deleted.', 'delete: Undo takes its place, has focus, and a screen reader hears "Chat deleted."');
  ok((await q.evaluate(() => JSON.parse(localStorage.getItem('ns-desk-v1')).record.length)) === 1, 'delete: the chat’s Record entry stays in the Record');
  await q.keyboard.press('Enter');
  ok((await stored(q)) === 'cA,cB,cC' && (await q.locator('#history a').nth(1).innerText()).startsWith('Adjuster visit Friday') && (await q.evaluate(() => document.activeElement.getAttribute('href'))) === '#/c/cB', 'delete: Undo by keyboard puts the chat back in its place, with focus on it');
  // the open chat: deleting it leaves a fresh Desk
  await q.locator('#history .h-del').first().click();
  ok((await stored(q)) === 'cB,cC' && !(await q.evaluate(() => window.__desk.state().chat.msgs.length)) && await q.locator('#paperwrap:not([hidden])').count() === 0, 'delete: deleting the open chat leaves a fresh Desk with no letter');
  await q.goto(base + '/app/#/record'); await q.waitForSelector('#page h1');
  await q.locator('#history .h-del').first().click();
  const live = await q.locator('#page .r-act a').count();
  await q.reload(); await q.waitForSelector('#page h1');
  ok(live === 0 && /Walked the house/.test(await q.locator('#page').innerText()) && await q.locator('#page .r-act a').count() === 0, 'delete: a Record entry from a deleted chat stays, with no Open link to a chat that is gone, on the open page and after a reload');
  await q.locator('#history .h-del').first().click(); await q.locator('#histUndo').click();
  // without Undo, the row goes after 10 seconds
  await q.context().close();
  q = await seeded();
  await q.locator('#history .h-del').last().click(); await q.waitForTimeout(10400);
  ok(await q.locator('#history .h-gone').count() === 0 && (await stored(q)) === 'cA,cB' && q.errs.length === 0, 'delete: without Undo the row goes after 10 seconds and the chat stays deleted');
  await q.context().close();
  q = await seeded({ locale: 'es-MX' });
  ok((await q.locator('#history .h-del').first().getAttribute('aria-label')) === 'Borrar conversación: Offer far under my estimate' && (await q.locator('#themeBtn').getAttribute('aria-label')) === 'Modo oscuro', 'delete and theme in Spanish: named');
  await q.locator('#history .h-del').first().click();
  ok(/Conversación borrada\./.test(await q.locator('#history .h-gone').innerText()) && (await q.locator('#histUndo').innerText()) === 'Deshacer', 'delete in Spanish: Conversación borrada, Deshacer');
  await q.context().close();

  // the theme: a sun or moon icon in the Desk, no text toggle
  q = await seeded();
  const tl = () => q.evaluate(() => [document.documentElement.dataset.theme || 'light', ...['themeBtn', 'themeRail', 'themeTop'].map((id) => { const b = document.getElementById(id); return [b.getAttribute('aria-label'), [...b.querySelectorAll('svg')].filter((s) => getComputedStyle(s).display !== 'none').map((s) => s.getAttribute('class')).join()].join(' '); })].join('|'));
  const t0 = await tl(); await q.click('#themeBtn'); const t1 = await tl();
  ok(t0 === 'light|Dark mode moon|Dark mode moon|Dark mode moon' && t1 === 'dark|Light mode sun|Light mode sun|Light mode sun' && await q.locator('.side-tog', { hasText: /mode/ }).count() === 0, 'theme: an icon in the Desk, a moon named Dark mode in light and a sun named Light mode in dark, no text toggle ' + JSON.stringify([t0, t1]));
  await q.click('#sideFold'); await q.waitForTimeout(400);
  ok(await q.locator('#themeRail').isVisible(), 'theme: with the sidebar closed the icon sits beside the other two');
  await q.click('#themeRail');
  ok((await q.evaluate(() => getComputedStyle(document.body).backgroundColor)) === 'rgb(244, 241, 234)', 'theme: the icon by the closed sidebar switches back to light');
  await q.click('#sideUnfold'); await q.context().close();
  q = await seeded(PHONE);
  ok(await q.locator('#themeTop').isVisible() && (await q.locator('#themeTop').boundingBox()).height >= 44, 'theme on a phone: the icon is in the top bar, big enough to tap');
  await q.click('#themeTop');
  ok((await q.evaluate(() => document.documentElement.dataset.theme)) === 'dark' && (await q.evaluate(() => document.documentElement.scrollWidth)) <= 375, 'theme on a phone: it switches, no sideways scroll');
  // delete on a phone, with the menu open
  await q.click('#sideOpen'); await q.waitForTimeout(350);
  ok(await q.locator('#history .h-del').first().isVisible(), 'delete on a phone: the bin shows in the menu');
  await q.context().close();

  // a person breathing, drawn in one line: no circle; shoulders rise on the in-breath; still under reduced motion
  q = await seeded();
  await q.goto(base + '/app/#/breathe'); await q.waitForSelector('#bstart');
  ok(await q.locator('.breath svg.breather .torso').count() === 1 && await q.locator('.breath svg.breather .head').count() === 1 && await q.locator('.ring:not(svg)').count() === 0 && /shoulders rise/.test(await q.locator('#page .lead').innerText()), 'breath: a person (head, shoulders, chest), no circle, and the words say the shoulders rise');
  await q.click('#bstart'); await q.waitForTimeout(4300);
  const up = await q.evaluate(() => [document.querySelector('.breather .torso').getBoundingClientRect().top, document.getElementById('bword').textContent]);
  await q.waitForTimeout(6100);
  const down = await q.evaluate(() => [document.querySelector('.breather .torso').getBoundingClientRect().top, document.getElementById('bword').textContent]);
  ok(up[1] === 'Breathe out' && down[1] === 'Breathe in' && down[0] - up[0] >= 5, 'breath: the shoulders and chest rise on the in-breath and settle on the out-breath ' + JSON.stringify([up, down]));
  await q.context().close();
  q = await seeded({ reducedMotion: 'reduce' });
  await q.goto(base + '/app/#/breathe'); await q.waitForSelector('#bstart');
  const r0 = await q.evaluate(() => document.querySelector('.breather .torso').getBoundingClientRect().top);
  await q.click('#bstart'); await q.waitForTimeout(1200);
  ok((await q.evaluate(() => document.querySelector('.breather .torso').getBoundingClientRect().top)) === r0 && (await q.locator('#bword').innerText()) === 'Breathe in', 'breath under reduced motion: the person stays still, the words still guide');
  await q.context().close();
  const dcss = fs.readFileSync(new URL('../public/desk.css', import.meta.url), 'utf8');
  ok(!/border-radius: 50%/.test(dcss) && !/gradient\(/.test(dcss), 'breath: no circles or gradients left in the Desk styles');

  // the demo sits beside the four exchanges on a computer and stays in view while they scroll; on a phone it comes after the heading
  q = await (await newCtx({ viewport: DESK, reducedMotion: 'reduce' })).newPage();
  await q.goto(base + '/'); await q.evaluate(() => document.querySelector('.tour').scrollIntoView());
  await q.waitForTimeout(200);
  const g1 = await q.evaluate(() => { const r = (s) => document.querySelector(s).getBoundingClientRect(); return { intro: r('.tour .intro'), ex: r('.tour .ex'), demo: r('#demo'), h2: r('#exTitle') }; });
  ok(g1.demo.left >= g1.intro.right + 40 && g1.demo.left >= g1.ex.right + 40 && Math.abs(g1.demo.top - g1.h2.top) <= 16 && g1.demo.right > 1320, 'landing tour: on a computer the demo is beside the heading and the four exchanges, level with the heading, out toward the page edge ' + JSON.stringify({ l: Math.round(g1.demo.left), r: Math.round(g1.demo.right), t: Math.round(g1.demo.top), h: Math.round(g1.h2.top) }));
  await q.evaluate(() => scrollBy(0, 400)); await q.waitForTimeout(200);
  const g2 = await q.evaluate(() => [document.getElementById('demo').getBoundingClientRect().top, document.querySelector('.ex-list li:last-child').getBoundingClientRect().top]);
  ok(Math.abs(g2[0] - g1.demo.top) <= 2 && g2[1] < 900, 'landing tour: the demo stays in view while the exchanges scroll past it ' + JSON.stringify(g2.map(Math.round)));
  ok(await q.locator('section.intro, section.demo, section.ex').count() === 0 && await q.locator('main > section').count() === 2, 'landing: two sections in main, the tour and the band, nothing in between');
  await q.setViewportSize({ width: 375, height: 760 }); await q.waitForTimeout(200);
  const ph = await q.evaluate(() => { const r = (s) => document.querySelector(s).getBoundingClientRect(); return [r('.tour .intro').bottom, r('#demo').top, r('#demo').bottom, r('.tour .ex').top, document.documentElement.scrollWidth]; });
  ok(ph[0] <= ph[1] && ph[2] <= ph[3] && ph[4] <= 375, 'landing tour on a phone: heading, then the demo, then the four exchanges, no sideways scroll ' + JSON.stringify(ph.map(Math.round)));
  await q.context().close();
}

// cookie-free counts
{
  counts.length = 0;
  const ctx = await browser.newContext({ viewport: DESK }); p = await ctx.newPage(); p.errs = []; p.on('console', (m) => { if (m.type() === 'error') p.errs.push(m.text()); });
  const resp = []; p.on('response', (r) => { if (r.url().includes('/api/count')) resp.push(r); });
  await p.goto(base + '/'); await p.waitForTimeout(400);
  ok(counts.length === 1 && counts[0].blobs[0] === 'visit' && counts[0].blobs[1] === 'en', 'counts: a landing visit is one count');
  await p.reload(); await p.waitForTimeout(300);
  ok(counts.length === 1, 'counts: a reload in the same tab is not a second visit');
  await p.goto(base + '/app/'); await p.waitForSelector('.opening h1'); await p.waitForTimeout(400);
  ok(counts.length === 2 && counts[1].blobs[0] === 'desk', 'counts: opening the Desk is one count');
  await answerHazard(p, 'wildfire');
  await toLetter(p);
  await p.click('#copyBtn'); await p.waitForTimeout(300);
  ok(counts.length === 3 && counts[2].blobs.join() === 'copy,en,letter', 'counts: a copied letter is one count: ' + (counts[2] && counts[2].blobs.join()));
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#printBtn')]); await p.waitForTimeout(300);
  ok(counts.length === 4 && counts[3].blobs.join() === 'pdf,en,letter', 'counts: a downloaded PDF is one count: ' + (counts[3] && counts[3].blobs.join()));
  ok(counts.every((c) => c.doubles.length === 1 && c.doubles[0] === 1 && c.blobs.length === 3 && c.indexes.length === 1), 'counts: each one is only what happened, the language and letter or sheet; nothing else is sent');
  ok(resp.length >= 4 && resp.every((r) => r.status() === 204 && !r.headers()['set-cookie']), 'counts: answered with nothing, and never sets a cookie');
  ok((await ctx.cookies()).length === 0, 'counts: the browser holds no cookies after a whole visit');
  ok(p.errs.length === 0, 'counts: allowed by the security policy, no console errors ' + p.errs.join('|'));
  await ctx.close();
  // a sheet copy is counted as a sheet, in Spanish as es
  counts.length = 0;
  p = await page(Object.assign({ locale: 'es-MX' }, {}), '/app/#/start/call'); await p.waitForTimeout(300);
  ok(counts.some((c) => c.blobs[0] === 'desk' && c.blobs[1] === 'es'), 'counts: the language is counted as es for a Spanish reader');
  await p.context().close();
  // Do Not Track and Global Privacy Control are never counted
  counts.length = 0;
  for (const flag of ['doNotTrack', 'globalPrivacyControl']) {
    const c2 = await browser.newContext({ viewport: DESK }); const q = await c2.newPage();
    await q.addInitScript((f) => { Object.defineProperty(navigator, f, { value: f === 'doNotTrack' ? '1' : true }); }, flag);
    await q.goto(base + '/'); await q.goto(base + '/app/'); await q.waitForSelector('.opening h1'); await q.waitForTimeout(300); await c2.close();
  }
  ok(counts.length === 0, 'counts: a browser that says Do Not Track or Global Privacy Control is never counted');
  // the server side
  const ev = await import('../lib/events.js');
  const mk = (b, h) => new Request('http://x.test/api/count', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, h || {}), body: typeof b === 'string' ? b : JSON.stringify(b) });
  const wrote = []; const env = { COUNTS: { writeDataPoint: (d) => wrote.push(d) } };
  ok((await ev.handleCount(mk({ e: 'pdf', l: 'es', w: 'sheet' }), env)).status === 204 && wrote[0].blobs.join() === 'pdf,es,sheet', 'counts server: a good event is written');
  ok((await ev.handleCount(mk({ e: 'visit', l: 'xx', w: 'secret text', ip: '1.2.3.4', text: 'my claim' }), env)).status === 204 && wrote[1].blobs.join() === 'visit,en,' && !JSON.stringify(wrote[1]).includes('secret') && !JSON.stringify(wrote[1]).includes('1.2.3.4'), 'counts server: anything else in the request is dropped, never stored');
  ok((await ev.handleCount(mk({ e: 'hack' }), env)).status === 400 && (await ev.handleCount(mk('nope'), env)).status === 400 && (await ev.handleCount(mk({ e: 'copy', pad: 'x'.repeat(400) }), env)).status === 400, 'counts server: unknown events, bad JSON and big bodies are refused');
  ok((await ev.handleCount(mk({ e: 'copy' }, { origin: 'https://evil.example' }), env)).status === 403 && (await ev.handleCount(new Request('http://x.test/api/count'), env)).status === 405, 'counts server: other sites and GET are refused');
  ok((await ev.handleCount(mk({ e: 'copy' }), {})).status === 204, 'counts server: with no Cloudflare dataset (a local run) it does nothing and does not fail');
  const wr = fs.readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8');
  ok(/^# \[\[analytics_engine_datasets\]\]\n# binding = "COUNTS"\n# dataset = "next_step_counts"/m.test(wr) && !/^\[\[analytics_engine_datasets\]\]/m.test(wr) && /Analytics Engine > enable/.test(wr), 'counts: the dataset binding is ready in wrangler.toml, off until Analytics Engine is enabled (Cloudflare refuses a deploy that names it before then)');
  const priv = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  ok(/data-t="foot2">[^<]*We only count how many people visit, open the Desk, copy or email a letter, or download a PDF, with no cookies and nothing that says who you are\./.test(priv), 'counts: the landing privacy line says so in one plain sentence');
  p = await page({}, '/'); ok(/no cookies/.test(await p.locator('[data-t="foot2"]').innerText()) && !/[–—!]/.test(await p.locator('[data-t="foot2"]').innerText()), 'counts: that sentence shows on the landing page'); await p.context().close();
  p = await page({}, '/?lang=es'); ok(/sin cookies/.test(await p.locator('[data-t="foot2"]').innerText()), 'counts: and in Spanish'); await p.context().close();
  p = await page(); ok(/no cookies/.test(await p.locator('.side-privacy').innerText()), 'counts: the Desk says it too, in its sidebar'); await p.context().close();
  p = await page(ES); ok(/sin cookies/.test(await p.locator('.side-privacy').innerText()), 'counts: the Desk says it in Spanish'); await p.context().close();
  p = await page({ viewport: DESK }, '/?lang=es'); ok((await p.evaluate(() => document.documentElement.scrollWidth)) <= 1440, 'counts: Spanish footer fits'); await p.context().close();
}

// "Something unclear? Tell us": built, hidden until there is an inbox
{
  p = await page();
  ok(await p.locator('#tell').isHidden() && await p.locator('#tellForm').isHidden() && !/Something unclear/.test(await p.evaluate(() => document.body.innerText)), 'tell us: hidden by default, no trace on screen');
  ok(/feedback: false/.test(fs.readFileSync(new URL('../public/config.js', import.meta.url), 'utf8')), 'tell us: the one setting, public/config.js, is off');
  await p.context().close();
  const on = async (o, path) => { const ctx = await browser.newContext(Object.assign({ viewport: DESK }, o || {})); await ctx.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.NS_CONFIG = { feedback: true };' })); const pg = await ctx.newPage(); pg.errs = []; pg.on('console', (m) => { if (m.type() === 'error') pg.errs.push(m.text()); }); await pg.goto(base + (path || '/app/')); await pg.waitForSelector('.opening h1, .thread .m-a'); return pg; };
  p = await on();
  ok(await p.locator('#tellBtn').isVisible() && (await p.locator('#tellBtn').innerText()) === 'Something unclear? Tell us', 'tell us: with the setting on, one quiet line says Something unclear? Tell us');
  ok((await p.locator('#tellBtn').evaluate((e) => getComputedStyle(e).textDecorationLine)) !== undefined && (await minSize(p, '#tellBtn')).every((x) => x >= 44), 'tell us: the line is a 44px tap target');
  ok(worst(await contrastScan(p, '#tell')).r >= 4.5, 'tell us: the line passes AA contrast');
  await p.click('#tellBtn');
  ok(await p.locator('#tellForm').isVisible() && /leave out names, claim numbers and account details/.test(await p.locator('#tellLead').innerText()) && /cannot reply/.test(await p.locator('#tellLead').innerText()), 'tell us: the form is honest that nobody replies, and says what to leave out');
  ok(worst(await contrastScan(p, '#tellForm')).r >= 4.5 && !/[–—!]/.test(await p.locator('#tellForm').innerText()), 'tell us: form passes AA contrast, no dashes or exclamation marks');
  feedback.length = 0; process.env.FEEDBACK = 'off';
  await p.fill('#tellIn', 'I did not understand what the 15 days means.'); await p.click('#tellSend'); await p.waitForTimeout(400);
  ok(/did not send/.test(await p.locator('#toast').innerText()) && (await p.inputValue('#tellIn')).length > 0 && feedback.length === 0, 'tell us: with no inbox set up it says it did not send, and keeps what was typed');
  process.env.FEEDBACK = 'on';
  await p.click('#tellSend'); await p.waitForTimeout(500);
  ok(feedback.length === 1 && feedback[0].message === 'I did not understand what the 15 days means.' && feedback[0].where === 'chat' && feedback[0].language === 'en' && Object.keys(feedback[0]).sort().join() === 'language,message,text,where', 'tell us: sends only the words typed, the language and where on the Desk, nothing from the chat or letter');
  ok(/Thank you/.test(await p.locator('#toast').innerText()) && await p.locator('#tellForm').isHidden() && await p.locator('#tellBtn').isVisible(), 'tell us: thanks them and puts the form away');
  await p.click('#tellBtn'); await p.evaluate(() => { document.getElementById('tellHp').value = 'bot'; }); await p.fill('#tellIn', 'spam'); await p.click('#tellSend'); await p.waitForTimeout(300);
  ok(feedback.length === 1, 'tell us: a filled-in hidden field (a bot) sends nothing');
  ok(p.errs.filter((e) => !/503/.test(e)).length === 0, 'tell us: no blocked requests or page errors (the one 503 is the test of a missing inbox) ' + p.errs.join('|'));
  await p.context().close();
  p = await on(ES);
  ok((await p.locator('#tellBtn').innerText()) === '¿Algo no quedó claro? Cuéntenos', 'tell us in Spanish: the line'); await p.click('#tellBtn');
  ok(/no podemos responder/.test(await p.locator('#tellLead').innerText()), 'tell us in Spanish: the form'); await p.context().close();
  p = await on(PHONE); ok((await p.evaluate(() => document.documentElement.scrollWidth)) <= 375 && await p.locator('#tellBtn').isVisible(), 'tell us on a phone: no sideways scroll'); await p.click('#tellBtn'); ok((await p.evaluate(() => document.documentElement.scrollWidth)) <= 375, 'tell us on a phone: the open form fits'); await p.context().close();
  const ev = await import('../lib/events.js');
  const fr = (b) => new Request('http://x.test/api/feedback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
  ok((await ev.handleFeedback(fr({ text: 'hello' }), {})).status === 503, 'tell us server: with no inbox set it says no_inbox and sends nothing');
  ok((await ev.handleFeedback(fr({ text: '   ' }), { FEEDBACK_WEBHOOK: 'x' })).status === 400, 'tell us server: an empty message is refused');
  let sent = null;
  const r3 = await ev.handleFeedback(fr({ text: 'a'.repeat(1200), where: 'bogus', lang: 'es', ssn: '1' }), { FEEDBACK_WEBHOOK: 'https://hook.test/x' }, async (u, o) => { sent = { u, b: JSON.parse(o.body) }; return { ok: true }; });
  ok(r3.status === 200 && sent.u === 'https://hook.test/x' && sent.b.message.length === 1000 && sent.b.where === 'chat' && !JSON.stringify(sent.b).includes('ssn'), 'tell us server: forwards to the one webhook, 1000 characters at most, only known fields');
  ok((await ev.handleFeedback(fr({ text: 'hi' }), { FEEDBACK_WEBHOOK: 'https://hook.test/x' }, async () => ({ ok: false }))).status === 502, 'tell us server: if the inbox fails, it says so rather than pretending');
  delete process.env.FEEDBACK;
}

// California natural disasters: one pack per disaster on the shared core. Nothing from one pack reaches another.
{
  const core = await import('../lib/core.js');
  const HZ = await import('../lib/hazards.js');
  const S = SOURCES;
  const PACKS = ['earthquake', 'storm', 'flood', 'mudslide'];
  const ALLHZ = ['wildfire'].concat(PACKS, ['other', 'outside']);
  const WF_WORD = /wildfire|incendio forestal|incendios forestales/i;
  // A wildfire may be named only as the cause of a mud or debris flow, which the state and FEMA pages say themselves.
  const NO_WILDFIRE_WORD = { test: (t) => String(t).split(/(?<=[.!?;])\s+|\n/).some((x) => WF_WORD.test(x) && !/mud|flow|lodo|flujo|debris|escombros|deslizamiento/i.test(x)) };
  const wfIds = Object.keys(S).filter((k) => (S[k].hazards || ['wildfire']).includes('wildfire') && !(S[k].hazards || []).some((h) => h !== 'wildfire'));
  const notesOf = (P) => Object.keys(P).map((k) => '[' + k + '] ' + P[k].notes).join('\n');

  // sources: every new source is in the research files; every pack's notes are free of the other side's facts
  const research = ['earthquake', 'storm', 'flood', 'mudslide'].map((n) => fs.readFileSync(new URL('../docs/disasters/' + n + '.md', import.meta.url), 'utf8')).join('\n');
  const newIds = Object.keys(S).filter((k) => !(S[k].hazards || ['wildfire']).includes('wildfire'));
  ok(newIds.length >= 16 && newIds.every((k) => research.includes(S[k].url)), 'sources: every disaster source is a page listed in docs/disasters (' + newIds.join(',') + ')');
  ok(newIds.every((k) => (S[k].notes.match(/\b1-\d{3}-\d{3}-\d{4}\b/g) || []).every((n) => research.includes(n) || research.includes(n.slice(2)))), 'sources: every phone number in a disaster source is in the research');
  ok(Object.keys(HZ.packSources(S, 'wildfire')).join() === Object.keys(S).filter((k) => +k <= 25 || ['42', '43'].includes(k)).join(), 'packs: wildfire sees exactly the original 25 sources plus MMI and the safety page');
  for (const h of PACKS) {
    const P = HZ.packSources(S, h);
    ok(!HZ.WILDFIRE_ONLY.test(notesOf(P)) && !Object.keys(P).some((k) => wfIds.includes(k)), 'packs: ' + h + ' notes carry no wildfire-only fact or source (' + Object.keys(P).join(',') + ')');
  }
  ok(!HZ.NOT_WILDFIRE.test(notesOf(HZ.packSources(S, 'wildfire'))), 'packs: wildfire notes carry no other disaster’s rule');
  ok(['other', 'outside'].every((h) => Object.keys(HZ.packSources(S, h)).join() === '25'), 'packs: without checked sources, the only note is the 988 crisis line');
  ok(HZ.hazardOf(undefined) === 'wildfire' && HZ.hazardOf('tsunami') === 'wildfire' && HZ.hazardOf('flood') === 'flood', 'packs: no hazard (an older page) or an unknown one is wildfire, as before');

  // prompts: the pack's own words; no wildfire anywhere outside the wildfire pack (the mudslide rule aside)
  for (const h of ALLHZ.slice(1)) {
    for (const lang of ['en', 'es']) {
      const chatP = core.chatSystemPrompt(HZ.packSources(S, h), { lang, hazard: h });
      const others = [core.letterSystemPrompt({ hazard: h }), core.explainSystemPrompt(lang, h), core.sheetSystemPrompt({ kind: 'call', hazard: h }), core.sheetSystemPrompt({ kind: 'visit', hazard: h, role: 'rent', home: 'lost' }), core.reviseSystemPrompt('x', h), core.glossSystemPrompt(h)].join('\n');
      ok(!HZ.WILDFIRE_ONLY.test(chatP) && !HZ.WILDFIRE_ONLY.test(others) && !NO_WILDFIRE_WORD.test(others) && !NO_WILDFIRE_WORD.test(chatP), 'prompts: ' + h + ' ' + lang + ': no wildfire fact or word in any exchange’s prompt');
    }
    ok(!/smoke/.test(core.explainSystemPrompt('en', h)) && core.parseExplain('x\nPICK: smoke a1', h).sit === 'other', 'prompts: ' + h + ': reading a message never picks the smoke and ash situation');
  }
  ok(/General help ONLY|GENERAL HELP ONLY/.test(core.chatSystemPrompt(HZ.packSources(S, 'other'), { lang: 'en', hazard: 'other' })) && /OUTSIDE California/.test(core.chatSystemPrompt(HZ.packSources(S, 'outside'), { lang: 'en', hazard: 'outside' })), 'prompts: general help only without checked sources; outside California says so');
  ok(!/California Department of Insurance at 1-800/.test(core.chatSystemPrompt(HZ.packSources(S, 'flood'), { lang: 'en', hazard: 'flood' })) && /never send a flood policy dispute to the California Department of Insurance/.test(core.chatSystemPrompt(HZ.packSources(S, 'flood'), { lang: 'en', hazard: 'flood' })), 'prompts: flood never points an NFIP dispute to the state hotline');

  // finished answers: the guard on every pack, in both languages
  const MIX = { en: 'Ask your insurer in writing for the policy wording. Your insurer must acknowledge a claim within 15 days of notice. If you ask, your insurer must advance four months of living expenses. Smoke and ash damage must be investigated. The deductible is 15% of the dwelling limit. You have a right to 30% of your contents limit, up to $250,000.', es: 'Pida a su aseguradora por escrito el texto de la póliza. Su aseguradora debe acusar recibo dentro de los quince días siguientes al aviso. Tiene derecho a un adelanto de cuatro meses de gastos de vida. Los daños por humo y ceniza deben investigarse. El deducible es el 15 % del límite.' };
  for (const h of ALLHZ.slice(1)) for (const lang of ['en', 'es']) {
    const out = core.packAnswer(MIX[lang], h, lang, HZ.packSources(S, h), '');
    const gen = HZ.isGeneral(h);
    ok(!HZ.WILDFIRE_ONLY.test(out) && !/\d/.test(out.replace(/\b(911|988)\b/g, '')) && /(policy wording|texto de la póliza)/.test(out) && (!gen || out.startsWith(HZ.generalLead(h, lang))), 'answers: ' + h + ' ' + lang + ': wildfire facts and unknown numbers are dropped, general help kept' + (gen ? ', under the general line' : ''));
  }
  ok(core.packAnswer('Report damage as soon as possible [26]. CEA homeowners policies include the first $1,500 for emergency repairs [26]. You have 15 days.', 'earthquake', 'en', HZ.packSources(S, 'earthquake'), '') === 'Report damage as soon as possible [26]. CEA homeowners policies include the first $1,500 for emergency repairs [26].', 'answers: a sourced number stays; a number only inside a longer one ($1,500 is not 15) is dropped');
  ok(core.packAnswer('My insurer said 21 days. That is what they wrote.', 'storm', 'en', HZ.packSources(S, 'storm'), 'They told me 21 days.') === 'My insurer said 21 days. That is what they wrote.', 'answers: a number the person gave may be repeated back');
  ok(core.packAnswer('Your insurer must acknowledge a claim within 15 days of notice [10]. You can appeal to FEMA within 60 calendar days. The NFIP covers mudflow. Ask in writing.', 'wildfire', 'en', HZ.packSources(S, 'wildfire'), '') === 'Your insurer must acknowledge a claim within 15 days of notice [10]. Ask in writing.', 'answers: wildfire keeps its own rules and drops another disaster’s');
  ok(core.packAnswer('Some policies may cover spoiled food due to power outages [30]. Ask your insurer in writing.', 'storm', 'en', HZ.packSources(S, 'storm'), '') === 'Ask your insurer in writing.', 'answers: a cited sentence about a loss its source never names (food) is dropped');
  ok(core.packAnswer('Si la tubería se reventó, podría ser un reclamo de inundación [33]. Pregunte a su aseguradora por escrito.', 'flood', 'es', HZ.packSources(S, 'flood'), '') === 'Pregunte a su aseguradora por escrito.', 'answers: the same in Spanish (a burst pipe is not in the flood note)');
  ok(core.packAnswer('Es posible que su contrato de arrendamiento tenga una cláusula que cubra daños por inundaciones. Tome fotos.', 'flood', 'es', HZ.packSources(S, 'flood'), '') === 'Tome fotos.', 'answers: an uncited guess that a loss no note names is covered is dropped');
  ok(core.packAnswer('Tome fotos de la comida echada a perder [29]. También es útil llevar un diario [17].', 'storm', 'es', HZ.packSources(S, 'storm'), '') === 'Es útil llevar un diario [17].', 'answers: when the first sentence is dropped, the next does not open with "También"');
  const keep = 'Rain coming through a hole in the roof may be covered if strong winds caused the hole [30]. Was any food lost? You can ask your insurer whether spoiled food is covered.';
  ok(core.packAnswer(keep, 'storm', 'en', HZ.packSources(S, 'storm'), '') === keep, 'answers: a sourced loss, a question, and asking the insurer all stay');
  ok(/Never say what caused the damage/.test(core.letterSystemPrompt({ hazard: 'mudslide' })) && !/Never say what caused the damage/.test(core.letterSystemPrompt({})), 'letters: off the wildfire path, a letter never adds a cause the person did not state; wildfire unchanged');
  ok(HZ.generalOnly('You must file within 60 days. Keep receipts. Llame al 911 si hay peligro. Su póliza cubre esto. Tome fotos.') === 'Keep receipts. Llame al 911 si hay peligro. Tome fotos.', 'answers: general help drops deadlines, musts and coverage, keeps 911 and plain steps');

  // the server, every pack, both languages, streamed and not: what reaches the person
  const post = async (body) => { const r = await fetch(base + '/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); return r.headers.get('content-type').includes('event-stream') ? (await r.text()).split('\n\n').filter(Boolean).map((l) => JSON.parse(l.replace(/^data: /, ''))) : r.json(); };
  for (const h of ALLHZ.slice(1)) for (const lang of ['en', 'es']) {
    const j = await post({ mode: 'chat', lang, hazard: h, messages: [{ role: 'user', content: 'what now' }] });
    const ev = await post({ mode: 'chat', stream: true, lang, hazard: h, messages: [{ role: 'user', content: 'what now' }] });
    const shown = ev.map((e) => e.t || e.text || '').join(' ');
    const cites = (j.text.match(/\[(\d+)\]/g) || []).map((x) => x.slice(1, -1));
    ok(!HZ.WILDFIRE_ONLY.test(j.text + shown) && cites.every((c) => HZ.packSources(S, h)[c]) && j.action && j.action.arg !== 'smoke' && (!HZ.isGeneral(h) || (j.text.startsWith(HZ.generalLead(h, lang)) && !/\d/.test(j.text) && !/\d/.test(shown))), 'server: ' + h + ' ' + lang + ': the answer, and every streamed piece, has only the pack’s facts' + (HZ.isGeneral(h) ? ' (general help, no numbers)' : ''));
  }
  const wl = await post({ mode: 'chat', lang: 'en', messages: [{ role: 'user', content: 'LEAKTEST' }] });
  ok(!HZ.NOT_WILDFIRE.test(wl.text) && /15 days of notice/.test(wl.text), 'server: wildfire (no hazard sent, as before) drops a flood or earthquake rule and keeps its own');
  for (const h of ALLHZ) {
    const n = calls.length;
    await post({ mode: 'letter', lang: 'en', hazard: h, ask: 'Please send me a written update.', notes: '' });
    await post({ mode: 'sheet', lang: 'es', hazard: h, kind: 'visit', notes: 'Roof.' });
    await post({ mode: 'explain', lang: 'en', hazard: h, paste: 'We are offering $41,200.' });
    const sys = calls.slice(n).map((c) => c.sys).join('\n');
    ok(h === 'wildfire' ? /wildfire survivor/.test(sys) && /after a California wildfire/.test(sys) : sys.includes(HZ.PACKS[h].who) && sys.includes(HZ.PACKS[h].after) && !NO_WILDFIRE_WORD.test(sys) && !/smoke/i.test(sys), 'server: ' + h + ': the letter, sheet and message prompts name this disaster and nothing else');
  }

  // the Desk, as a first-time user: "What happened?" first, once, as taps
  p = await page({ hazard: null });
  ok((await p.locator('.opening h1').innerText()) === 'What happened?' && (await p.locator('.opening [data-hz]').allInnerTexts()).join('|') === 'A wildfire|An earthquake|Wind or a storm|A flood|A mudslide or debris flow|Something else|It happened outside California', 'question: the Desk first asks What happened?, with seven taps');
  const n0 = calls.length;
  await p.fill('#composerIn', 'my roof is gone'); await p.click('#send'); await p.waitForTimeout(300);
  ok(calls.length === n0 && /tap what happened/.test(await p.locator('#toast').innerText()) && (await p.inputValue('#composerIn')) === 'my roof is gone', 'question: typing first keeps the words and asks for the tap; nothing is sent');
  ok((await contrastScan(p)).every((x) => x.r >= 4.5), 'question: every text passes AA contrast');
  await p.locator('[data-hz="earthquake"]').click();
  ok((await p.locator('.opening h1').innerText()) === 'What’s happening with your insurer?' && (await p.locator('.hz-line span').innerText()) === 'An earthquake', 'question: then the usual opening, with the answer shown and a Change link');
  await p.click('#newChat'); await p.reload(); await p.waitForSelector('.opening h1');
  ok((await p.locator('.hz-line span').innerText()) === 'An earthquake' && await p.locator('[data-hz]').count() === 0, 'question: asked once; a new chat and a reload keep the answer');
  await p.locator('[data-hz-change]').click();
  ok(await p.locator('[data-hz]').count() === 7, 'question: Change asks it again');
  await p.locator('[data-hz="other"]').click();
  ok(/General help\. Rules depend on your policy\./.test(await p.locator('.opening').innerText()), 'question: Something else says it is general help');
  await p.locator('[data-hz-change]').click(); await p.locator('[data-hz="outside"]').click();
  ok(/The rules here are for California\. General help\. Rules depend on your policy\./.test(await p.locator('.opening').innerText()) && /not a formal legal notice/.test(await p.locator('.paperfine').textContent()), 'question: outside California says the rules are for California, and the paper says the letter is not a formal legal notice');
  await p.context().close();
  p = await page({ hazard: null, locale: 'es-MX' });
  ok((await p.locator('.opening h1').innerText()) === '¿Qué pasó?' && (await p.locator('.opening [data-hz]').allInnerTexts()).join('|') === 'Un incendio forestal|Un terremoto|Viento o una tormenta|Una inundación|Un deslizamiento de lodo o de escombros|Otra cosa|Pasó fuera de California', 'question in Spanish: ¿Qué pasó?, with the seven taps');
  await p.context().close();
  p = await page({ hazard: null }, '/app/#/start/letter');
  ok(await p.locator('[data-hz]').count() === 7 && await p.locator('.m-u').count() === 0, 'question: a Start link waits for the answer');
  await p.locator('[data-hz="flood"]').click(); await p.waitForSelector('.m-u');
  ok((await p.locator('.m-u').first().innerText()) === 'They pushed back on my claim', 'question: then the Start link goes on where it was going');
  await p.context().close();
  p = await page({ hazard: null }, '/app/#/steps');
  ok(await p.locator('#page').isHidden() && await p.locator('[data-hz]').count() === 7, 'question: the steps wait for the answer too');
  await p.locator('[data-hz="storm"]').click(); await p.waitForSelector('#page .stages');
  ok(/wind or storm claim/.test(await p.locator('#page .lead').innerText()), 'question: then the steps for that disaster open');
  await p.context().close();

  // every exchange, every disaster, both languages: chat, letter, their message, call, visit, steps, phone lines
  const urlsOf = (h) => new Set(Object.values(HZ.packSources(S, h)).map((s) => s.url));
  const extLinks = (q) => q.$$eval('#thread a[href^="http"], #page a[href^="http"], #paperwrap a[href^="http"]', (as) => as.map((a) => a.href));
  const pick = async (q, i = 0) => { await q.locator('.choices:not(.done) .choice').nth(i).click(); };
  for (const h of ALLHZ) for (const lang of ['en', 'es']) {
    const opt = lang === 'es' ? { hazard: h, locale: 'es-MX' } : { hazard: h };
    const urls = urlsOf(h), seen = [], links = [];
    const grab = async (q, sel) => { seen.push(await q.locator(sel).innerText()); links.push(...await extLinks(q)); };
    // chat
    let q = await page(opt);
    await send(q, 'what now'); await q.waitForFunction(() => document.querySelectorAll('.thread .m-a').length >= 1 && !document.body.classList.contains('busy'));
    await q.waitForTimeout(200); await grab(q, '#thread');
    const answer = await q.locator('.thread .m-a').first().innerText();
    // the letter, by tapping
    await q.click('#newChat'); await q.locator('.opening .choice[data-open="push"]').click(); await pick(q, 2); await pick(q, 0); await pick(q, 0);
    await q.waitForSelector('#composerIn[placeholder]'); await send(q, 'My adjuster has not answered for 7 weeks.');
    await q.waitForSelector('#letter p.subj', { state: 'attached' }); await q.waitForSelector('.choices:not(.done) .choice[data-v="another"]');
    await grab(q, '#thread'); seen.push(await q.locator('#letter').innerText(), await q.locator('#esCopy').innerText().catch(() => ''), await q.locator('.paperfine').textContent());
    const finish = (await q.locator('.thread .m-a').allInnerTexts()).slice(-2).join('\n'); // the letter note, and the people line when there is one
    // their message
    await q.click('#newChat'); await q.locator('.opening .choice[data-open="msg"]').click();
    await send(q, 'Dear Policyholder, after review we are offering $41,200 for repairs per the adjuster estimate. Please sign and return the enclosed release by December 15.');
    await q.waitForSelector('#explain', { state: 'visible' }); await grab(q, '#thread'); seen.push(await q.locator('#explain').innerText());
    await q.context().close();
    // the call and the visit
    for (const kind of ['call', 'visit']) {
      q = await page(opt, '/app/#/start/' + kind);
      await pick(q, 0); await pick(q, 0); if (kind === 'call') await pick(q, 0);
      await q.waitForSelector('#composerIn[placeholder]'); await send(q, 'The roof and the kitchen.');
      await q.waitForSelector('#sheetDoc', { state: 'visible' }); await grab(q, '#sheetDoc'); await grab(q, '#thread');
      await q.context().close();
    }
    // the steps and the phone lines
    q = await page(opt, '/app/#/steps'); await q.waitForSelector('#page .stages'); await grab(q, '#page');
    await q.goto(base + '/app/#/phones'); await q.waitForSelector('#page .lines'); await grab(q, '#page');
    const nums = await q.$$eval('#page a[href^="tel:"]', (a) => a.map((x) => x.textContent.trim()));
    ok(q.errs.length === 0, 'every exchange: ' + h + ' ' + lang + ': no page errors ' + q.errs.join('|'));
    await q.context().close();
    const all = seen.join('\n');
    const label = h + ' ' + lang + ': ';
    ok(links.length > 0 || HZ.isGeneral(h) ? links.every((u) => urls.has(u)) : false, 'every exchange: ' + label + 'every source link is in this disaster’s pack (' + links.length + ' links)');
    ok(nums.length >= 1 && nums.every((n) => notesOf(HZ.packSources(S, h)).includes(n)), 'every exchange: ' + label + 'every phone line is in this pack’s sources: ' + nums.join(', '));
    if (h === 'wildfire') {
      ok(!HZ.NOT_WILDFIRE.test(all) && /1-800-927-4357/.test(finish), 'every exchange: ' + label + 'no other disaster’s rule anywhere; the letter ends with the state hotline as before');
    } else {
      ok(!HZ.WILDFIRE_ONLY.test(all) && !NO_WILDFIRE_WORD.test(all), 'every exchange: ' + label + 'no wildfire rule, deadline, amount or smoke and ash line anywhere, and wildfire named only as the cause of a mudflow');
    }
    if (HZ.isGeneral(h)) {
      const lead = HZ.generalLead(h, lang);
      ok(answer.startsWith(lead) && !/\d/.test(answer) && nums.join() === '988' && !/1-800/.test(finish) && /(General guidance|Orientación general)/.test(all), 'every exchange: ' + label + 'general help only: the fixed line first, no numbers, no insurance phone line, steps marked general');
    }
    if (h === 'outside') ok(/(not a formal legal notice|no es un aviso legal formal)/.test(finish) && /(not a formal legal notice|no es un aviso legal formal)/.test(all), 'every exchange: ' + label + 'the letter says it is not a formal legal notice, in the chat and on the paper');
    if (h === 'flood') ok(/FEMA/.test(finish) && !/1-800-927-4357/.test(finish), 'every exchange: ' + label + 'a flood letter points to the FEMA appeal, not the state hotline');
  }

  // the basic letter (when the assistant is paused) names the right disaster, in both languages
  for (const h of ALLHZ) for (const lang of ['en', 'es']) {
    const q = await page(lang === 'es' ? { hazard: h, locale: 'es-MX' } : { hazard: h });
    await q.locator('.opening .choice[data-open="push"]').click(); await pick(q, 2); await pick(q, 0); await pick(q, 0);
    await q.waitForSelector('#composerIn[placeholder]');
    process.env.MOCK = 'quota'; await send(q, 'No answer for 7 weeks.');
    await q.locator('.choices:not(.done) .choice[data-v="basic"]').click(); delete process.env.MOCK;
    await q.waitForSelector('#letter p.subj', { state: 'attached' });
    const L = await q.evaluate(() => window.__desk.state().chat), W = { wildfire: 'California wildfire', earthquake: 'earthquake in California', storm: 'wind or a storm in California', flood: 'flood in California', mudslide: 'mudslide or debris flow in California', other: 'disaster in California', outside: 'damaged in a disaster.' }[h];
    const es = (L.letterEs || []).join(' ');
    ok(L.letter.includes(W) && (h === 'wildfire' || !NO_WILDFIRE_WORD.test(L.letter)) && (lang === 'en' || (h === 'wildfire' ? /incendio forestal/.test(es) : !/incendio/.test(es))), 'basic letter: ' + h + ' ' + lang + ': names this disaster, and no other');
    await q.context().close();
  }
}

// ---------- say it once (Dec 5): nobody types the same thing twice ----------
{
  const core = await import('../lib/core.js');
  const lastLetter = () => [...calls].reverse().find((c) => c.sys.startsWith('Write a short letter'));
  const sitQs = (q) => q.locator('.thread .m-a', { has: q.locator('.choice[data-v="denied"]') }).count();

  // a question is never posted twice, even when they type instead of tapping and the model asks for the buttons again
  let q = await page();
  await tap(q, 'They pushed back on my claim');
  await send(q, 'It is complicated'); await q.waitForSelector('.thread .m-a .tx:has-text("one small step")'); await q.waitForTimeout(200);
  ok(await sitQs(q) === 1 && await q.locator('.choices:not(.done) .choice[data-v="quiet"]').count() === 1, 'say it once: typing while a question is open keeps it open and never posts it again');
  await send(q, 'My insurer has not answered in 7 weeks');
  await q.waitForSelector('.choices:not(.done) .choice:has-text("I own it")');
  ok(await sitQs(q) === 1 && await q.locator('.choice[data-v="quiet"][aria-pressed="true"]').count() === 1, 'say it once: what they typed answers the open question (went quiet), so it is not asked again');
  await q.context().close();

  // facts typed across several messages all reach the letter; own or rent is read from their words
  q = await page();
  await send(q, 'I rent. On Oct 2 I emailed my adjuster for an update and got nothing.');
  await q.waitForSelector('.choices:not(.done) .choice:has-text("Something else, in my own words")');
  await send(q, 'I also called on Oct 20 and left a voicemail.'); await q.waitForSelector('.thread .m-a:last-child .tx'); await q.waitForTimeout(300);
  await send(q, 'They still have not replied as of Nov 18.'); await q.waitForTimeout(600);
  ok(await q.locator('.thread .m-a', { has: q.locator('.choice[data-v="denied"]') }).count() === 0 && await q.locator('.choice:has-text("I own it")').count() === 0, 'say it once: renting and what the insurer did are read from their words, not asked');
  ok(await q.locator('.thread .m-a', { has: q.locator('.choice[data-v="a1"]') }).count() === 1, 'say it once: the asks are posted once, however many messages they send');
  await q.locator('.choices:not(.done) .choice').first().click();
  await q.waitForSelector('#letter p.subj', { state: 'attached' });
  const L1 = lastLetter().userFull;
  ok(/Oct 2\b/.test(L1) && /Oct 20/.test(L1) && /Nov 18/.test(L1) && /HOME: rental home/.test(L1), 'say it once: facts from the first, second and third message all reach the letter');
  ok(!/In a few words, what happened/.test(await q.locator('.thread').innerText()), 'say it once: having told it, they are not asked "what happened" again');
  // a new fact after the letter goes into the letter
  await send(q, 'I also called them on Nov 25 and left a voicemail.');
  await q.waitForSelector('.thread .m-a .tx:has-text("changed lines")');
  ok(/Nov 25/.test([...calls].reverse().find((c) => c.sys.startsWith('You edit')).userFull), 'say it once: a fact typed after the letter is written goes into the letter');
  await q.context().close();

  // their own long history is their history, not an insurer message
  q = await page();
  const HIST = 'Here is my claim history so far. I filed my renters claim in August after the fire. I sent my inventory list on Sep 3. I emailed my adjuster on Sep 20 and again on Oct 2. I called on Oct 14 and left a voicemail. My adjuster said in September that someone would follow up, but nobody did. I have kept copies of every email I sent. On Oct 28 I wrote to the claims inbox asking who my adjuster is now. Dear adjuster, I wrote, please tell me where my claim stands. Sincerely, me. I still have no answer, and the hotel receipts keep piling up.';
  await send(q, HIST); await q.waitForSelector('.thread .m-a .note:has-text("claim history")');
  ok(await q.locator('.choice:has-text("Yes, explain it")').count() === 0, 'say it once: long history in their own voice is not mistaken for an insurer message');
  ok(/sent to the AI/.test(await q.locator('.thread .m-a .note').last().innerText()), 'say it once: it says plainly that the history goes to the AI and stays on the device');
  ok((await q.evaluate(() => window.__desk.state().chat.notes)).includes('Oct 14'), 'say it once: the history becomes their facts');
  await q.context().close();

  // long text is no longer cut at 1500 or 2000 characters; past the limit the start and the end are kept
  const long = 'Start of my history. ' + 'I emailed my adjuster again. '.repeat(160) + 'Latest: no reply as of Nov 18.';
  ok(long.length > 4000 && core.letterUserPrompt({ notes: long, ask: 'x' }).includes('Latest: no reply as of Nov 18.'), 'say it once: notes of ' + long.length + ' characters reach the letter whole');
  const huge = 'FIRST ' + 'more history here. '.repeat(600) + ' LAST';
  const ht = core.headTail(huge, core.NOTES_CHARS);
  ok(ht.length <= core.NOTES_CHARS && ht.startsWith('FIRST') && ht.endsWith('LAST') && ht.includes('[...]'), 'say it once: past the limit the first part and the most recent part are kept');
  // a dated recap sentence that mentions the earlier ask is history, not a second request
  const kept = core.scrubLetter('Dear Claims Team,\n\nOn October 2, I asked for a written update on my claim status and the next step.\n\nPlease send me a written update on my claim status and the next step.', 'Please send me a written update on my claim status and the next step.', 'Oct 2 asked update');
  ok(/On October 2, I asked/.test(kept), 'say it once: dated recap sentences survive the second-request check');

  // the Record reaches the letter, and the chat says so
  q = await page();
  await q.evaluate(() => { const s = JSON.parse(localStorage.getItem('ns-desk-v1') || '{}'); s.chats = s.chats || []; s.record = [{ id: 'r1', kind: 'letter', date: '2026-10-02', who: 'Your insurer', summary: 'Request for a written update on my claim' }, { id: 'r2', kind: 'call', date: '2026-10-20', who: 'Dana, adjuster', summary: 'Said she would call back' }]; localStorage.setItem('ns-desk-v1', JSON.stringify(s)); });
  await q.reload(); await q.waitForSelector('.opening h1');
  await toLetter(q);
  const L2 = lastLetter().userFull;
  ok(/<record>[\s\S]*2026-10-02[\s\S]*2026-10-20[\s\S]*Dana, adjuster[\s\S]*<\/record>/.test(L2), 'say it once: the dated Record entries reach the letter, oldest first');
  ok(/recaps the 2 dated entries in your Record\. They are sent to the AI/.test(await q.locator('.thread').innerText()), 'say it once: the chat says plainly that the Record goes to the AI');
  ok(/recap them right after the opening sentence, oldest first/.test(lastLetter().sys), 'say it once: the letter is told to recap dated attempts before its one ask');
  await q.context().close();

  // their own ask, in their own words, one per letter
  q = await page();
  await tap(q, 'They pushed back on my claim'); await tap(q, 'They went quiet'); await tap(q, 'I rent it');
  await tap(q, 'Something else, in my own words');
  await q.waitForSelector('#composerIn[placeholder="What you want them to do"]');
  ok(/does not check it against any rule/.test(await lastA(q).innerText()), 'own ask: it says plainly that their own ask is not checked against rules');
  await send(q, 'I want them to pay for my hotel for 3 nights and also send me the adjuster report');
  await q.waitForSelector('.choices:not(.done) .choice:has-text("send me the adjuster report")');
  ok(/One ask per letter/.test(await lastA(q).innerText()) && await q.locator('.choices:not(.done) .choice').count() === 2, 'own ask: two asks typed at once are split, and they pick one for this letter');
  ok(!/^(and|also) /i.test(await q.locator('.choices:not(.done) .choice').nth(1).innerText()), 'own ask: a split part does not start with "and" or "also"');
  await tap(q, 'pay for my hotel');
  await q.waitForSelector('.choices:not(.done) .choice:has-text("Use this")');
  ok(/as it will go in the letter:\s*Please pay for my hotel for 3 nights\./.test(await lastA(q).innerText()), 'own ask: the reworded sentence is shown before it is used');
  await tap(q, 'Use this');
  await q.waitForSelector('#composerIn[placeholder*="own words"]'); await send(q, 'We have been out of the unit since August.');
  await q.waitForSelector('#letter p.subj', { state: 'attached' });
  ok(/ASK: Please pay for my hotel for 3 nights\./.test(lastLetter().userFull) && (await q.evaluate(() => window.__desk.state().chat.letter)).includes('Please pay for my hotel for 3 nights.'), 'own ask: their words become one polite request in the letter');
  await tap(q, 'Write another letter');
  await q.waitForSelector('.choices:not(.done) .choice:has-text("send me the adjuster report")');
  ok(true, 'own ask: the ask they set aside comes back when they write another letter');
  ok((await q.evaluate(() => window.__desk.state().chat.notes)).includes('since August'), 'own ask: the next letter keeps their facts, so they are not asked again');
  await q.context().close();

  // a Spanish speaker's own ask becomes one English request; the numbers are theirs
  q = await page({ locale: 'es-MX' });
  await q.locator('.opening .choice[data-open="push"]').click();
  await q.locator('.choices:not(.done) .choice[data-v="quiet"]').click(); await q.locator('.choices:not(.done) .choice[data-v="rent"]').click();
  await q.locator('.choices:not(.done) .choice[data-v="own"]').click();
  await q.waitForSelector('#composerIn[placeholder="Lo que quiere que hagan"]');
  await send(q, 'Que paguen mi hotel por 3 noches');
  await q.waitForSelector('.choices:not(.done) .choice[data-v="yes"]');
  ok(/en inglés:\s*Please pay for my hotel for 3 nights\./.test(await lastA(q).innerText()) && /Lo que usted escribió: Que paguen mi hotel por 3 noches/.test(await lastA(q).innerText()), 'own ask, Spanish: the English sentence is shown with their own words before it is used');
  await q.locator('.choices:not(.done) .choice[data-v="yes"]').click();
  await q.locator('.choices:not(.done) .choice[data-v="skip"]').click();
  await q.waitForSelector('#letter p.subj', { state: 'attached' });
  const es = await q.evaluate(() => window.__desk.state().chat);
  ok(es.ownAskEn === 'Please pay for my hotel for 3 nights.' && es.letter.includes(es.ownAskEn) && calls.some((c) => c.sys.startsWith('You turn one request')), 'own ask, Spanish: put into one English request with their number, and that is the letter’s one ask');
  await q.context().close();

  // Dec 7: Sarah's case. A casual own ask is reworded into one clean sentence to "you", never "Please i'd like..."
  q = await page();
  await tap(q, 'They’re stalling or went quiet');
  ok(await q.locator('.choices:not(.done) .choice[data-v="denied"]').count() === 0 && await q.locator('.choices:not(.done) .choice:has-text("I own it")').count() === 1, 'stalling: from the first screen it goes straight to own or rent, no second question about what they did');
  await tap(q, 'I own it');
  await tap(q, 'Something else, in my own words');
  await send(q, 'i’d like for them to respond to my emails within 10 days');
  await q.waitForSelector('.choices:not(.done) .choice:has-text("Use this")');
  await tap(q, 'Use this'); await tap(q, 'Skip');
  await q.waitForSelector('#letter p.subj', { state: 'attached' });
  const kl = await q.evaluate(() => window.__desk.state().chat);
  ok(kl.sit === 'quiet' && kl.letter.includes('Please respond to my emails within 10 days.') && !/Please i|i’d like|i'd like|for them/i.test(kl.letter), 'own ask: Sarah’s kind of sentence becomes one clean request in the letter ' + JSON.stringify(kl.ownAskEn));
  ok(/Money Management International/.test(await lastA(q).innerText()) && /877-833-1742/.test(await lastA(q).innerText()) && /United Policyholders/.test(await lastA(q).innerText()), 'after a letter: United Policyholders and Money Management International are named as people who can help');
  await q.context().close();

  // B4: emails, phone numbers and claim numbers never reach the AI; the letter still has them
  calls.length = 0;
  q = await page();
  await tap(q, 'They’re stalling or went quiet'); await tap(q, 'I own it'); await tap(q, 'Send me a written status update');
  await q.waitForSelector('#composerIn[placeholder]');
  await send(q, 'My claim number is HO-77123. Reach me at sam.rivera@example.com or 626-555-0142. I have emailed my adjuster since October.');
  await q.waitForSelector('#letter p.subj', { state: 'attached' });
  const sent = calls.map((c) => c.sys + ' ' + c.userFull).join('\n');
  const pl = await q.evaluate(() => window.__desk.state().chat.letter);
  ok(calls.length > 0 && !/HO-77123|sam\.rivera@example\.com|626-555-0142/.test(sent) && /NSID-9\d{4}/.test(sent), 'privacy: the claim number, email and phone are swapped out before the AI sees them');
  ok(/HO-77123/.test(pl) && !/NSID-|HIDDEN-/.test(pl), 'privacy: the letter shows the real claim number again, and no stand-in is left');
  ok(!/HIDDEN-|NSID-/.test(await q.locator('#thread').innerText()), 'privacy: no stand-in shows in the chat');
  await q.context().close();

  // when the model cannot reword it, a plain backup rewording is shown and said to be one
  q = await page();
  await tap(q, 'They pushed back on my claim'); await tap(q, 'They went quiet'); await tap(q, 'I rent it');
  await tap(q, 'Something else, in my own words');
  await send(q, 'I want them to send their adjuster report MODELDOWN');
  await q.waitForSelector('.choices:not(.done) .choice:has-text("Use this")');
  ok(/Please send your adjuster report MODELDOWN\./.test(await lastA(q).innerText()) && /simple rewording of your own words/.test(await lastA(q).innerText()), 'own ask: without the model, a plain backup rewording to "you", said plainly');
  await tap(q, 'Change it');
  await q.waitForSelector('#composerIn[placeholder="What you want them to do"]');
  ok(true, 'own ask: Change it asks for the ask again');
  await q.context().close();

  // smoke: an ask for when their cleanup scope differs from the person’s own expert
  {
    const C = await (async () => { const pg = await page(); const c = await pg.evaluate(() => ({ en: window.NS_CONTENT.ASKS.smoke.map((a) => a[1]), es: window.NS_CONTENT.ASK_ES.smoke.a3, sub: window.NS_CONTENT.ASK_SUBJECT.smoke.a3, subEs: window.NS_CONTENT.ASK_SUBJECT_ES.smoke.a3 })); await pg.context().close(); return c; })();
    ok(C.en.length === 3 && /differs from my expert’s report/.test(C.en[2]) && /informe de mi experto/.test(C.es) && C.sub && C.subEs, 'smoke: a third ask, explain why your cleanup scope differs from my expert’s report, in English and Spanish');
  }

  // someone deep in a claim tells it once and reaches a letter without being asked again
  q = await page();
  await tap(q, 'I’m deep in a claim and stuck');
  await q.waitForSelector('#composerIn[placeholder^="What has happened so far"]');
  ok(/only need to say it once/.test(await lastA(q).innerText()) && /sent to the AI/.test(await lastA(q).innerText()), 'deep in a claim: asks for the story once, and says it goes to the AI');
  await send(q, HIST + ' I am a renter. Nobody has answered since Oct 14.');
  await q.waitForSelector('.choices:not(.done) .choice:has-text("Something else, in my own words")');
  ok(await q.locator('.choice:has-text("Yes, explain it")').count() === 0 && await q.locator('.choice[data-v="denied"]').count() === 0 && await q.locator('.choice:has-text("I own it")').count() === 0, 'deep in a claim: straight to the ask, no repeat questions');
  await q.locator('.choices:not(.done) .choice').first().click();
  await q.waitForSelector('#letter p.subj', { state: 'attached' });
  ok(/Oct 14/.test(lastLetter().userFull) && !/In a few words/.test(await q.locator('.thread').innerText()), 'deep in a claim: the story reaches the letter without being asked for again');
  ok(q.errs.length === 0, 'say it once: no page errors ' + q.errs.join(' '));
  await q.context().close();

  // at 375 px the fourth opening choice and the own-ask screen fit, with no sideways scroll
  q = await page(PHONE);
  ok(await q.evaluate(() => document.documentElement.scrollWidth <= 375), 'say it once: the opening fits at 375 px');
  ok(await q.evaluate(() => { const r = document.querySelector('.opening h1').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), 'say it once: at 375 px the opening question is in view on load, not scrolled past');
  await tap(q, 'They pushed back on my claim'); await tap(q, 'They went quiet'); await tap(q, 'I own it');
  await tap(q, 'Something else, in my own words'); await q.waitForTimeout(300);
  ok(await q.evaluate(() => document.documentElement.scrollWidth <= 375), 'say it once: the own-ask step fits at 375 px');
  await q.context().close();
}

// New chat while the AI is still answering: the answer stays with the chat that asked, never lands on the new one.
{
  const slow = (q, ms) => q.route('**/api/chat', async (r) => { await new Promise((z) => setTimeout(z, ms)); r.continue(); });
  const state = (q) => q.evaluate(() => { const s = window.__desk.state(); return { id: s.chat.id, msgs: s.chat.msgs.length, busy: document.body.classList.contains('busy'), chats: s.store.chats.map((c) => ({ id: c.id, step: c.step, msgs: c.msgs.map((m) => m.r) })) }; });
  let q = await page(); await slow(q, 1200);
  await tap(q, 'I’m deep in a claim and stuck');
  await send(q, 'We lost our house in January. The insurer paid part of the limit and has not answered since Oct 14.');
  const asked = (await state(q)).id;
  await q.waitForTimeout(200); await q.click('#newChat');
  let s = await state(q);
  ok(s.id !== asked && s.msgs === 0 && !s.busy && await q.locator('.opening').count() === 1, 'new chat while answering: a clean new chat at once, not waiting');
  await q.waitForTimeout(2500); s = await state(q);
  ok(s.msgs === 0 && await q.locator('.opening').count() === 1 && await q.locator('.thread .m-a').count() === 0, 'new chat while answering: the late answer does not land on the new chat');
  const old = s.chats.find((c) => c.id === asked);
  ok(old && old.msgs[old.msgs.length - 1] === 'a', 'new chat while answering: the answer is kept in the chat that asked');
  await q.click('#history a[href="#/c/' + asked + '"]'); await q.waitForTimeout(300);
  ok((await q.locator('.thread .m-a').count()) >= 2, 'new chat while answering: opening the first chat shows its answer');
  ok(q.errs.length === 0, 'new chat while answering: no page errors ' + q.errs.join(' '));
  await q.context().close();

  // the same while a letter is being written: the new chat stays empty, the first chat can write it again
  q = await page(); await slow(q, 1200);
  await tap(q, 'They pushed back on my claim'); await tap(q, 'They went quiet'); await tap(q, 'I own it');
  await q.locator('.choices:not(.done) .choice').first().click();
  await q.waitForSelector('.choices:not(.done) .choice:has-text("Skip")'); await tap(q, 'Skip');
  const writing = (await state(q)).id;
  await q.waitForTimeout(200); await q.click('#newChat'); await q.waitForTimeout(2500);
  s = await state(q);
  ok(s.msgs === 0 && !s.busy && !(await q.locator('#letter p.subj').count()), 'new chat while writing: no letter lands on the new chat');
  const w = s.chats.find((c) => c.id === writing);
  ok(w && w.step !== 'writing', 'new chat while writing: the first chat is not left stuck writing');
  ok(q.errs.length === 0, 'new chat while writing: no page errors ' + q.errs.join(' '));
  await q.context().close();

  // New chat from the Record page leaves the page and its address
  q = await page();
  await q.click('.side-links a:has-text("Record")'); await q.waitForTimeout(300); await q.click('#newChat'); await q.waitForTimeout(300);
  ok(await q.evaluate(() => location.hash === '' && document.getElementById('page').hidden), 'new chat from the Record page: the page closes and its address goes');
  await q.context().close();
}

// Smoke pick (Dec 7): a wildfire message about smoke, ash, soot, lead, asbestos or testing gets the smoke asks when the
// model picked low or other; a denied or quiet pick is never changed. "Pick a different ask" keeps the asks it was read
// as first, then one quiet choice leads to the other situations, each with its own asks.
{
  const core = await import('../lib/core.js');
  const SMOKE_EN = 'Dear Policyholder, We have completed our review of the smoke damage to your home. We are offering $3,800 for professional cleaning of the interior. Lead and asbestos testing is not covered and will not be paid. Please let us know if you accept this settlement.';
  const SMOKE_ES = 'Estimado asegurado: Hemos revisado los daños por humo en su vivienda. Le ofrecemos $3,800 por la limpieza profesional del interior. Las pruebas de plomo y asbesto no están cubiertas y no se pagarán. Por favor, avísenos si acepta este acuerdo.';
  const DEMO = 'Dear Policyholder, We have completed our review of your claim. Our estimate of covered damage is $42,300. Damage to the underground water lines is not included because it was not visible at the time of our inspection. Please let us know if you accept this settlement.';
  const sp = (sit, msg, hz) => { const r = core.smokePick(sit, 'a1', msg, hz || 'wildfire'); return r.sit + ' ' + r.ask; };
  ok(sp('low', SMOKE_EN) === 'smoke a2' && sp('other', SMOKE_EN) === 'smoke a2', 'smoke pick: a low or other pick on a smoke message with testing becomes "Will you pay for testing?"');
  ok(sp('low', SMOKE_ES) === 'smoke a2', 'smoke pick: the same message in Spanish (humo, plomo, asbesto, pruebas) gets the same ask');
  ok(sp('denied', SMOKE_EN) === 'denied a1' && sp('quiet', SMOKE_EN) === 'quiet a1' && sp('denied', SMOKE_ES) === 'denied a1', 'smoke pick: a denied or quiet pick is never changed');
  ok(sp('low', SMOKE_EN, 'earthquake') === 'low a1' && sp('other', SMOKE_ES, 'flood') === 'other a1', 'smoke pick: off wildfire claims nothing changes (no smoke asks there)');
  ok(sp('low', DEMO) === 'low a1' && !core.aboutSmoke(DEMO), 'smoke pick: the $42,300 water lines demo message is not about smoke and keeps its pick');
  ok(sp('low', 'We are offering $41,200 for the dwelling, including new smoke detectors and alarms in every room.') === 'low a1', 'smoke pick: smoke detectors and alarms in an offer do not count');
  ok(sp('low', 'Our offer of $96,000 includes debris and ash removal from the lot.') === 'low a1', 'smoke pick: ash alone (debris removal on a burned lot) does not count');
  ok(sp('other', 'Your lead adjuster will call you about the $5,000 advance.') === 'other a1' && sp('low', 'Our offer is $9,000. Roof damage may lead to further testing of the framing.') === 'low a1', 'smoke pick: "lead adjuster" or "may lead to further testing" does not count');
  ok(sp('low', 'We offer $1,200 for cleaning. Lead testing is excluded.') === 'smoke a2' && sp('other', 'No cubrimos las pruebas de plomo.') === 'smoke a2', 'smoke pick: lead testing counts, in English and Spanish');
  ok(sp('low', 'We will pay $2,000 for ash cleanup. We will not pay for sampling.') === 'smoke a2' && sp('low', 'Ofrecemos $2,000. No pagaremos el análisis de la ceniza.') === 'smoke a2', 'smoke pick: ash with testing counts, in English and Spanish');
  ok(sp('low', 'We offer $3,800 for soot cleaning of the kitchen.') === 'smoke a1' && sp('other', 'Hay hollín en las paredes de la cocina.') === 'smoke a1', 'smoke pick: smoke or soot without testing gets "how they will investigate"');
  ok(sp('low', 'We reviewed your industrial hygienist’s report. Our cleanup scope of $3,800 stands.') === 'smoke a3' && sp('other', 'Revisamos el informe de su higienista y nuestro alcance no cambia.') === 'smoke a3', 'smoke pick: their scope against the person’s own expert’s report gets the expert ask');
  const ex = (b) => fetch(base + '/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({ mode: 'explain' }, b)) }).then((r) => r.json());
  let r = await ex({ paste: SMOKE_EN });
  ok(r.sit === 'smoke' && r.ask === 'a2' && /\$3,800/.test(r.text), 'explain: the model’s low a1 on the $3,800 smoke message is moved to smoke a2 on the server');
  r = await ex({ paste: SMOKE_ES, lang: 'es' });
  ok(r.sit === 'smoke' && r.ask === 'a2', 'explain: the Spanish smoke message, read in Spanish, gets smoke a2');
  r = await ex({ paste: SMOKE_EN + ' SMOKEOTHER' });
  ok(r.sit === 'smoke' && r.ask === 'a2', 'explain: an "other" pick on the smoke message is moved too (before the offer fallback)');
  r = await ex({ paste: SMOKE_EN + ' SMOKEDENIED' }); const r2 = await ex({ paste: SMOKE_EN + ' SMOKEQUIET' });
  ok(r.sit === 'denied' && r.ask === 'a1' && r2.sit === 'quiet' && r2.ask === 'a1', 'explain: the model’s denied or quiet pick on a smoke message stays');
  r = await ex({ paste: SMOKE_EN, hazard: 'earthquake' });
  ok(r.sit === 'low' && r.ask === 'a1', 'explain: on an earthquake claim the same message keeps the model’s pick');
  r = await ex({ paste: DEMO });
  ok(r.sit === 'low' && r.ask === 'a1', 'explain: the demo message still gets low a1');

  // the Desk: the smoke message suggests the testing ask
  let p = await page();
  await tap(p, 'I got a message from them'); await send(p, SMOKE_EN);
  await p.waitForSelector('.choices:not(.done) .choice:has-text("suggested")');
  ok((await p.locator('.choices:not(.done) .choice').first().innerText()).includes('Will you pay for testing?'), 'Desk: the $3,800 smoke message suggests "Will you pay for testing?"');
  await p.context().close();

  // the demo path is the same: suggested line by line ask, I own it, the same subject and ask
  p = await page();
  await tap(p, 'I got a message from them'); await send(p, DEMO);
  await p.waitForSelector('.choices:not(.done) .choice:has-text("suggested")');
  ok((await p.locator('.choices:not(.done) .choice').allInnerTexts()).map((t) => t.split('\n')[0]).join('|') === 'Show how the number was figured, line by linesuggested|Pick a different ask', 'demo path: the same two choices after the explanation');
  await tap(p, 'suggested'); await tap(p, 'I own it');
  await p.waitForSelector('#letter p.subj', { state: 'attached' });
  const dl = await p.locator('#letter').innerText();
  ok(/Request for a line-by-line explanation of the settlement offer/.test(dl) && dl.includes('Please explain in writing how you calculated the offer, line by line, and what it does not include.'), 'demo path: the same subject and ask in the letter');
  await p.context().close();

  // English picker on a computer: the current asks first, one quiet choice, the other situations, their asks, the letter
  p = await page();
  await tap(p, 'I got a message from them'); await send(p, DEMO);
  await p.waitForSelector('.choices:not(.done) .choice:has-text("suggested")');
  await tap(p, 'Pick a different ask');
  let ch = p.locator('.choices:not(.done) .choice');
  let labels = (await ch.allInnerTexts()).map((t) => t.split('\n')[0]);
  ok(labels.slice(0, 3).join('|') === 'Show how the number was figured, line by line|Review my own contractor’s estimate|Confirm my policy limits' && labels[labels.length - 1] === 'Their message is about something else' && labels.length === 5, 'picker: the asks it was read as come first, then own words, then one quiet choice');
  ok(await ch.last().evaluate((b) => b.classList.contains('quiet') && getComputedStyle(b).textDecorationLine.includes('underline') && getComputedStyle(b).borderTopColor === 'rgba(0, 0, 0, 0)'), 'picker: the extra choice is quiet, an underlined line with no box');
  ok(Math.round(await ch.last().evaluate((b) => b.getBoundingClientRect().height)) >= 44, 'picker: the quiet choice is still a 44 px target');
  await tap(p, 'Their message is about something else');
  labels = await p.locator('.choices:not(.done) .choice').allInnerTexts();
  ok(/mostly about/.test(await lastA(p).innerText()) && labels.join('|') === 'The insurer said no|The insurer went quiet|Smoke or ash in a standing home|Something else', 'picker: one short question with the other situations, not the one it was read as');
  await tap(p, 'Smoke or ash in a standing home');
  labels = (await p.locator('.choices:not(.done) .choice').allInnerTexts()).map((t) => t.split('\n')[0]);
  ok(labels.slice(0, 3).join('|') === 'Explain in writing how you will investigate|Will you pay for testing?|Explain why their cleanup plan differs from my expert’s' && labels[labels.length - 1] === 'Their message is about something else', 'picker: the situation tapped shows its own asks, with the way back on');
  await tap(p, 'Will you pay for testing?'); await tap(p, 'I own it');
  await p.waitForSelector('#letter p.subj', { state: 'attached' });
  const sl = await p.locator('#letter').innerText();
  ok(/Request to confirm payment for smoke and ash testing/.test(sl) && sl.includes('Please confirm in writing whether you will pay for testing of my home by a qualified professional'), 'picker: the letter carries the smoke ask and its subject');
  ok((await p.evaluate(() => window.__desk.state().chat.sit)) === 'smoke', 'picker: the chat now counts as smoke');
  ok(p.errs.length === 0, 'picker: no page errors ' + p.errs.join(' '));
  await p.context().close();

  // Spanish picker on a phone: the smoke message, then the same two taps back to the offer asks, no sideways scroll
  p = await page(Object.assign({ locale: 'es-MX' }, PHONE));
  await tap(p, 'Recibí un mensaje de ellos'); await send(p, SMOKE_ES);
  await p.waitForSelector('.choices:not(.done) .choice:has-text("sugerido")');
  ok((await p.locator('.choices:not(.done) .choice').first().innerText()).startsWith('¿Pagarán las pruebas?'), 'Desk, Spanish: the smoke message suggests "¿Pagarán las pruebas?"');
  await tap(p, 'Elegir otro pedido');
  labels = (await p.locator('.choices:not(.done) .choice').allInnerTexts()).map((t) => t.split('\n')[0]);
  ok(labels[0] === 'Explicar por escrito cómo investigarán' && labels[labels.length - 1] === 'El mensaje trata de otra cosa', 'picker, Spanish: the asks first, the quiet choice last');
  await tap(p, 'El mensaje trata de otra cosa');
  labels = await p.locator('.choices:not(.done) .choice').allInnerTexts();
  ok(/De qué trata sobre todo su mensaje/.test(await lastA(p).innerText()) && labels.join('|') === 'La aseguradora dijo que no|La oferta parece baja|La aseguradora dejó de responder|Otra cosa', 'picker, Spanish: the other situations in Spanish');
  await tap(p, 'La oferta parece baja');
  ok((await p.locator('.choices:not(.done) .choice').allInnerTexts()).some((t) => t.startsWith('Mostrar cómo se calculó la cifra')), 'picker, Spanish: the offer asks in Spanish');
  await tap(p, 'Mostrar cómo se calculó la cifra'); await tap(p, 'Es mía');
  await p.waitForSelector('#letter p.subj', { state: 'attached' });
  ok(/Request for a line-by-line explanation of the settlement offer/.test(await p.locator('#letter').innerText()), 'picker, Spanish: the letter carries the offer ask');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'picker, Spanish: no sideways scroll at 375');
  ok(p.errs.length === 0, 'picker, Spanish: no page errors ' + p.errs.join(' '));
  await p.context().close();

  // off wildfire there is no smoke situation to move to
  p = await page({ hazard: 'earthquake' });
  await tap(p, 'I got a message from them'); await send(p, DEMO);
  await p.waitForSelector('.choices:not(.done) .choice:has-text("suggested")');
  await tap(p, 'Pick a different ask'); await tap(p, 'Their message is about something else');
  labels = await p.locator('.choices:not(.done) .choice').allInnerTexts();
  ok(!labels.some((t) => /Smoke/.test(t)) && labels.length === 3, 'picker: on an earthquake claim the smoke situation is not offered');
  await p.context().close();

  // copy stays plain: no dashes in the new lines
  const src = fs.readFileSync(new URL('../public/desk.js', import.meta.url), 'utf8');
  const lines = (src.match(/moreSitsQ?: '[^']*'/g) || []);
  ok(lines.length === 4 && lines.every((l) => !/[–—]| - /.test(l)), 'picker: the new lines in both languages have no dashes');
}

await browser.close(); server.close();
console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
