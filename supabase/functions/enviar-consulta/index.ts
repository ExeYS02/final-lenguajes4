// Edge Function pública para notificar consultas enviadas desde la Home vía Resend.
// Desplegar con: supabase functions deploy enviar-consulta --no-verify-jwt
// Secretos requeridos en Supabase:
//   supabase secrets set RESEND_API_KEY=re_TU_API_KEY
//   supabase secrets set CONSULTAS_DESTINO_EMAIL=correo-destino@ejemplo.com

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const jsonResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

interface ConsultaMailPayload {
  nombre?: string;
  email?: string;
  asunto?: string;
  mensaje?: string;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    const destinoEmail = Deno.env.get("CONSULTAS_DESTINO_EMAIL");

    if (!resendApiKey || !destinoEmail) {
      return jsonResponse(
        {
          ok: false,
          skipped: true,
          message:
            "RESEND_API_KEY o CONSULTAS_DESTINO_EMAIL no configurados en los secretos de Supabase.",
        },
        200
      );
    }

    const payload = (await req.json()) as ConsultaMailPayload;
    const nombre = (payload.nombre ?? "").trim();
    const email = (payload.email ?? "").trim();
    const asunto = (payload.asunto ?? "").trim();
    const mensaje = (payload.mensaje ?? "").trim();

    if (!nombre || !email || !asunto || !mensaje) {
      return jsonResponse({ error: "Todos los campos son obligatorios." }, 400);
    }

    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Hotel Mortadela <onboarding@resend.dev>",
        to: [destinoEmail],
        reply_to: email,
        subject: `[Consulta Web] ${asunto}`,
        html: `
          <div style="font-family: Georgia, serif; color: #1A1817; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #E6DCCE; border-radius: 12px; background: #FDFBF7;">
            <p style="font-family: sans-serif; font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: #8C6D4F; margin: 0 0 8px;">
              Hotel Mortadela · Nueva Consulta Web
            </p>
            <h2 style="margin: 0 0 16px; font-weight: 500;">${escapeHtml(asunto)}</h2>
            <p style="font-family: sans-serif; font-size: 14px; margin: 0 0 6px;"><strong>Remitente:</strong> ${escapeHtml(nombre)}</p>
            <p style="font-family: sans-serif; font-size: 14px; margin: 0 0 16px;"><strong>Email:</strong> ${escapeHtml(email)}</p>
            <div style="font-family: sans-serif; font-size: 14px; line-height: 1.6; background: #FFFFFF; padding: 16px; border-radius: 8px; border: 1px solid #E6DCCE; white-space: pre-wrap;">
              ${escapeHtml(mensaje)}
            </div>
          </div>
        `,
      }),
    });

    if (!resendRes.ok) {
      const errText = await resendRes.text();
      return jsonResponse({ error: `Error Resend: ${errText}` }, 502);
    }

    const result = await resendRes.json();
    return jsonResponse({ ok: true, id: result.id });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error interno";
    return jsonResponse({ error: message }, 500);
  }
});
