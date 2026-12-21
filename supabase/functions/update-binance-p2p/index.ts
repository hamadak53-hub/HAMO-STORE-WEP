import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const ADMIN_EMAIL = "mohamedabdelmnm84@gmail.com";

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

function extractRate(value: unknown, depth = 0): number | null {
  if (depth > 8 || value === null || value === undefined) return null;

  if (Array.isArray(value)) {
    for (const item of value) {
      const found = extractRate(item, depth + 1);
      if (found !== null) return found;
    }
    return null;
  }

  if (typeof value !== "object") return null;
  const obj = value as Record<string, unknown>;

  for (const key of ["price", "quotePrice", "unitPrice", "rate", "buyPrice"]) {
    const raw = obj[key];
    const number = typeof raw === "number" ? raw :
      typeof raw === "string" ? Number(raw) : NaN;
    if (Number.isFinite(number) && number > 0) return number;
  }

  for (const key of ["data", "result", "list", "payload"]) {
    const found = extractRate(obj[key], depth + 1);
    if (found !== null) return found;
  }
  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!url || !anonKey || !serviceRoleKey) {
      throw new Error("Supabase function secrets are incomplete");
    }

    const authorization = req.headers.get("Authorization") || "";
    if (!authorization.startsWith("Bearer ")) {
      return reply({ error: "Please sign in again" }, 401);
    }

    const userClient = createClient(url, anonKey, {
      global: { headers: { Authorization: authorization } },
    });
    const { data: userData, error: authError } = await userClient.auth.getUser();

    if (authError || !userData.user) {
      return reply({ error: "Your login session is invalid or expired" }, 401);
    }

    if (userData.user.email?.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
      return reply({ error: "Admin access required" }, 403);
    }

    const adminClient = createClient(url, serviceRoleKey);
    const { data: settings, error: settingsError } = await adminClient
      .from("store_pricing_settings")
      .select("*")
      .eq("id", true)
      .single();

    if (settingsError) {
      throw new Error("Could not read pricing settings: " + settingsError.message);
    }

    const params = new URLSearchParams({
      fiat: settings.fiat || "EGP",
      asset: settings.asset || "USDT",
      tradeType: settings.trade_type || "BUY",
    });

    const endpoint =
      "https://www.binance.com/bapi/c2c/v1/public/c2c/agent/quote-price?" +
      params.toString();

    const response = await fetch(endpoint, {
      headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0" },
      signal: AbortSignal.timeout(12000),
    });

    if (!response.ok) {
      throw new Error("Binance public quote endpoint returned HTTP " + response.status);
    }

    const payload = await response.json();
    const rate = extractRate(payload);

    if (rate === null) {
      console.error("Binance quote response had no recognized rate field");
      return reply({
        error: "Binance returned data, but its price format was not recognized. No package prices were changed.",
      }, 502);
    }

    const previousRate = Number(settings.p2p_rate || 0);
    if (previousRate > 0 && Math.abs(rate - previousRate) / previousRate > 0.20) {
      return reply({
        error: "The new rate differs by more than 20%. Manual review is required; no package prices were changed.",
        previous_rate: previousRate,
        received_rate: rate,
      }, 409);
    }

    const margin = Number(settings.margin_percent);
    if (!Number.isFinite(margin) || margin < 0 || margin > 300) {
      throw new Error("The configured profit margin is invalid");
    }

    let services: Array<{ id: string; price: number; cost_usdt: number }> = [];

    if (settings.enabled === true) {
      const { data, error } = await adminClient
        .from("store_services")
        .select("id,price,cost_usdt,category,name,package_name")
        .eq("auto_price_enabled", true)
        .not("cost_usdt", "is", null)
        .eq("category", "tiktok");

      if (error) throw new Error("Could not read services: " + error.message);
      // The Binance margin is reserved for TikTok coin recharge packages only.
      services = (data || []).filter((item) =>
        /coin|coins|عملة|عملات|كوينز|شحن\\s*عملات/i.test(
          String(item.name || "") + " " + String(item.package_name || "")
        )
      );
    }

    const now = new Date().toISOString();
    const updates = [];

    for (const service of services) {
      const cost = Number(service.cost_usdt);
      const nextPrice = Math.ceil(cost * rate * (1 + margin / 100));

      if (!Number.isFinite(cost) || cost <= 0 || !Number.isFinite(nextPrice) || nextPrice <= 0) {
        continue;
      }

      const oldPrice = Number(service.price);
      const { error: updateError } = await adminClient
        .from("store_services")
        .update({ price: nextPrice, currency: "EGP" })
        .eq("id", service.id);

      if (updateError) {
        throw new Error("Could not update service " + service.id + ": " + updateError.message);
      }

      if (oldPrice !== nextPrice) {
        const { error: auditError } = await adminClient
          .from("store_price_audit")
          .insert({
            service_id: service.id,
            old_price: oldPrice,
            new_price: nextPrice,
            cost_usdt: cost,
            p2p_rate: rate,
            margin_percent: margin,
          });

        if (auditError) {
          throw new Error("Price changed but audit logging failed: " + auditError.message);
        }
      }

      updates.push({ service_id: service.id, old_price: oldPrice, new_price: nextPrice });
    }

    const { error: saveError } = await adminClient
      .from("store_pricing_settings")
      .update({
        p2p_rate: rate,
        rate_updated_at: now,
        last_error: null,
        updated_at: now,
      })
      .eq("id", true);

    if (saveError) {
      throw new Error("Could not save the latest rate: " + saveError.message);
    }

    return reply({
      success: true,
      rate,
      fiat: settings.fiat || "EGP",
      asset: settings.asset || "USDT",
      trade_type: settings.trade_type || "BUY",
      margin_percent: margin,
      updated_services: updates.length,
      updates,
      rate_updated_at: now,
      note: settings.enabled === true
        ? "Only services with a USDT cost and automatic pricing enabled were updated."
        : "Rate fetched only. Automatic package price changes are disabled.",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("BINANCE PRICING ERROR:", message, error);
    return reply({ error: message || "Unknown pricing error" }, 500);
  }
});
