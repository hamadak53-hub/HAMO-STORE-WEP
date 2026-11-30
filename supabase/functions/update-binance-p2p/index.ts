import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const auth = req.headers.get("Authorization") || "";
    const userClient = createClient(url, anon, { global: { headers: { Authorization: auth } } });
    const { data: userData, error: userError } = await userClient.auth.getUser();
    if (userError || !userData.user) return reply({ error: "Unauthorized" }, 401);

    const adminClient = createClient(url, serviceKey);
    const { data: admin, error: adminLookupError } = await adminClient
      .from("store_admins")
      .select("user_id")
      .eq("user_id", userData.user.id)
      .maybeSingle();

    if (adminLookupError) {
      throw new Error("Admin lookup failed: " + adminLookupError.message);
    }
    if (!admin) return reply({ error: "Admin access required" }, 403);

    const { data: settings, error: settingsError } = await adminClient
      .from("store_pricing_settings").select("*").eq("id", true).single();
    if (settingsError) throw settingsError;

    const params = new URLSearchParams({
      fiat: settings.fiat || "EGP",
      asset: settings.asset || "USDT",
      tradeType: settings.trade_type || "BUY",
    });
    const endpoint = "https://www.binance.com/bapi/c2c/v1/public/c2c/agent/quote-price?" + params.toString();
    const response = await fetch(endpoint, {
      headers: { "Accept": "application/json", "User-Agent": "HAMO-STORE-P2P-Pricing/1.0" },
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw new Error("Binance P2P returned HTTP " + response.status);
    const payload = await response.json();
    const findRate = (value: unknown): number | null => {
      if (!value || typeof value !== "object") return null;
      const obj = value as Record<string, unknown>;
      for (const key of ["price", "quotePrice", "unitPrice", "rate", "buyPrice"]) {
        const n = Number(obj[key]);
        if (obj[key] !== undefined && Number.isFinite(n) && n > 0) return n;
      }
      for (const key of ["data", "result", "list"]) {
        const found = findRate(obj[key]);
        if (found) return found;
      }
      if (Array.isArray(value)) {
        for (const item of value) {
          const found = findRate(item);
          if (found) return found;
        }
      }
      return null;
    };
    const rate = findRate(payload);
    if (!rate) throw new Error("Could not read a valid USDT/EGP quote from Binance response");

    const previous = Number(settings.p2p_rate || 0);
    if (previous > 0 && Math.abs(rate - previous) / previous > 0.20) {
      throw new Error("P2P rate changed by more than 20%; manual review required");
    }

    const margin = Number(settings.margin_percent);
    const { data: services, error: servicesError } = settings.enabled
      ? await adminClient.from("store_services").select("id,price,cost_usdt,auto_price_enabled")
          .eq("auto_price_enabled", true).not("cost_usdt", "is", null)
      : { data: [], error: null };
    if (servicesError) throw servicesError;

    const now = new Date().toISOString();
    const updates = [];
    for (const service of services || []) {
      const nextPrice = Math.ceil(Number(service.cost_usdt) * rate * (1 + margin / 100));
      if (!Number.isFinite(nextPrice) || nextPrice <= 0) continue;
      const oldPrice = Number(service.price);
      const { error: updateError } = await adminClient.from("store_services")
        .update({ price: nextPrice, currency: "EGP" }).eq("id", service.id);
      if (updateError) throw updateError;
      if (oldPrice !== nextPrice) {
        const { error: auditError } = await adminClient.from("store_price_audit").insert({
          service_id: service.id, old_price: oldPrice, new_price: nextPrice,
          cost_usdt: service.cost_usdt, p2p_rate: rate, margin_percent: margin,
        });
        if (auditError) throw auditError;
      }
      updates.push({ service_id: service.id, old_price: oldPrice, new_price: nextPrice });
    }

    const { error: saveError } = await adminClient.from("store_pricing_settings").update({
      p2p_rate: rate, rate_updated_at: now, last_error: null, updated_at: now,
    }).eq("id", true);
    if (saveError) throw saveError;

    return reply({ success: true, fiat: settings.fiat, asset: settings.asset, trade_type: settings.trade_type,
      rate, margin_percent: margin, updated_services: updates.length, updates, rate_updated_at: now });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown pricing error";
    try {
      const url = Deno.env.get("SUPABASE_URL")!;
      const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const adminClient = createClient(url, key);
      await adminClient.from("store_pricing_settings").update({ last_error: message, updated_at: new Date().toISOString() }).eq("id", true);
    } catch { /* preserve original error */ }
    return reply({ error: message }, 502);
  }
});

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status, headers: { ...cors, "Content-Type": "application/json" },
  });
}
