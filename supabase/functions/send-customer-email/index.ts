import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-hamo-webhook-secret" };
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: cors });
  const expected = Deno.env.get("HAMO_EMAIL_WEBHOOK_SECRET");
  if (!expected || req.headers.get("x-hamo-webhook-secret") !== expected) return new Response("Unauthorized", { status: 401, headers: cors });
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const resendKey = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("HAMO_EMAIL_FROM");
  if (!resendKey || !from) return Response.json({ error: "Email provider is not configured" }, { status: 503, headers: cors });
  const db = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const payload = await req.json().catch(() => ({}));
  const row = payload.record ?? payload;
  if (!row.id) return Response.json({ error: "Missing outbox record" }, { status: 400, headers: cors });
  const { data: job, error } = await db.from("store_email_outbox").select("*").eq("id", row.id).maybeSingle();
  if (error || !job) return Response.json({ error: "Email job not found" }, { status: 404, headers: cors });
  if (job.status === "sent") return Response.json({ ok: true, duplicate: true }, { headers: cors });
  const { data: authUser, error: userError } = await db.auth.admin.getUserById(job.user_id);
  const email = authUser?.user?.email;
  if (userError || !email) {
    await db.from("store_email_outbox").update({ status: "failed", attempts: job.attempts + 1, last_error: "Customer email unavailable" }).eq("id", job.id);
    return Response.json({ error: "Customer email unavailable" }, { status: 422, headers: cors });
  }
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "Authorization": `Bearer ${resendKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from, to: [email], subject: job.subject,
      text: job.body,
      html: `<div dir="rtl" style="font-family:Arial,sans-serif;line-height:1.9;color:#242424"><h2 style="color:#b58a42">HAMO STORE</h2><p>${String(job.body).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll("\n","<br>")}</p><hr><small>رسالة آلية من HAMO STORE</small></div>`
    })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    await db.from("store_email_outbox").update({ status: "failed", attempts: job.attempts + 1, last_error: String(result.message || response.status).slice(0,500) }).eq("id", job.id);
    return Response.json({ error: "Email provider rejected message" }, { status: 502, headers: cors });
  }
  await db.from("store_email_outbox").update({ status: "sent", attempts: job.attempts + 1, sent_at: new Date().toISOString(), last_error: null }).eq("id", job.id);
  return Response.json({ ok: true }, { headers: cors });
});
