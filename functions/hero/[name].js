// Cloudflare Pages Function: GET /hero/<file>, the hero film and its stills.
// Pages serves static files whole and ignores Range, and Safari will not play a video unless the server answers
// byte ranges with 206. So this reads the same static file and answers the range itself. Nothing else changes.
const HEADERS = { 'cache-control': 'public, max-age=86400', 'x-content-type-options': 'nosniff', 'accept-ranges': 'bytes' };

export function parseRange(h, size) {
  const m = /^bytes=(\d*)-(\d*)$/.exec((h || '').trim());
  if (!m || (m[1] === '' && m[2] === '')) return null;
  let a, z;
  if (m[1] === '') { a = Math.max(0, size - Number(m[2])); z = size - 1; }
  else { a = Number(m[1]); z = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1); }
  return a > z || a >= size ? 'bad' : [a, z];
}

export async function onRequest({ request, env }) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405, headers: { allow: 'GET, HEAD' } });
  const res = await answer(request, env);
  return request.method === 'HEAD' ? new Response(null, { status: res.status, headers: res.headers }) : res;
}

async function answer(request, env) {
  const asset = await env.ASSETS.fetch(new Request(request.url));
  if (!asset.ok) return asset;
  const head = new Headers(HEADERS); head.set('content-type', asset.headers.get('content-type') || 'application/octet-stream');
  const range = request.headers.get('range');
  if (!range) { head.set('content-length', asset.headers.get('content-length') || ''); if (!head.get('content-length')) head.delete('content-length'); return new Response(asset.body, { status: 200, headers: head }); }
  const buf = await asset.arrayBuffer(), r = parseRange(range, buf.byteLength);
  if (r === 'bad') { head.set('content-range', 'bytes */' + buf.byteLength); return new Response(null, { status: 416, headers: head }); }
  if (!r) { head.set('content-length', String(buf.byteLength)); return new Response(buf, { status: 200, headers: head }); }
  head.set('content-range', `bytes ${r[0]}-${r[1]}/${buf.byteLength}`); head.set('content-length', String(r[1] - r[0] + 1));
  return new Response(new Uint8Array(buf, r[0], r[1] - r[0] + 1), { status: 206, headers: head });
}
