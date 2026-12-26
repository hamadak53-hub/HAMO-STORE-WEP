import http from 'node:http';

const PORT = Number(process.env.PORT || 10000);
const BASE_URL = (process.env.SMMFEDEX_BASE_URL || 'https://smmfedex-store.botzaro.com/api/v1').replace(/\/$/, '');
const API_KEY = process.env.SMMFEDEX_API_KEY || '';
const SOCIAL_API_URL = (process.env.SMMFEDEX_V2_BASE_URL || 'https://smmfedex.com/api/v2').replace(/\/$/, '');
const SOCIAL_API_KEY = process.env.SMMFEDEX_V2_API_KEY || '';
const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || '';
const SUPABASE_GATEWAY_SECRET = process.env.SUPABASE_GATEWAY_SECRET || '';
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
    return { ok: true, token, userId: user.id };
  } catch {
    return { ok: false, status: 502, error: 'Authentication service unavailable' };
  }
}


async function requireUser(req) {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return { ok: false, status: 503, error: 'Backend authentication is not configured' };
  const token = (req.headers.authorization || '').match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return { ok: false, status: 401, error: 'Authentication required' };
  try {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) return { ok: false, status: 401, error: 'Invalid or expired session' };
    const user = await response.json();
    if (!user?.id) return { ok: false, status: 401, error: 'Invalid session' };
    return { ok: true, token, userId: user.id };
  } catch {
    return { ok: false, status: 502, error: 'Authentication service unavailable' };
  }
}

