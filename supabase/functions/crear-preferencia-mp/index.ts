// Edge Function autenticada para crear una preferencia de pago de Mercado Pago (Checkout Pro).
// Desplegar con:
//   supabase secrets set MP_ACCESS_TOKEN=TU_ACCESS_TOKEN_DE_PRUEBA
//   supabase secrets set FRONTEND_URL=http://localhost:5173
//   supabase functions deploy crear-preferencia-mp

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

interface CrearPreferenciaPayload {
  reservaId?: string;
  returnPath?: string;
}

const ALLOWED_RETURN_PATHS = new Set([
  "/usuario/reservar",
  "/admin/usuario/reservar",
]);

interface ReservaServicioRow {
  cantidad: number;
  precio_unitario: number;
  servicios: { nombre: string } | { nombre: string }[] | null;
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = (Deno.env.get("SUPABASE_URL") || "").replace(/\/+$/, "");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const mpAccessToken = Deno.env.get("MP_ACCESS_TOKEN");

    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse({ error: "Faltan variables de entorno de Supabase." }, 500);
    }

    if (!mpAccessToken) {
      return jsonResponse(
        {
          error:
            "Mercado Pago todavía no está configurado en Supabase (falta el secreto MP_ACCESS_TOKEN). Su reserva quedó registrada como pendiente.",
          code: "MP_NOT_CONFIGURED",
        },
        503
      );
    }

    const admin = createClient(supabaseUrl, serviceRoleKey);

    // 1. Verificar JWT del usuario autenticado
    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!token) {
      return jsonResponse({ error: "No autenticado." }, 401);
    }

    const {
      data: { user },
      error: authError,
    } = await admin.auth.getUser(token);

    if (authError || !user) {
      return jsonResponse({ error: "Sesión inválida o expirada." }, 401);
    }

    // 2. Leer payload
    let payload: CrearPreferenciaPayload;
    try {
      payload = (await req.json()) as CrearPreferenciaPayload;
    } catch {
      return jsonResponse({ error: "Cuerpo JSON inválido." }, 400);
    }

    const reservaId = String(payload?.reservaId || "").trim();
    const rawReturnPath = String(payload?.returnPath || "").trim();
    const safeReturnPath = ALLOWED_RETURN_PATHS.has(rawReturnPath)
      ? rawReturnPath
      : "/usuario/reservar";
    if (!reservaId) {
      return jsonResponse({ error: "Falta el identificador de la reserva." }, 400);
    }

    // 3. Leer reserva, habitación y servicios directamente desde la BD (nunca confiar en montos del cliente)
    const { data: reserva, error: reservaError } = await admin
      .from("reservas")
      .select(
        "id, codigo, usuario_id, fecha_ingreso, fecha_egreso, total_habitacion, total, estado, habitaciones(numero, piso, tipo, nombre), reserva_servicios(cantidad, precio_unitario, servicios(nombre))"
      )
      .eq("id", reservaId)
      .single();

    if (reservaError || !reserva) {
      return jsonResponse({ error: "No encontramos la reserva solicitada." }, 404);
    }

    if (reserva.usuario_id !== user.id) {
      return jsonResponse({ error: "No tiene permisos sobre esta reserva." }, 403);
    }

    if (reserva.estado !== "pendiente") {
      return jsonResponse(
        { error: `La reserva ${reserva.codigo} ya no se encuentra pendiente de pago.` },
        400
      );
    }

    const totalReserva = Number(reserva.total || 0);
    if (!Number.isFinite(totalReserva) || totalReserva <= 0) {
      return jsonResponse({ error: "El monto total de la reserva no es válido." }, 400);
    }

    const hab = Array.isArray(reserva.habitaciones)
      ? reserva.habitaciones[0]
      : reserva.habitaciones;

    const serviciosRows = (reserva.reserva_servicios ?? []) as ReservaServicioRow[];
    const totalHabitacion = Number(reserva.total_habitacion ?? totalReserva);

    const items: Array<{
      id: string;
      title: string;
      quantity: number;
      unit_price: number;
      currency_id: string;
    }> = [
      {
        id: `hab-${reserva.codigo}`,
        title: `Hotel Mortadela · ${hab?.tipo || "Habitación"} (Hab. ${hab?.numero || "—"}) · Reserva ${reserva.codigo}`,
        quantity: 1,
        unit_price: Number(totalHabitacion.toFixed(2)),
        currency_id: "ARS",
      },
    ];

    for (const srvRow of serviciosRows) {
      const srvMeta = Array.isArray(srvRow.servicios)
        ? srvRow.servicios[0]
        : srvRow.servicios;
      const unitPrice = Number(srvRow.precio_unitario || 0);
      const qty = Number(srvRow.cantidad || 1);
      if (unitPrice > 0 && qty > 0) {
        items.push({
          id: `srv-${reserva.codigo}-${srvMeta?.nombre || "extra"}`,
          title: `Servicio: ${srvMeta?.nombre || "Servicio adicional"} (${qty} ${qty === 1 ? "día" : "días"})`,
          quantity: qty,
          unit_price: Number(unitPrice.toFixed(2)),
          currency_id: "ARS",
        });
      }
    }

    // 4. Crear preferencia en Checkout Pro de Mercado Pago
    // Usamos el puente HTTPS mp-retorno para que Mercado Pago muestre el botón
    // "Volver al sitio" (sin auto_return) incluso cuando FRONTEND_URL es localhost.
    const codigoParam = encodeURIComponent(reserva.codigo);
    const returnPathParam = encodeURIComponent(safeReturnPath);
    const retornoBase = `${supabaseUrl}/functions/v1/mp-retorno`;
    const backUrls = {
      success: `${retornoBase}?mp_status=approved&codigo=${codigoParam}&return_path=${returnPathParam}`,
      pending: `${retornoBase}?mp_status=pending&codigo=${codigoParam}&return_path=${returnPathParam}`,
      failure: `${retornoBase}?mp_status=failure&codigo=${codigoParam}&return_path=${returnPathParam}`,
    };

    const mpBody: Record<string, unknown> = {
      items,
      payer: {
        email: user.email,
      },
      external_reference: reserva.id,
      statement_descriptor: "HOTEL MORTADELA",
      back_urls: backUrls,
      notification_url: `${supabaseUrl}/functions/v1/webhook-mp`,
    };

    const mpRes = await fetch("https://api.mercadopago.com/checkout/preferences", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${mpAccessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(mpBody),
    });

    if (!mpRes.ok) {
      const mpErrText = await mpRes.text();
      return jsonResponse(
        { error: `Error al generar la preferencia de Mercado Pago: ${mpErrText}` },
        502
      );
    }

    const mpData = await mpRes.json();

    // 5. Registrar pago inicial en public.pagos en estado 'pendiente'
    const { error: pagoError } = await admin.from("pagos").insert({
      reserva_id: reserva.id,
      monto: Number(totalReserva.toFixed(2)),
      moneda: "ARS",
      metodo: "mercadopago",
      mp_preference_id: String(mpData.id || ""),
      estado: "pendiente",
    });

    if (pagoError) {
      return jsonResponse(
        { error: `Preferencia creada, pero falló el registro en pagos: ${pagoError.message}` },
        500
      );
    }

    return jsonResponse({
      ok: true,
      preference_id: mpData.id,
      init_point: mpData.init_point,
      sandbox_init_point: mpData.sandbox_init_point,
      is_sandbox: mpAccessToken.startsWith("TEST-"),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error interno";
    return jsonResponse({ error: message }, 500);
  }
});
