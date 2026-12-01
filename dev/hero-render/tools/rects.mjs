// Text boxes of the real landing page (public/index.html) as fractions of the film, for contrast.py.
// node tools/rects.mjs [--es] > rects.json   (starts its own copy of the local server)
import { createRequire } from 'node:module';
import { server } from '../../dev-server.js';
const { chromium } = createRequire(new URL('../../../x.js', import.meta.url))('playwright');
await new Promise((r) => server.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${server.address().port}/`;
const b = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' })); const out = {};
for (const [w, h] of [[1440,900],[1920,1080],[1280,720],[1000,750],[768,1024],[375,812],[375,667],[412,915],[320,640],[844,390],[360,740]]) {
  for (const lang of ['en','es']) {
  const p = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }); await p.goto(base + '?lang=' + lang); await p.evaluate(() => document.fonts.ready);
  out[`${w}x${h}-${lang}`] = { kind: await p.evaluate(() => { const i = document.querySelector('img.film'); return i.currentSrc.includes('phone') ? 'port' : 'land'; }), rects: await p.evaluate(() => {
    const im = document.querySelector('img.film'), R = im.getBoundingClientRect(), pos = getComputedStyle(im).objectPosition.split(' ').map((v) => parseFloat(v) / 100), port = im.currentSrc.includes('phone'), ar = port ? 9 / 16 : 16 / 9;
    const fw = Math.max(R.width, R.height * ar), fh = fw / ar, ox = (R.width - fw) * pos[0] + R.left, oy = (R.height - fh) * pos[1] + R.top, o = {};
    // every white word on the film: the name, the header links and icon, the headline, the big line and the Demo button's word
    for (const [k, s] of [['brand','.hero .brand'],['nav','.hero .topnav'],['h1','.hero h1'],['lede','.hero .lede-big'],['honest','.hero .honest'],['demo','#watchBtn']]) { const e = document.querySelector(s); if (!e || !e.offsetWidth) continue; const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(); o[k] = [(r.left - ox) / fw, (r.top - oy) / fh, (r.right - ox) / fw, (r.bottom - oy) / fh, parseFloat(getComputedStyle(e).fontSize), fw]; }
    return o; }) };
  // the melt lies over the film: no word may reach into it, or the film alone would not be what is behind the word
  const gap = await p.evaluate(() => { const h = document.querySelector('.hero').getBoundingClientRect(); return h.bottom - parseFloat(getComputedStyle(document.querySelector('.hero'), '::after').height) - document.querySelector('.hero .honest').getBoundingClientRect().bottom; });
  if (gap < 0) { console.error(`${w}x${h} ${lang}: the words reach ${-gap} px into the melt`); process.exitCode = 1; }
  await p.close(); if (lang === 'en' && !process.argv.includes('--es')) break; }
}
console.log(JSON.stringify(out)); await b.close(); server.close();
