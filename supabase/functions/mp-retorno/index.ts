// Edge Function pública (puente HTTPS) para el retorno desde Mercado Pago Checkout Pro.
// Permite que el botón "Volver al sitio" de Mercado Pago funcione incluso cuando
// el frontend corre localmente en http://localhost:5173.
// Desplegar con:
//   npx supabase functions deploy mp-retorno --no-verify-jwt

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const ALLOWED_RETURN_PATHS = new Set([
  "/usuario/reservar",
  "/admin/usuario/reservar",
]);

function normalizeStatus(rawStatus: string): string {
  const lower = String(rawStatus || "").trim().toLowerCase();
  if (lower === "approved" || lower === "success") return "approved";
  if (lower === "pending" || lower === "in_process") return "pending";
  if (lower === "failure" || lower === "rejected" || lower === "cancelled") {
    return "failure";
  }
  return "";
}

Deno.serve((req: Request): Response => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const frontendUrl = (
    Deno.env.get("FRONTEND_URL") || "http://localhost:5173"
  ).replace(/\/+$/, "");

  const incomingUrl = new URL(req.url);
  const rawStatus =
    incomingUrl.searchParams.get("mp_status") ||
    incomingUrl.searchParams.get("collection_status") ||
    incomingUrl.searchParams.get("status") ||
    "";
  const codigo = (incomingUrl.searchParams.get("codigo") || "").trim();
  const rawReturnPath = (incomingUrl.searchParams.get("return_path") || "").trim();
  const safeReturnPath = ALLOWED_RETURN_PATHS.has(rawReturnPath)
    ? rawReturnPath
    : "/usuario/reservar";

  const normalizedStatus = normalizeStatus(rawStatus);
  const destination = new URL(`${frontendUrl}${safeReturnPath}`);
  destination.searchParams.set("tab", "mis-reservas");

  if (normalizedStatus) {
    destination.searchParams.set("mp_status", normalizedStatus);
  }
  if (codigo) {
    destination.searchParams.set("codigo", codigo);
  }

  return new Response(null, {
    status: 302,
    headers: {
      Location: destination.toString(),
      "Cache-Control": "no-store",
    },
  });
});
