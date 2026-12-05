import http from 'node:http';

const PORT = Number(process.env.PORT || 10000);
const BASE_URL = (process.env.SMMFEDEX_BASE_URL || 'https://smmfedex-store.botzaro.com/api/v1').replace(/\/$/, '');
const API_KEY = process.env.SMMFEDEX_API_KEY || '';
const SOCIAL_API_URL = (process.env.SMMFEDEX_V2_BASE_URL || 'https://smmfedex.com/api/v2').replace(/\/$/, '');
const SOCIAL_API_KEY = process.env.SMMFEDEX_V2_API_KEY || '';
const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || '';
const ALLOWED_ORIGINS = new Set((process.env.ALLOWED_ORIGINS || process.env.ALLOWED_ORIGIN || 'https://www.hamo-store.com,https://hamo-store.com,https://hamo-store-static.onrender.com').split(',').map(value => value.trim()).filter(Boolean));

function send(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': res.getHeader('Access-Control-Allow-Origin') || [...ALLOWED_ORIGINS][0],
    'Vary': 'Origin'
  });
  res.end(JSON.stringify(body));
}

async function requireAdmin(req) {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return { ok: false, status: 503, error: 'Backend authentication is not configured' };
  }
  const authorization = req.headers.authorization || '';
  const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return { ok: false, status: 401, error: 'Authentication required' };

  try {
    const userResponse = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(10000)
    });
    if (!userResponse.ok) return { ok: false, status: 401, error: 'Invalid or expired session' };
    const user = await userResponse.json();
    if (!user?.id) return { ok: false, status: 401, error: 'Invalid session' };

    const adminUrl = new URL(`${SUPABASE_URL}/rest/v1/store_admins`);
    adminUrl.searchParams.set('select', 'user_id');
    adminUrl.searchParams.set('user_id', `eq.${user.id}`);
    adminUrl.searchParams.set('limit', '1');
    const adminResponse = await fetch(adminUrl, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(10000)
    });
    if (!adminResponse.ok) return { ok: false, status: 403, error: 'Admin authorization check failed' };
    const rows = await adminResponse.json();
    if (!Array.isArray(rows) || rows.length === 0) {
      return { ok: false, status: 403, error: 'Admin access required' };
    }
    return { ok: true, userId: user.id };
  } catch {
    return { ok: false, status: 502, error: 'Authentication service unavailable' };
  }
}

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin || '';
  if (origin && !ALLOWED_ORIGINS.has(origin)) return send(res, 403, { error: 'Origin not allowed' });
  res.setHeader('Access-Control-Allow-Origin', origin || [...ALLOWED_ORIGINS][0]);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  if (req.method !== 'GET') return send(res, 405, { error: 'Method not allowed' });

  let pathname = new URL(req.url || '/', 'http://localhost').pathname;
  while (pathname.length > 1 && pathname.endsWith('/')) pathname = pathname.slice(0, -1);
  if (pathname === '/' || pathname === '/health') {
    return send(res, 200, {
      ok: true,
      service: 'HAMO STORE API',
      providerConfigured: Boolean(API_KEY),
      authConfigured: Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)
    });
  }

  if (pathname === '/social-services') {
    const auth = await requireAdmin(req);
    if (!auth.ok) return send(res, auth.status, { error: auth.error });
    if (!SOCIAL_API_KEY) return send(res, 503, { error: 'مفتاح API الخاص بكتالوج السوشيال غير مضبوط في Render (SMMFEDEX_V2_API_KEY).' });
    try {
      const body = new URLSearchParams({ key: SOCIAL_API_KEY, action: 'services' });
      const upstream = await fetch(SOCIAL_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
        body,
        signal: AbortSignal.timeout(20000)
      });
      const raw = await upstream.text();
      let data;
      try { data = JSON.parse(raw); } catch { data = { message: raw.slice(0, 1000) }; }
      if (!upstream.ok) return send(res, upstream.status, { error: 'فشل جلب كتالوج السوشيال من المورد.', details: data });
      if (!Array.isArray(data)) return send(res, 502, { error: 'استجابة المورد ليست قائمة خدمات متوقعة.', details: data });
      const platforms = /tiktok|instagram|facebook|youtube|telegram|twitter|\bx\b|snapchat|linkedin|whatsapp|discord|reddit|spotify|pinterest|twitch|soundcloud|tumblr|vkontakte|\bvk\b|تيك.?توك|انستجرام|انستغرام|فيسبوك|يوتيوب|تيليجرام|تلجرام|تويتر|سناب/;
      const social = data.filter(item => platforms.test([item.category, item.name, item.description].filter(Boolean).join(' ').toLowerCase()));
      return send(res, 200, { services: social, total: data.length, socialCount: social.length, source: 'SMMFedex API v2' });
    } catch {
      return send(res, 502, { error: 'تعذر الاتصال بكتالوج السوشيال.' });
    }
  }


  if (pathname === '/all-services') {
    const auth = await requireAdmin(req);
    if (!auth.ok) return send(res, auth.status, { error: auth.error });
    if (!SOCIAL_API_KEY) return send(res, 503, { error: 'مفتاح API الخاص بكتالوج الخدمات غير مضبوط في Render.' });
    try {
      const body = new URLSearchParams({ key: SOCIAL_API_KEY, action: 'services' });
      const upstream = await fetch(SOCIAL_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
        body,
        signal: AbortSignal.timeout(20000)
      });
      const raw = await upstream.text();
      let data;
      try { data = JSON.parse(raw); } catch { data = { message: raw.slice(0, 1000) }; }
      if (!upstream.ok) return send(res, upstream.status, { error: 'فشل جلب كتالوج الخدمات من المورد.', details: data });
      if (!Array.isArray(data)) return send(res, 502, { error: 'استجابة المورد ليست قائمة خدمات متوقعة.', details: data });
      return send(res, 200, { services: data, total: data.length, source: 'SMMFedex API v2' });
    } catch {
      return send(res, 502, { error: 'تعذر الاتصال بكتالوج الخدمات.' });
    }
  }


  if (!API_KEY) return send(res, 503, { error: 'Supplier API key is not configured' });
  const match = pathname.match(/^\/(balance|services|orders\/([A-Za-z0-9_-]+))$/);
  if (!match) return send(res, 404, { error: 'Not found' });

  const auth = await requireAdmin(req);
  if (!auth.ok) return send(res, auth.status, { error: auth.error });

  try {
    const upstream = await fetch(`${BASE_URL}/${match[1]}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${API_KEY}`, Accept: 'application/json' },
      signal: AbortSignal.timeout(15000)
    });
    const raw = await upstream.text();
    let data;
    try { data = JSON.parse(raw); } catch { data = { message: raw.slice(0, 1000) }; }
    return send(res, upstream.ok ? 200 : upstream.status, data);
  } catch {
    return send(res, 502, { error: 'Supplier connection failed' });
  }
});

server.listen(PORT, '0.0.0.0', () => console.log(`HAMO supplier gateway listening on ${PORT}`));
