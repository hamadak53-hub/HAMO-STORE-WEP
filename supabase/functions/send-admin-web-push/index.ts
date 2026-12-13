import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-push-dispatch-secret", "Access-Control-Allow-Methods": "POST, OPTIONS" };

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: cors });
  const dispatchSecret = Deno.env.get("PUSH_DISPATCH_SECRET") || "";
  if (!dispatchSecret || req.headers.get("x-push-dispatch-secret") !== dispatchSecret) return new Response("Unauthorized", { status: 401, headers: cors });
  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const vapidPublic = Deno.env.get("VAPID_PUBLIC_KEY") || "";
  const vapidPrivate = Deno.env.get("VAPID_PRIVATE_KEY") || "";
  const vapidSubject = Deno.env.get("VAPID_SUBJECT") || "mailto:admin@hamo-store.com";
  if (!supabaseUrl || !serviceKey || !vapidPublic || !vapidPrivate) return new Response("Push secrets are not configured", { status: 503, headers: cors });
  const supabase = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const body = await req.json().catch(() => ({}));
  const table = String(body.table || body.type || "");
  const record = body.record || body.new || {};
  const isDeposit = table.includes("deposit");
  const title = isDeposit ? "إيداع جديد · HAMO STORE" : "طلب جديد · HAMO STORE";
  const amount = record.amount ?? record.price ?? record.total ?? "";
  const message = isDeposit
    ? "تم استلام طلب إيداع جديد" + (amount !== "" ? " بقيمة " + amount + " جنيه" : "") + ". افتح لوحة الإدارة للمراجعة."
    : "تم استلام طلب خدمة جديد" + (amount !== "" ? " بقيمة " + amount + " جنيه" : "") + ". افتح لوحة الإدارة للمتابعة.";
  const payload = JSON.stringify({ title, body: message, url: "/?view=admin", tag: (isDeposit ? "deposit-" : "order-") + String(record.id || Date.now()) });
  webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);
  const { data: subscriptions, error } = await supabase.from("store_admin_push_subscriptions").select("id,endpoint,subscription");
  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { ...cors, "Content-Type": "application/json" } });
  let sent = 0, removed = 0, failed = 0;
  for (const row of subscriptions || []) {
    try { await webpush.sendNotification(row.subscription, payload, { TTL: 3600 }); sent++; }
    catch (error) {
      failed++;
      if (error?.statusCode === 404 || error?.statusCode === 410) { await supabase.from("store_admin_push_subscriptions").delete().eq("id", row.id); removed++; }
    }
  }
  return new Response(JSON.stringify({ ok: true, sent, failed, removed }), { status: 200, headers: { ...cors, "Content-Type": "application/json" } });
});
