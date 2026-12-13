// Edge Function pública (webhook) para recibir confirmaciones de pago desde Mercado Pago.
// Desplegar con:
//   supabase functions deploy webhook-mp --no-verify-jwt
// Al aprobar un pago en public.pagos, el trigger pagos_confirmar_reserva
// pasa automáticamente public.reservas.estado de 'pendiente' a 'confirmada'.

import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const jsonResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

function mapMpStatus(mpStatus: string): "pendiente" | "aprobado" | "rechazado" | "reembolsado" {
  switch (String(mpStatus || "").toLowerCase()) {
    case "approved":
      return "aprobado";
    case "rejected":
    case "cancelled":
      return "rechazado";
    case "refunded":
    case "charged_back":
      return "reembolsado";
    default:
      return "pendiente";
  }
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const mpAccessToken = Deno.env.get("MP_ACCESS_TOKEN");

    if (!supabaseUrl || !serviceRoleKey || !mpAccessToken) {
      return jsonResponse({ error: "Variables de entorno incompletas." }, 500);
    }

    const url = new URL(req.url);
    const queryTopic = url.searchParams.get("topic") || url.searchParams.get("type") || "";
    const queryDataId = url.searchParams.get("data.id") || url.searchParams.get("id") || "";

    let body: Record<string, unknown> = {};
    if (req.method === "POST") {
      try {
        body = (await req.json()) as Record<string, unknown>;
      } catch {
        body = {};
      }
    }

    const eventType = String(body.type || body.topic || queryTopic || "").toLowerCase();
    const nestedData = body.data as Record<string, unknown> | undefined;
    const rawResource = String(body.resource || "");
    const resourceId = rawResource.includes("/") ? rawResource.split("/").pop() || "" : "";

    const paymentId = String(nestedData?.id || queryDataId || resourceId || "").trim();

    // Responder 200 a eventos que no sean de pago para que Mercado Pago no reintente
    if (!paymentId || (eventType && !eventType.includes("payment"))) {
      return jsonResponse({ ok: true, ignored: true });
    }

    // 1. Consultar el estado real directamente a la API de Mercado Pago
    const mpRes = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`, {
      headers: {
        Authorization: `Bearer ${mpAccessToken}`,
      },
    });

    if (!mpRes.ok) {
      const errText = await mpRes.text();
      return jsonResponse({ error: `No se pudo verificar el pago en MP: ${errText}` }, 502);
    }

    const payment = await mpRes.json();
    const reservaId = String(payment.external_reference || "").trim();
    if (!reservaId) {
      return jsonResponse({ ok: true, skipped: "Sin external_reference" });
    }

    const nuevoEstado = mapMpStatus(payment.status);
    const monto = Number(payment.transaction_amount || 0);
    const mpPaymentIdStr = String(payment.id || paymentId);

    const admin = createClient(supabaseUrl, serviceRoleKey);

    // 2. Buscar pago existente de Mercado Pago para esta reserva
    const { data: existingPago } = await admin
      .from("pagos")
      .select("id")
      .eq("reserva_id", reservaId)
      .eq("metodo", "mercadopago")
      .order("fecha_pago", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingPago?.id) {
      const { error: updateErr } = await admin
        .from("pagos")
        .update({
          estado: nuevoEstado,
          mp_payment_id: mpPaymentIdStr,
          ...(monto > 0 ? { monto } : {}),
          fecha_pago: new Date().toISOString(),
        })
        .eq("id", existingPago.id);

      if (updateErr) {
        return jsonResponse({ error: updateErr.message }, 500);
      }
    } else if (monto > 0) {
      const { error: insertErr } = await admin.from("pagos").insert({
        reserva_id: reservaId,
        monto,
        moneda: "ARS",
        metodo: "mercadopago",
        mp_payment_id: mpPaymentIdStr,
        estado: nuevoEstado,
        fecha_pago: new Date().toISOString(),
      });

      if (insertErr) {
        return jsonResponse({ error: insertErr.message }, 500);
      }
    }

    return jsonResponse({
      ok: true,
      reserva_id: reservaId,
      mp_payment_id: mpPaymentIdStr,
      estado: nuevoEstado,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error interno";
    return jsonResponse({ error: message }, 500);
  }
});