async function readJsonBody(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 8192) throw new Error('Request body too large');
  }
  return JSON.parse(raw || '{}');
}

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin || '';
  let pathname = new URL(req.url || '/', 'http://localhost').pathname;
  while (pathname.length > 1 && pathname.endsWith('/')) pathname = pathname.slice(0, -1);
  if (origin && !ALLOWED_ORIGINS.has(origin)) return send(res, 403, { error: 'Origin not allowed' });
  res.setHeader('Access-Control-Allow-Origin', origin || [...ALLOWED_ORIGINS][0]);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }

  if (pathname === '/smmfedex/admin-order') {
    if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
    const auth = await requireAdmin(req);
    if (!auth.ok) return send(res, auth.status, { error: auth.error });
    if (!SOCIAL_API_KEY) return send(res, 503, { error: 'مفتاح تنفيذ SMMFedex غير مضبوط.' });
    let input;
    try { input = await readJsonBody(req); } catch { return send(res, 400, { error: 'بيانات الطلب غير صالحة.' }); }
    const orderId = String(input.order_id || '');
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(orderId)) return send(res, 400, { error: 'رقم الطلب غير صالح.' });
    try {
      const orderUrl = new URL(`${SUPABASE_URL}/rest/v1/store_orders`);
      orderUrl.searchParams.set('id', `eq.${orderId}`);
      orderUrl.searchParams.set('select', 'id,user_id,is_admin_direct,provider,provider_service_id,account_identifier,quantity,automation_status,provider_order_id');
      orderUrl.searchParams.set('limit', '1');
      const orderResponse = await fetch(orderUrl, { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${auth.token}` }, signal: AbortSignal.timeout(10000) });
      if (!orderResponse.ok) return send(res, 403, { error: 'تعذر التحقق من الطلب.' });
      const rows = await orderResponse.json();
      const order = Array.isArray(rows) ? rows[0] : null;
      if (!order || order.user_id !== auth.userId || order.is_admin_direct !== true || order.provider !== 'smmfedex') return send(res, 404, { error: 'الطلب المباشر غير موجود.' });
      if (order.provider_order_id) return send(res, 200, { ok: true, order_id: order.provider_order_id, duplicate: true });
      if (order.automation_status !== 'queued') return send(res, 409, { error: 'الطلب ليس في انتظار الإرسال؛ لن نكرر إرساله.' });
      const quantity = Number(order.quantity);
      if (!Number.isInteger(quantity) || quantity < 1 || !order.provider_service_id) return send(res, 400, { error: 'بيانات الخدمة أو الكمية غير صالحة.' });
      let parsedLink;
      try { parsedLink = new URL(String(order.account_identifier || '')); if (!['http:', 'https:'].includes(parsedLink.protocol)) throw new Error('invalid'); }
      catch { return send(res, 400, { error: 'رابط الخدمة غير صالح.' }); }
      const body = new URLSearchParams({ key: SOCIAL_API_KEY, action: 'add', service: String(order.provider_service_id), link: parsedLink.toString(), quantity: String(quantity) });
      let upstream, data;
      try {
        upstream = await fetch(SOCIAL_API_URL, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' }, body, signal: AbortSignal.timeout(25000) });
        const raw = await upstream.text();
        try { data = JSON.parse(raw); } catch { data = { message: raw.slice(0, 500) }; }
      } catch {
        await fetch(`${SUPABASE_URL}/rest/v1/rpc/mark_admin_direct_smmfedex_unknown`, {
          method: 'POST', headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${auth.token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ p_order_id: orderId, p_error: 'تعذر تأكيد استجابة المورد؛ تم تعليق الطلب لمنع تكرار الإرسال.' })
        }).catch(() => {});
        return send(res, 202, { ok: false, uncertain: true, error: 'استجابة المورد غير مؤكدة. تم تعليق الطلب للمراجعة ومنع تكرار الإرسال.' });
      }
      const providerOrderId = data?.order == null ? '' : String(data.order);
      if (!upstream.ok || data?.error || !providerOrderId) {
        const reason = String(data?.error || data?.message || 'رفض المورد الطلب').slice(0, 450);
        const failed = await fetch(`${SUPABASE_URL}/rest/v1/rpc/fail_admin_direct_smmfedex_order`, {
          method: 'POST', headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${auth.token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ p_order_id: orderId, p_error: reason })
        });
        if (!failed.ok) return send(res, 502, { error: 'رفض المورد الطلب، لكن تعذر تحديث سجل HAMO STORE.' });
        return send(res, 502, { error: 'المورد رفض الطلب وتم تسجيله كمرفوض.', rejected: true });
      }
      const charge = data?.charge == null || !Number.isFinite(Number(data.charge)) ? null : Number(data.charge);
      const completed = await fetch(`${SUPABASE_URL}/rest/v1/rpc/complete_admin_direct_smmfedex_order`, {
        method: 'POST', headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${auth.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_order_id: orderId, p_provider_order_id: providerOrderId, p_provider_charge: charge, p_provider_currency: 'USD', p_provider_status: 'Pending' })
      });
      if (!completed.ok) return send(res, 202, { ok: true, submitted: true, unconfirmed: true, order_id: providerOrderId, message: 'أُرسل الطلب للمورد، لكن تعذر تحديث سجل المتجر تلقائيًا.' });
      return send(res, 200, { ok: true, order_id: providerOrderId, charge, currency: 'USD', status: 'Pending' });
    } catch {
      return send(res, 502, { error: 'حدث خطأ أثناء تنفيذ طلب العميل المباشر.' });
    }
  }

  if (pathname === '/smmfedex/order') {
    if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
    const auth = await requireUser(req);
    if (!auth.ok) return send(res, auth.status, { error: auth.error });
    if (!SOCIAL_API_KEY) return send(res, 503, { error: 'مفتاح تنفيذ SMMFedex غير مضبوط.' });
    let input;
    try { input = await readJsonBody(req); } catch { return send(res, 400, { error: 'بيانات الطلب غير صالحة.' }); }
    const orderId = String(input.order_id || '');
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(orderId)) {
      return send(res, 400, { error: 'رقم الطلب غير صالح.' });
    }
    try {
      const orderUrl = new URL(`${SUPABASE_URL}/rest/v1/store_orders`);
      orderUrl.searchParams.set('id', `eq.${orderId}`);
      orderUrl.searchParams.set('select', 'id,user_id,provider,provider_service_id,account_identifier,quantity,automation_status,provider_order_id');
      orderUrl.searchParams.set('limit', '1');
      const orderResponse = await fetch(orderUrl, {
        headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${auth.token}` },
        signal: AbortSignal.timeout(10000)
      });
      if (!orderResponse.ok) return send(res, 403, { error: 'تعذر التحقق من ملكية الطلب.' });
      const orders = await orderResponse.json();
      const order = Array.isArray(orders) ? orders[0] : null;
      if (!order || order.user_id !== auth.userId || order.provider !== 'smmfedex') {
        return send(res, 404, { error: 'الطلب غير موجود أو ليس تابعًا لخدمات SMMFedex.' });
      }
      if (order.provider_order_id) return send(res, 200, { ok: true, order_id: order.provider_order_id, duplicate: true });
      if (order.automation_status !== 'queued') return send(res, 409, { error: 'الطلب ليس في حالة انتظار الإرسال، ولن نكرر إرساله.' });
      const quantity = Number(order.quantity);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10000000 || !order.provider_service_id) {
        return send(res, 400, { error: 'بيانات الخدمة أو الكمية غير صالحة.' });
      }
      let parsedLink;
      try {
        parsedLink = new URL(String(order.account_identifier || ''));
        if (!['http:', 'https:'].includes(parsedLink.protocol)) throw new Error('invalid');
      } catch { return send(res, 400, { error: 'رابط الخدمة غير صالح.' }); }

      const body = new URLSearchParams({
        key: SOCIAL_API_KEY,
        action: 'add',
        service: String(order.provider_service_id),
        link: parsedLink.toString(),
        quantity: String(quantity)
      });
      let upstream;
      let data;
      try {
        upstream = await fetch(SOCIAL_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
          body,
          signal: AbortSignal.timeout(25000)
        });
        const raw = await upstream.text();
        try { data = JSON.parse(raw); } catch { data = { message: raw.slice(0, 500) }; }
      } catch {
        await fetch(`${SUPABASE_URL}/rest/v1/rpc/mark_smmfedex_order_unknown`, {
          method: 'POST',
          headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${auth.token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ p_order_id: orderId, p_error: 'تعذر تأكيد استجابة المورد بعد إرسال الطلب؛ يلزم فحصه قبل إعادة الإرسال.' })
        }).catch(() => {});
        return send(res, 202, { ok: false, uncertain: true, error: 'تعذر تأكيد استجابة المورد. تم تعليق الطلب للمراجعة ومنع تكرار الإرسال.' });
      }
      const providerOrderId = data?.order == null ? '' : String(data.order);
      if (!upstream.ok || data?.error || !providerOrderId) {
        const reason = String(data?.error || data?.message || 'رفض المورد الطلب').slice(0, 450);
        const refundResponse = await fetch(`${SUPABASE_URL}/rest/v1/rpc/fail_smmfedex_order`, {
          method: 'POST',
          headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${auth.token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ p_order_id: orderId, p_error: reason })
        });
        if (!refundResponse.ok) return send(res, 502, { error: 'رفض المورد الطلب، وتعذر تأكيد الاسترداد تلقائيًا. تواصل مع الدعم مع رقم الطلب.' });
        return send(res, 502, { error: 'المورد رفض الطلب وتم إرجاع المبلغ إلى محفظتك.', refunded: true });
      }
      const updateResponse = await fetch(`${SUPABASE_URL}/rest/v1/rpc/complete_smmfedex_order`, {
        method: 'POST',
        headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${auth.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          p_order_id: orderId,
          p_provider_order_id: providerOrderId,
          p_provider_charge: data?.charge == null ? null : Number(data.charge),
          p_provider_status: 'Pending'
        })
      });
      if (!updateResponse.ok) return send(res, 202, { ok: true, submitted: true, unconfirmed: true, order_id: providerOrderId, message: 'تم إرسال الطلب للمورد، لكن تعذر تحديث سجل المتجر تلقائيًا.' });
      return send(res, 200, { ok: true, order_id: providerOrderId, status: 'Pending' });
    } catch {
      return send(res, 502, { error: 'حدث خطأ أثناء تنفيذ طلب المورد.' });
    }
  }

  if (pathname === '/smmfedex/customer-action') {
    if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
    const auth = await requireUser(req);
    if (!auth.ok) return send(res, auth.status, { error: auth.error });
    if (!SOCIAL_API_KEY) return send(res, 503, { error: 'مفتاح تنفيذ SMMFedex غير مضبوط.' });
    let input;
    try { input = await readJsonBody(req); } catch { return send(res, 400, { error: 'بيانات الطلب غير صالحة.' }); }
    const orderId = String(input.order_id || '');
    const action = String(input.action || '');
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(orderId) || !['refill','cancel'].includes(action)) return send(res, 400, { error: 'رقم الطلب أو نوع العملية غير صالح.' });
    try {
      const begin = await fetch(`${SUPABASE_URL}/rest/v1/rpc/begin_customer_smmfedex_action`, {
        method: 'POST', headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${auth.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_order_id: orderId, p_action: action }), signal: AbortSignal.timeout(12000)
      });
      if (!begin.ok) {
        const detail = await begin.text();
        return send(res, begin.status === 400 ? 409 : 502, { error: detail.includes('already requested') ? 'تم إرسال هذا الطلب من قبل ولا يمكن تكراره.' : detail.includes('not eligible') ? 'الطلب لم يعد مؤهلاً لهذه العملية.' : detail.includes('not supported') ? 'الخدمة لا تدعم هذه العملية.' : 'تعذر اعتماد طلب العملية. حدّث الصفحة وحاول مرة أخرى.' });
      }
      const body = new URLSearchParams({ key: SOCIAL_API_KEY, action });
      // Never accept a supplier order id from the browser; resolve it from the authenticated order.
      const orderUrl = new URL(`${SUPABASE_URL}/rest/v1/store_orders`);
      orderUrl.searchParams.set('id', `eq.${orderId}`);
      orderUrl.searchParams.set('user_id', `eq.${auth.userId}`);
      orderUrl.searchParams.set('select', 'provider_order_id');
      orderUrl.searchParams.set('limit', '1');
      const orderResponse = await fetch(orderUrl, { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${auth.token}` }, signal: AbortSignal.timeout(10000) });
      const orders = orderResponse.ok ? await orderResponse.json() : [];
      const providerOrderId = Array.isArray(orders) ? orders[0]?.provider_order_id : null;
      if (!providerOrderId) throw new Error('تعذر التحقق من رقم طلب المورد.');
      body.set(action === 'cancel' ? 'orders' : 'order', String(providerOrderId));
      const upstream = await fetch(SOCIAL_API_URL, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' }, body, signal: AbortSignal.timeout(20000) });
      const raw = await upstream.text();
      let data;
      try { data = JSON.parse(raw); } catch { data = { message: raw.slice(0, 500) }; }
      const firstResult = Array.isArray(data) ? data[0] : data;
      const success = upstream.ok && !data?.error && !firstResult?.error && (action === 'refill' ? Boolean(firstResult?.refill ?? firstResult?.success ?? firstResult?.status) : Boolean(firstResult?.cancel ?? firstResult?.success ?? firstResult?.status));
      const message = String(data?.error || data?.message || (success ? 'تم قبول الطلب لدى المورد.' : 'لم يؤكد المورد تنفيذ العملية.')).slice(0, 400);
      const finish = await fetch(`${SUPABASE_URL}/rest/v1/rpc/finish_customer_smmfedex_action`, {
        method: 'POST', headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${auth.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_order_id: orderId, p_action: action, p_success: success, p_message: message }), signal: AbortSignal.timeout(12000)
      });
      if (!finish.ok) return send(res, 502, { error: 'وصل رد المورد لكن تعذر حفظ نتيجة العملية. تواصل مع الدعم قبل إعادة المحاولة.' });
      if (!success) return send(res, 502, { error: message });
      return send(res, 200, { ok: true, action, message: action === 'refill' ? 'تم إرسال طلب التعويض للمورد.' : 'تم إرسال طلب الإلغاء للمورد، وسيتم تحديث حالة الطلب بعد مزامنة المورد.' });
    } catch (error) {
      await fetch(`${SUPABASE_URL}/rest/v1/rpc/finish_customer_smmfedex_action`, {
        method: 'POST', headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${auth.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_order_id: orderId, p_action: action, p_success: false, p_message: 'تعذر تأكيد استجابة المورد.' })
      }).catch(() => {});
      return send(res, 502, { error: error?.message || 'تعذر الاتصال بالمورد.' });
    }
  }

  if (pathname === '/smmfedex/status') {
    if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
    const auth = await requireUser(req);
    if (!auth.ok) return send(res, auth.status, { error: auth.error });
    if (!SOCIAL_API_KEY) return send(res, 503, { error: 'مفتاح تنفيذ SMMFedex غير مضبوط.' });
    if (!SUPABASE_GATEWAY_SECRET) return send(res, 503, { error: 'إعداد المصادقة الداخلية غير مكتمل.' });
    let input;
    try { input = await readJsonBody(req); } catch { return send(res, 400, { error: 'بيانات الطلب غير صالحة.' }); }
    const orderId = String(input.order_id || '');
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(orderId)) return send(res, 400, { error: 'رقم الطلب غير صالح.' });
    try {
      const orderUrl = new URL(`${SUPABASE_URL}/rest/v1/store_orders`);
      orderUrl.searchParams.set('id', `eq.${orderId}`);
      orderUrl.searchParams.set('select', 'id,user_id,provider,provider_order_id,provider_refunded_amount,provider_refunded_quantity');
      orderUrl.searchParams.set('limit', '1');
      const orderResponse = await fetch(orderUrl, { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${auth.token}` }, signal: AbortSignal.timeout(10000) });
      if (!orderResponse.ok) return send(res, 403, { error: 'تعذر التحقق من ملكية الطلب.' });
      const rows = await orderResponse.json();
      const order = Array.isArray(rows) ? rows[0] : null;
      if (!order || order.user_id !== auth.userId || order.provider !== 'smmfedex' || !order.provider_order_id) return send(res, 404, { error: 'الطلب غير موجود أو لم يتم إرساله للمورد.' });

      const body = new URLSearchParams({ key: SOCIAL_API_KEY, action: 'status', order: String(order.provider_order_id) });
      const upstream = await fetch(SOCIAL_API_URL, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' }, body, signal: AbortSignal.timeout(20000) });
      const raw = await upstream.text();
      let data;
      try { data = JSON.parse(raw); } catch { data = { message: raw.slice(0, 500) }; }
      if (!upstream.ok || data?.error || !data || typeof data !== 'object' || !data.status) return send(res, 502, { error: 'تعذر قراءة حالة الطلب من SMMFedex.', details: data?.error || data?.message || 'استجابة حالة غير صالحة.' });

      const remains = data.remains == null ? null : Number(data.remains);
      const charge = data.charge == null ? null : Number(data.charge);
      const startCount = data.start_count == null ? null : Number(data.start_count);
      if ((remains != null && (!Number.isFinite(remains) || remains < 0)) || (charge != null && (!Number.isFinite(charge) || charge < 0)) || (startCount != null && (!Number.isFinite(startCount) || startCount < 0))) return send(res, 502, { error: 'أعاد المورد بيانات حالة غير صالحة؛ لم يتم تعديل المحفظة.' });

      const rpcResponse = await fetch(`${SUPABASE_URL}/rest/v1/rpc/sync_smmfedex_order_status`, {
        method: 'POST',
        headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${auth.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_order_id: orderId, p_provider_status: String(data.status), p_provider_charge: charge, p_provider_currency: String(data.currency || 'USD'), p_provider_remains: remains, p_provider_start_count: startCount, p_gateway_secret: SUPABASE_GATEWAY_SECRET }),
        signal: AbortSignal.timeout(15000)
      });
      if (!rpcResponse.ok) {
        const detail = await rpcResponse.text();
        console.error('SMMFedex status reconciliation failed:', rpcResponse.status, detail.slice(0, 500));
        return send(res, 502, { error: 'تم جلب حالة المورد لكن تعذر تحديث الطلب والمحفظة بأمان.' });
      }
      const saved = await rpcResponse.json();
      const result = Array.isArray(saved) ? saved[0] : saved;
      const refundedDelta = Math.max(0, Number(result?.refunded_amount || 0) - Number(order.provider_refunded_amount || 0));
      return send(res, 200, { ok: true, status: String(data.status), order_status: result?.order_status, charge, currency: String(data.currency || 'USD'), remains, start_count: startCount, refunded: refundedDelta > 0, refunded_delta: Number(refundedDelta.toFixed(2)), refunded_total: Number(result?.refunded_amount || 0), refunded_quantity: Number(result?.refunded_quantity || 0), checked_at: new Date().toISOString() });
    } catch (error) {
      console.error('SMMFedex status check failed:', error?.message || error);
      return send(res, 502, { error: 'حدث خطأ أثناء تحديث حالة الطلب من المورد.' });
    }
  }


  if (pathname === '/smmfedex/admin-status') {
    if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
    const auth = await requireAdmin(req);
    if (!auth.ok) return send(res, auth.status, { error: auth.error });
    if (!SOCIAL_API_KEY || !SUPABASE_GATEWAY_SECRET) return send(res, 503, { error: 'إعدادات مزامنة المورد غير مكتملة.' });
    try {
      const ordersUrl = new URL(`${SUPABASE_URL}/rest/v1/store_orders`);
      ordersUrl.searchParams.set('select', 'id,provider_order_id,provider_refunded_amount,provider_refunded_quantity,status,provider_status');
      ordersUrl.searchParams.set('provider', 'eq.smmfedex');
      ordersUrl.searchParams.set('provider_order_id', 'not.is.null');
      ordersUrl.searchParams.set('order', 'created_at.desc');
      ordersUrl.searchParams.set('limit', '200');
      const ordersResponse = await fetch(ordersUrl, {
        headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${auth.token}` },
        signal: AbortSignal.timeout(15000)
      });
      if (!ordersResponse.ok) return send(res, 502, { error: 'تعذر تحميل طلبات المورد من قاعدة البيانات.' });
      const orders = await ordersResponse.json();
      let checked = 0, updated = 0, failed = 0;
      for (const order of (Array.isArray(orders) ? orders : [])) {
        const canonicalProviderStatus = String(order.provider_status || '').trim().toLowerCase();
        const canonicalOrderStatus = ({'complete':'completed','completed':'completed','partial':'partial','cancelled':'cancelled','canceled':'cancelled','failed':'failed','rejected':'rejected','processing':'processing','in progress':'processing','pending':'pending'})[canonicalProviderStatus];
        // Recheck terminal-looking store statuses when they disagree with the supplier's latest saved status.
        if (canonicalProviderStatus && canonicalOrderStatus && canonicalOrderStatus === String(order.status || '').toLowerCase()) continue;
        try {
          const body = new URLSearchParams({ key: SOCIAL_API_KEY, action: 'status', order: String(order.provider_order_id) });
          const upstream = await fetch(SOCIAL_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
            body,
            signal: AbortSignal.timeout(20000)
          });
          const raw = await upstream.text();
          let data;
          try { data = JSON.parse(raw); } catch { data = {}; }
          if (!upstream.ok || data?.error || !data || typeof data !== 'object' || !data.status) { failed++; continue; }
          const remains = data.remains == null ? null : Number(data.remains);
          const charge = data.charge == null ? null : Number(data.charge);
          const startCount = data.start_count == null ? null : Number(data.start_count);
          if ((remains != null && (!Number.isFinite(remains) || remains < 0)) ||
              (charge != null && (!Number.isFinite(charge) || charge < 0)) ||
              (startCount != null && (!Number.isFinite(startCount) || startCount < 0))) { failed++; continue; }
          const rpcResponse = await fetch(`${SUPABASE_URL}/rest/v1/rpc/sync_smmfedex_order_status`, {
            method: 'POST',
            headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${auth.token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              p_order_id: order.id,
              p_provider_status: String(data.status),
              p_provider_charge: charge,
              p_provider_currency: String(data.currency || 'USD'),
              p_provider_remains: remains,
              p_provider_start_count: startCount,
              p_gateway_secret: SUPABASE_GATEWAY_SECRET
            }),
            signal: AbortSignal.timeout(15000)
          });
          if (!rpcResponse.ok) { failed++; continue; }
          checked++;
          const saved = await rpcResponse.json();
          const result = Array.isArray(saved) ? saved[0] : saved;
          if (result?.order_status && result.order_status !== order.status) updated++;
        } catch { failed++; }
      }
      return send(res, 200, { ok: true, checked, updated, failed });
    } catch {
      return send(res, 502, { error: 'تعذر مزامنة حالات طلبات المورد حاليًا.' });
    }
  }

  if (req.method !== 'GET') return send(res, 405, { error: 'Method not allowed' });

  if (pathname === '/' || pathname === '/health') {
    return send(res, 200, {
      ok: true,
      service: 'HAMO STORE API',
      providerConfigured: Boolean(API_KEY),
      authConfigured: Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)
    });
  }

  const descriptionMatch = pathname.match(/^\/smmfedex\/service-description\/(\d+)$/);
  if (descriptionMatch) {
    if (req.method !== 'GET') return send(res, 405, { error: 'Method not allowed' });
    const auth = await requireUser(req);
    if (!auth.ok) return send(res, auth.status, { error: auth.error });
    const serviceId = descriptionMatch[1];
    try {
      const upstream = await fetch('https://smmfedex.com/services/get-service-description/' + encodeURIComponent(serviceId), {
        method: 'GET',
        headers: { 'x-requested-with': 'XMLHttpRequest', Accept: 'application/json, text/plain, */*' },
        signal: AbortSignal.timeout(15000)
      });
      const raw = await upstream.text();
      let data;
      try { data = JSON.parse(raw); } catch { data = { description: raw }; }
      if (!upstream.ok) return send(res, upstream.status, { error: 'تعذر جلب وصف الخدمة من SMMFedEx.' });
      return send(res, 200, { service_id: serviceId, data });
    } catch {
      return send(res, 502, { error: 'انتهت مهلة الاتصال بوصف الخدمة من SMMFedEx.' });
    }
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
      const excluded = /pubg|ببجي|free\\s?fire|فري\\s?فاير|cod\\s?mobile|call\\s?of\\s?duty|gaming|\\bgames?\\b|game\\s?top.?up|شحن\\s?(العاب|يوسي|جواهر)|\\buc\\b|اشتراك|subscription|membership|\\bsubscriptions?\\b|netflix|canva\\s?pro|spotify\\s?premium|youtube\\s?premium|chatgpt\\s?plus|telegram\\s?stars|e.?sim/i;
      const social = data.map(item => ({ ...item, rate: item.rate ?? item.price ?? item.cost ?? item.amount ?? item.price_per_1000 ?? item.rate_per_1000 }))
        .filter(item => {
          const searchable = [item.category, item.platform, item.name, item.description, item.type, item.service_type].filter(Boolean).join(' ').toLowerCase();
          return !excluded.test(searchable) && Number.isFinite(Number(item.rate)) && Number(item.rate) > 0;
        });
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


  const match = pathname.match(/^\/(balance|services|orders\/([A-Za-z0-9_-]+))$/);
  if (!match) return send(res, 404, { error: 'Not found' });

  const auth = await requireAdmin(req);
  if (!auth.ok) return send(res, auth.status, { error: auth.error });

  // SMMFedex v2 balance endpoint: POST /api/v2 with action=balance.
  // The provider key stays server-side and uses the same v2 credentials as catalog sync.
  if (match[1] === 'balance') {
    if (!SOCIAL_API_KEY) return send(res, 503, { error: 'مفتاح SMMFedex v2 غير مضبوط في Render (SMMFEDEX_V2_API_KEY).' });
    try {
      const body = new URLSearchParams({ key: SOCIAL_API_KEY, action: 'balance' });
      const upstream = await fetch(SOCIAL_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
        body,
        signal: AbortSignal.timeout(20000)
      });
      const raw = await upstream.text();
      let data;
      try { data = JSON.parse(raw); } catch { data = { message: raw.slice(0, 500) }; }
      if (!upstream.ok || data?.error || data?.balance == null || !Number.isFinite(Number(data.balance))) {
        return send(res, 502, { error: 'تعذر قراءة رصيد SMMFedex.', details: data?.error || data?.message || 'استجابة رصيد غير صالحة.' });
      }
      return send(res, 200, { balance: String(data.balance), currency: String(data.currency || 'USD') });
    } catch {
      return send(res, 502, { error: 'انتهت مهلة الاتصال بخدمة رصيد SMMFedex.' });
    }
  }

  if (!API_KEY) return send(res, 503, { error: 'Supplier API key is not configured' });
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
