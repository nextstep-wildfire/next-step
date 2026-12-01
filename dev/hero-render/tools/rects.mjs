// Text boxes of the page as fractions of the film, for contrast.py. node tools/rects.mjs > out/rects.json   (serve.mjs must run on 8793)
import { createRequire } from 'node:module';
const { chromium } = createRequire(new URL('../../../x.js', import.meta.url))('playwright');
const b = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' })); const out = {};
for (const [w, h, kind] of [[1440,900,'land'],[1920,1080,'land'],[1280,720,'land'],[1000,750,'land'],[768,1024,'land'],[375,812,'port'],[375,667,'port'],[412,915,'port'],[320,640,'port'],[844,390,'land'],[360,740,'port']]) {
  for (const lang of ['en','es']) {
  const p = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }); await p.goto('http://127.0.0.1:8793/dev/concepts-3d/hero3.html' + (lang === 'es' ? '?lang=es' : '')); await p.evaluate(() => document.fonts.ready);
  out[`${w}x${h}-${lang}`] = { kind: await p.evaluate(() => { const i = document.querySelector('img.film'); return i.currentSrc.includes('phone') ? 'port' : 'land'; }), rects: await p.evaluate(() => {
    const im = document.querySelector('img.film'), R = im.getBoundingClientRect(), pos = getComputedStyle(im).objectPosition.split(' ').map((v) => parseFloat(v) / 100), port = im.currentSrc.includes('phone'), ar = port ? 9 / 16 : 16 / 9;
    const fw = Math.max(R.width, R.height * ar), fh = fw / ar, ox = (R.width - fw) * pos[0] + R.left, oy = (R.height - fh) * pos[1] + R.top, o = {};
    for (const [k, s] of [['brand','.brand'],['nav','.nav'],['h1','h1'],['lede','.lede']]) { const e = document.querySelector(s); if (!e || !e.offsetWidth) continue; const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(); o[k] = [(r.left - ox) / fw, (r.top - oy) / fh, (r.right - ox) / fw, (r.bottom - oy) / fh, parseFloat(getComputedStyle(e).fontSize), fw]; }
    return o; }) };
  await p.close(); if (lang === 'en' && !process.argv.includes('--es')) break; }
}
console.log(JSON.stringify(out)); await b.close();
