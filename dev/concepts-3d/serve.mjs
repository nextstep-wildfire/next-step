// Local only: serves the repo folder with byte ranges so video can seek. node serve.mjs 8793
import { createServer } from 'node:http'; import { createReadStream, statSync } from 'node:fs'; import { join, normalize, extname } from 'node:path'; import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../', import.meta.url)), T = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.mp4':'video/mp4', '.jpg':'image/jpeg', '.png':'image/png', '.woff2':'font/woff2', '.svg':'image/svg+xml' };
createServer((q, r) => {
  const p = normalize(join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)));
  let s; try { if (!p.startsWith(root)) throw 0; s = statSync(p); if (!s.isFile()) throw 0; } catch { r.writeHead(404); return r.end('not found'); }
  const h = { 'content-type': T[extname(p)] || 'application/octet-stream', 'accept-ranges': 'bytes', 'cache-control': 'no-store' }, m = /bytes=(\d*)-(\d*)/.exec(q.headers.range || '');
  if (m) { const a = m[1] ? +m[1] : s.size - +m[2], b = m[1] && m[2] ? Math.min(+m[2], s.size - 1) : s.size - 1; r.writeHead(206, { ...h, 'content-range': `bytes ${a}-${b}/${s.size}`, 'content-length': b - a + 1 }); return createReadStream(p, { start: a, end: b }).pipe(r); }
  r.writeHead(200, { ...h, 'content-length': s.size }); createReadStream(p).pipe(r);
}).listen(+process.argv[2] || 8793, '127.0.0.1');
