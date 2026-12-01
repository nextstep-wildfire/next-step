// Makes public/og.png (1200 x 630), the picture a link shows when it is shared: the landing page's own first screen,
// the finished street from the hero film with the real headline, the big line and the honesty line under it.
// Run again if the headline or the film changes:  node dev/og-image.mjs   (needs python3 with Pillow, to fit the PNG under 300 KB)
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { server } from './dev-server.js';
const require = createRequire(new URL('../', import.meta.url).pathname + 'x.js');
const { chromium } = require('playwright');
await new Promise((r) => server.listen(8797, r));
const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }));
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
await page.goto('http://localhost:8797/');
await page.evaluate(async () => {
  await document.fonts.ready; await new Promise((r) => { const i = document.querySelector('img.film'); if (i.complete) r(); else i.onload = r; });
  // a picture, not a page: no links to click, no button
  document.querySelectorAll('.topnav').forEach((e) => { e.style.visibility = 'hidden'; }); document.querySelector('.cta').style.display = 'none';
});
const out = new URL('../public/og.png', import.meta.url).pathname;
await page.screenshot({ path: out, clip: { x: 0, y: 0, width: 1200, height: 630 } });
await browser.close(); server.close();
execFileSync('python3', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").quantize(256,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.FLOYDSTEINBERG).save(sys.argv[1],optimize=True)', out]);
