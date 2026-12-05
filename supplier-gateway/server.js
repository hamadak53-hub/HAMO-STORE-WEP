import http from 'node:http';

const PORT = Number(process.env.PORT || 10000);
const BASE_URL = (process.env.SMMFEDEX_BASE_URL || 'https://smmfedex-store.botzaro.com/api/v1').replace(/\/$/, '');
const API_KEY = process.env.SMMFEDEX_API_KEY || '';
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || 'https://hamo-store-preview.onrender.com';

function send(res, status, body, origin) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': origin || ALLOWED_ORIGIN,
    'Vary': 'Origin'
  });
  res.end(JSON.stringify(body));
}

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin || '';
  if (origin && origin !== ALLOWED_ORIGIN) return send(res, 403, { error: 'Origin not allowed' }, ALLOWED_ORIGIN);
  res.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGIN);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  if (req.method !== 'GET') return send(res, 405, { error: 'Method not allowed' });
  let pathname = new URL(req.url || '/', 'http://localhost').pathname;
  while (pathname.length > 1 && pathname.endsWith('/')) pathname = pathname.slice(0, -1);
  if (pathname === '/' || pathname === '/health') return send(res, 200, { ok: true, service: 'HAMO STORE API', providerConfigured: Boolean(API_KEY) });
  if (!API_KEY) return send(res, 503, { error: 'Supplier API key is not configured' });
  const match = pathname.match(/^\/(balance|services|orders\/([A-Za-z0-9_-]+))$/);
  if (!match) return send(res, 404, { error: 'Not found' });
  try {
    const upstream = await fetch(`${BASE_URL}/${match[1]}`, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${API_KEY}`, 'Accept': 'application/json' },
      signal: AbortSignal.timeout(15000)
    });
    const raw = await upstream.text();
    let data;
    try { data = JSON.parse(raw); } catch { data = { message: raw.slice(0, 1000) }; }
    return send(res, upstream.ok ? 200 : upstream.status, data);
  } catch (error) {
    return send(res, 502, { error: 'Supplier connection failed' });
  }
});

server.listen(PORT, '0.0.0.0', () => console.log(`HAMO supplier gateway listening on ${PORT}`));
