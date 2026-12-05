// Replays a made-up stonewalled renter, deep in a claim, against a deployed preview with the real model:
//   node dev/say-once-run.mjs https://fix-say-it-once.next-step-2fg.pages.dev docs/real-ai/say-once-run.md
// Every detail is invented. It counts how often each question is posted, checks that facts from later messages and
// the Record reach the letter, and writes the whole chat and both letters to a markdown file to read in full.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire((process.env.PLAYWRIGHT_DIR || new URL('../', import.meta.url).pathname).replace(/\/?$/, '/') + 'x.js');
const { chromium } = require('playwright');
const base = process.argv[2], out = process.argv[3] || 'docs/real-ai/say-once-run.md';
const shots = out.replace(/\.md$/, ''); fs.mkdirSync(shots, { recursive: true });
const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }));
let fails = 0; const lines = []; const ok = (c, m) => { if (!c) fails++; const l = (c ? 'ok   ' : 'FAIL ') + m; console.log(l); lines.push('- ' + l); };

const STORY = 'I rent a two bedroom unit and filed a renters claim on Aug 12 after the fire, for my belongings and for hotel costs. ' +
  'I sent my contents inventory on Aug 30. I emailed my adjuster on Sep 3 and again on Sep 20 asking for a status update. ' +
  'I called on Oct 6 and left a voicemail. On Oct 21 I emailed the general claims inbox. ' +
  'My adjuster wrote back on Oct 23 saying the file was still under review, and I have heard nothing since. ' +
  'I have been paying for a hotel the whole time and I am not getting anywhere.';
const LATER = 'Also, on Nov 10 I sent my hotel receipts again by email.';

async function run(label, { own, record }) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, bypassCSP: true });
  if (record) await ctx.addInitScript((r) => { if (!localStorage.getItem('ns-desk-v1')) localStorage.setItem('ns-desk-v1', JSON.stringify({ chats: [], cur: null, record: r, hazard: 'wildfire' })); }, record);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  const t0 = Date.now();
  await p.goto(base + '/app/'); await p.waitForSelector('.opening h1');
  const hz = p.locator('[data-hz="wildfire"]'); if (await hz.count()) { await hz.click(); await p.waitForSelector('.opening .choice[data-open]'); }
  await p.locator('.opening .choice[data-open="deep"]').click();
  await p.fill('#composerIn', STORY); await p.click('#send');
  // the live chat answers, then the next question (or the asks) comes up
  await p.waitForSelector('.choices:not(.done) .choice', { timeout: 90000 });
  await p.waitForFunction(() => !document.body.classList.contains('busy'), null, { timeout: 90000 });
  await p.fill('#composerIn', LATER); await p.click('#send');
  await p.waitForFunction(() => !document.body.classList.contains('busy'), null, { timeout: 90000 }); await p.waitForTimeout(800);
  // answer whatever is still open, in the order it was asked
  for (let i = 0; i < 6; i++) {
    if (await p.locator('#letter p.subj').count()) break;
    const open = p.locator('.choices:not(.done) .choice');
    if (!(await open.count())) { await p.waitForTimeout(1500); continue; }
    const key = await open.first().getAttribute('data-key');
    if (key === 'role') await open.filter({ hasText: 'I rent it' }).click();
    else if (key === 'sit') await open.filter({ hasText: 'went quiet' }).click();
    else if (key === 'ask' && own) {
      await open.filter({ hasText: 'in my own words' }).click();
      await p.fill('#composerIn', own); await p.click('#send'); await p.waitForTimeout(600);
      const pick = p.locator('.choices:not(.done)[class] .choice[data-key="ownPick"]'); if (await pick.count()) await pick.first().click();
    } else if (key === 'ask') await open.first().click();
    else if (key === 'notes') await open.first().click();
    else break;
    await p.waitForTimeout(700);
  }
  await p.waitForSelector('#letter p.subj', { state: 'attached', timeout: 120000 }); await p.waitForTimeout(1500);
  const secs = Math.round((Date.now() - t0) / 1000);
  const st = await p.evaluate(() => window.__desk.state().chat);
  const posted = {}; st.msgs.forEach((m) => { if (m.ch && m.ch.key) posted[m.ch.key] = (posted[m.ch.key] || 0) + 1; });
  const thread = await p.locator('.thread').innerText();
  await p.screenshot({ path: shots + '/' + label + '-1440.png' });
  const L = st.letter;
  ok(Object.keys(posted).filter((k) => ['sit', 'role', 'ask', 'notes', 'story', 'isPaste'].includes(k)).every((k) => posted[k] === 1), label + ': every question posted at most once ' + JSON.stringify(posted));
  ok(!posted.isPaste, label + ': their history was not taken for an insurer message');
  ok(!posted.role && !posted.notes, label + ': not asked to own or rent, or what happened, after saying it');
  ok(/Nov(ember)? 10/.test(L), label + ': the fact from the later message (Nov 10) is in the letter');
  const dated = (L.match(/\b(Aug(ust)?|Sep(tember)?|Oct(ober)?|Nov(ember)?) \d{1,2}\b/g) || []);
  ok(dated.length >= 4, label + ': the letter recaps dated attempts (' + dated.length + ' dates: ' + dated.join(', ') + ')');
  const pleases = L.split(/\n{2,}/).filter((x) => /\bplease\b/i.test(x) && !/within 15 calendar days/i.test(x));
  ok(pleases.length === 1, label + ': one ask (' + pleases.length + ' request paragraph)');
  ok(!/check this number|number removed/.test(L), label + ': no invented number was caught and blanked');
  if (record) ok(/Nov(ember)? 14/.test(L), label + ': the Record entry (Nov 14 call) is recapped');
  ok(errs.length === 0, label + ': no page errors ' + errs.join(' | '));
  lines.push('', '### ' + label + ' (' + secs + ' s from the Desk to the letter)', '', '**Chat**', '', '```', thread, '```', '', '**Letter**', '', '```', L, '```', '');
  await ctx.close();
}

lines.push('# Say it once: real-model replay', '', 'Preview: ' + base + ', ' + new Date().toISOString().slice(0, 16) + '. A made-up renter whose insurer is stonewalling. Every detail is invented.', '');
await run('fixed-ask', {});
await run('own-ask-and-record', { own: 'Give me a date by which you will decide my contents claim', record: [{ id: 'r1', kind: 'call', date: '2026-11-14', who: 'Claims desk', summary: 'Said the file is with a supervisor' }] });
fs.writeFileSync(out, lines.join('\n') + '\n');
await browser.close();
console.log(fails ? fails + ' FAILED' : 'ALL PASSED', '->', out); process.exit(fails ? 1 : 0);
