// Edge Function autenticada (staff) para enviar al correo del huésped la respuesta
// escrita por un Operador/Administrador vía Gmail SMTP (nodemailer) y marcar
// public.respuestas_consulta.enviado_por_correo = true.
//
// Secretos requeridos en Supabase (la misma cuenta Gmail + App Password del OTP):
//   npx supabase secrets set GMAIL_USER=tu-correo@gmail.com
//   npx supabase secrets set GMAIL_PASS=tu-contrasena-de-aplicacion-16-chars
// Desplegar con:
//   npx supabase functions deploy enviar-respuesta-mail --no-verify-jwt

import { createClient } from "jsr:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6.10.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const jsonResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

function escapeHtml(text: string): string {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function buildReplyHtml({
  guestName,
  asunto,
  consultaMensaje,
  respuestaMensaje,
  operadorNombre,
  reservaCodigo,
}: {
  guestName: string;
  asunto: string;
  consultaMensaje: string;
  respuestaMensaje: string;
  operadorNombre: string;
  reservaCodigo: string | null;
}): string {
  const safeGuest = escapeHtml(guestName || "Estimado huésped");
  const safeAsunto = escapeHtml(asunto);
  const safeOriginal = escapeHtml(consultaMensaje);
  const safeReply = escapeHtml(respuestaMensaje);
  const safeOperator = escapeHtml(operadorNombre || "Equipo de Recepción");
  const safeCodigo = reservaCodigo ? escapeHtml(reservaCodigo) : "";

  return `<!DOCTYPE html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Respuesta a su consulta · Hotel Mortadela</title>
  </head>
  <body style="margin:0;padding:0;background-color:#F4EFE6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1A1817;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F4EFE6;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#FDFBF7;border:1px solid #E6DCCE;border-radius:16px;overflow:hidden;box-shadow:0 12px 32px rgba(26,24,23,0.08);">
            <!-- Cabecera Editorial -->
            <tr>
              <td align="center" style="background-color:#1A1817;padding:32px 28px;border-bottom:3px solid #C5A059;">
                <p style="margin:0 0 8px 0;font-size:10px;letter-spacing:3.5px;text-transform:uppercase;color:#C5A059;font-weight:700;">
                  Boutique &amp; Heritage · Buenos Aires
                </p>
                <h1 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:28px;font-weight:600;letter-spacing:4px;text-transform:uppercase;color:#FFFFFF;">
                  HOTEL MORTADELA
                </h1>
              </td>
            </tr>

            <!-- Cuerpo -->
            <tr>
              <td style="padding:36px 32px 28px 32px;">
                <p style="margin:0 0 6px 0;font-size:11px;letter-spacing:2.4px;text-transform:uppercase;color:#8C6D4F;font-weight:700;">
                  Atención Personalizada · Respuesta Oficial
                </p>
                <h2 style="margin:0 0 18px 0;font-family:Georgia,'Times New Roman',serif;font-size:24px;font-weight:400;color:#1A1817;line-height:1.3;">
                  Re: ${safeAsunto}
                </h2>
                ${
                  safeCodigo
                    ? `<p style="margin:0 0 18px 0;"><span style="display:inline-block;padding:5px 12px;border-radius:999px;background-color:#F1E9DC;border:1px solid #DEC9A4;font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#6E5132;">Reserva ${safeCodigo}</span></p>`
                    : ""
                }
                <p style="margin:0 0 18px 0;font-size:14px;line-height:1.7;color:#3F3A36;">
                  Estimado/a <strong>${safeGuest}</strong>, nuestro equipo ha respondido a su consulta:
                </p>

                <!-- Respuesta destacada -->
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 24px 0;background-color:#FFFFFF;border:1px solid #E6DCCE;border-left:4px solid #C5A059;border-radius:10px;">
                  <tr>
                    <td style="padding:20px 22px;font-size:14px;line-height:1.75;color:#1A1817;white-space:pre-wrap;">${safeReply}</td>
                  </tr>
                </table>

                <p style="margin:0 0 24px 0;font-size:13px;color:#6D665F;">
                  Atendido por: <strong style="color:#1A1817;">${safeOperator}</strong> · Concierge Hotel Mortadela
                </p>

                <!-- Consulta original de referencia -->
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F7F3EC;border:1px solid #EAE0D2;border-radius:10px;">
                  <tr>
                    <td style="padding:16px 18px;">
                      <p style="margin:0 0 6px 0;font-size:10px;letter-spacing:1.8px;text-transform:uppercase;color:#8C6D4F;font-weight:700;">
                        Su consulta original
                      </p>
                      <p style="margin:0;font-size:12px;line-height:1.65;color:#5E5750;white-space:pre-wrap;">${safeOriginal}</p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Pie -->
            <tr>
              <td align="center" style="background-color:#F7F3EC;padding:20px 28px;border-top:1px solid #E6DCCE;">
                <p style="margin:0 0 4px 0;font-size:11px;color:#6D665F;">
                  También puede revisar el historial completo ingresando a su <strong>Portal de Huéspedes</strong>.
                </p>
                <p style="margin:0;font-size:11px;color:#8C837A;">
                  Av. Corrientes entre Maipú y Esmeralda · Ciudad Autónoma de Buenos Aires
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const gmailUser = Deno.env.get("GMAIL_USER");
    const gmailPass = Deno.env.get("GMAIL_PASS");

    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse({ error: "Faltan variables de entorno de Supabase." }, 500);
    }

    const admin = createClient(supabaseUrl, serviceRoleKey);

    // 1. Verificar JWT y rol de staff (operador o administrador)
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

    const { data: staffPerfil, error: staffError } = await admin
      .from("perfiles")
      .select("rol, nombre, apellido")
      .eq("id", user.id)
      .single();

    if (
      staffError ||
      !staffPerfil ||
      !["operador", "administrador"].includes(staffPerfil.rol)
    ) {
      return jsonResponse({ error: "Solo personal autorizado puede enviar respuestas." }, 403);
    }

    // 2. Si faltan secretos de Gmail, avisar sin romper el guardado en BD
    if (!gmailUser || !gmailPass) {
      return jsonResponse(
        {
          ok: false,
          skipped: true,
          message:
            "Faltan configurar los secretos GMAIL_USER y GMAIL_PASS en Supabase para enviar correos.",
        },
        200
      );
    }

    // 3. Leer respuestaId y buscar el registro completo en la BD
    let body: { respuestaId?: string };
    try {
      body = (await req.json()) as { respuestaId?: string };
    } catch {
      return jsonResponse({ error: "Cuerpo JSON inválido." }, 400);
    }

    const respuestaId = String(body?.respuestaId || "").trim();
    if (!respuestaId) {
      return jsonResponse({ error: "Falta respuestaId." }, 400);
    }

    const { data: respuesta, error: respError } = await admin
      .from("respuestas_consulta")
      .select(
        "id, mensaje, fecha_envio, consultas(id, nombre, email, asunto, mensaje, reservas(codigo))"
      )
      .eq("id", respuestaId)
      .single();

    if (respError || !respuesta) {
      return jsonResponse({ error: "No se encontró la respuesta registrada." }, 404);
    }

    const consulta = Array.isArray(respuesta.consultas)
      ? respuesta.consultas[0]
      : respuesta.consultas;

    if (!consulta?.email) {
      return jsonResponse({ error: "La consulta no tiene correo electrónico de destino." }, 400);
    }

    const reservaRel = Array.isArray(consulta.reservas)
      ? consulta.reservas[0]
      : consulta.reservas;
    const reservaCodigo = reservaRel?.codigo || null;

    const operadorNombre =
      `${staffPerfil.nombre ?? ""} ${staffPerfil.apellido ?? ""}`.trim() ||
      "Equipo de Recepción";

    // 4. Enviar correo vía Gmail SMTP (puerto 465 SSL)
    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: {
        user: gmailUser,
        pass: gmailPass,
      },
    });

    const html = buildReplyHtml({
      guestName: consulta.nombre,
      asunto: consulta.asunto,
      consultaMensaje: consulta.mensaje,
      respuestaMensaje: respuesta.mensaje,
      operadorNombre,
      reservaCodigo,
    });

    const plainText = [
      `HOTEL MORTADELA · Respuesta a su consulta`,
      `Asunto: ${consulta.asunto}`,
      reservaCodigo ? `Reserva: ${reservaCodigo}` : "",
      "",
      `Estimado/a ${consulta.nombre}:`,
      "",
      respuesta.mensaje,
      "",
      `Atendido por: ${operadorNombre} — Concierge Hotel Mortadela`,
      "",
      `--- Su consulta original ---`,
      consulta.mensaje,
    ]
      .filter(Boolean)
      .join("\n");

    const info = await transporter.sendMail({
      from: `"Hotel Mortadela" <${gmailUser}>`,
      to: consulta.email,
      replyTo: gmailUser,
      subject: `Re: ${consulta.asunto} · Hotel Mortadela`,
      text: plainText,
      html,
    });

    // 5. Marcar la respuesta como enviada por correo en public.respuestas_consulta
    await admin
      .from("respuestas_consulta")
      .update({ enviado_por_correo: true })
      .eq("id", respuesta.id);

    return jsonResponse({
      ok: true,
      messageId: info.messageId,
      to: consulta.email,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error enviando correo";
    return jsonResponse({ ok: false, error: message }, 502);
  }
});
