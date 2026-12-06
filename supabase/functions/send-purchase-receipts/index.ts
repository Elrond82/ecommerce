import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const RECEIPT_EMAIL = "xyairx1@gmail.com";
const SENDER = { name: "NODO", email: RECEIPT_EMAIL };

type Body = {
  orderId?: string;
  buyerSubject?: string;
  buyerBody?: string;
  sellerSubject?: string;
  sellerBody?: string;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get("BREVO_API_KEY");
    if (!apiKey) {
      return json({ error: "Falta la clave de Brevo" }, 500);
    }

    const body = (await req.json()) as Body;
    const messages = [
      { subject: body.buyerSubject, text: body.buyerBody },
      { subject: body.sellerSubject, text: body.sellerBody },
    ].filter((message) => message.subject && message.text);

    if (messages.length === 0) {
      return json({ error: "No hay comprobantes para enviar" }, 400);
    }

    const results = [];
    for (const message of messages) {
      const res = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "api-key": apiKey,
          "content-type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify({
          sender: SENDER,
          to: [{ email: RECEIPT_EMAIL, name: "Yair" }],
          subject: message.subject,
          textContent: message.text,
        }),
      });
      const data = await res.json().catch(() => ({}));
      results.push({
        ok: res.ok,
        message: typeof data.message === "string" ? data.message : null,
      });
    }

    const ok = results.every((result) => result.ok);
    if (ok && body.orderId) {
      const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
      const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
      if (supabaseUrl && serviceKey) {
        const admin = createClient(supabaseUrl, serviceKey);
        await admin.from("order_notifications").update({ email_sent: true }).eq("order_id", body.orderId);
      }
    }

    return json({ ok, results }, ok ? 200 : 502);
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "No se pudo enviar el mail" }, 500);
  }
});

function json(payload: unknown, status: number) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
