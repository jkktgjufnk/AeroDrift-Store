import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  try {
    const input = await req.json();
    const customer = input?.customer ?? {};
    const order = input?.order ?? {};
    const fields = {
      name: String(customer.name ?? "").trim(),
      phone: String(customer.phone ?? "").trim(),
      address: String(customer.address ?? "").trim(),
      note: String(customer.note ?? "").trim().slice(0, 500),
      variant: String(order.variant ?? "").trim(),
      size: String(order.size ?? "").trim(),
      quantity: Number(order.quantity),
    };

    if (fields.name.length < 2 || fields.phone.length < 6 || fields.address.length < 5 ||
        !fields.variant || !/^3[9]|4[0-5]$/.test(fields.size) ||
        !Number.isInteger(fields.quantity) || fields.quantity < 1 || fields.quantity > 10) {
      return json({ error: "Please enter a valid name, phone, delivery address, size and quantity." }, 400);
    }

    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceKey) return json({ error: "Order service is not configured yet." }, 503);

    const supabase = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data, error } = await supabase.rpc("create_aerodrift_order", {
      p_customer_name: fields.name,
      p_phone: fields.phone,
      p_address: fields.address,
      p_note: fields.note,
      p_variant: fields.variant,
      p_size: fields.size,
      p_quantity: fields.quantity,
    });

    if (error) {
      const safeMessage = /stock|size|colour|color|unavailable|quantity/i.test(error.message)
        ? error.message
        : "We could not place the order. Please try again.";
      return json({ error: safeMessage }, 400);
    }

    return json({ ok: true, order: data });
  } catch (_error) {
    return json({ error: "Invalid request." }, 400);
  }
});
