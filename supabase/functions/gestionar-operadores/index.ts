// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs

import { createClient } from "@supabase/supabase-js";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

interface OperadorPayload {
  accion?: string;
  id?: string;
  email?: string;
  password?: string;
  nombre?: string;
  apellido?: string;
  telefono?: string;
  activo?: boolean;
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceRoleKey) {
      return json({ error: "Faltan variables de entorno de Supabase" }, 500);
    }

    const admin = createClient(supabaseUrl, serviceRoleKey);

    // 1. Verificar que quien llama es administrador
    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!token) return json({ error: "No autenticado" }, 401);

    const { data: { user }, error: authError } = await admin.auth.getUser(token);
    if (authError || !user) return json({ error: "No autenticado" }, 401);

    const { data: yo, error: yoError } = await admin
      .from("perfiles")
      .select("rol")
      .eq("id", user.id)
      .single();
    if (yoError || yo?.rol !== "administrador") {
      return json({ error: "Solo administradores" }, 403);
    }

    // 2. Ejecutar la acción pedida
    let b: OperadorPayload;
    try {
      b = (await req.json()) as OperadorPayload;
    } catch {
      return json({ error: "Cuerpo JSON inválido" }, 400);
    }
    if (!b || typeof b !== "object" || Array.isArray(b)) {
      return json({ error: "Cuerpo JSON inválido" }, 400);
    }

    switch (b.accion) {
      case "listar": {
        const { data, error } = await admin
          .from("perfiles")
          .select("*")
          .eq("rol", "operador");
        return error ? json({ error: error.message }, 400) : json({ data });
      }
      case "crear": {
        if (!b.email || !b.password) {
          return json({ error: "Email y contraseña requeridos" }, 400);
        }
        const { data, error } = await admin.auth.admin.createUser({
          email: b.email,
          password: b.password,
          email_confirm: true,
          user_metadata: {
            nombre: b.nombre,
            apellido: b.apellido,
            telefono: b.telefono,
            contrasena: b.password,
          },
        });
        if (error) return json({ error: error.message }, 400);

        const { error: profileError } = await admin
          .from("perfiles")
          .update({ rol: "operador" })
          .eq("id", data.user.id);
        if (profileError) return json({ error: profileError.message }, 400);

        return json({ ok: true, id: data.user.id });
      }
      case "actualizar": {
        if (!b.id) return json({ error: "ID requerido" }, 400);
        const { error } = await admin
          .from("perfiles")
          .update({
            nombre: b.nombre,
            apellido: b.apellido,
            telefono: b.telefono,
            activo: b.activo,
          })
          .eq("id", b.id)
          .eq("rol", "operador");
        return error ? json({ error: error.message }, 400) : json({ ok: true });
      }
      case "eliminar": {
        if (!b.id) return json({ error: "ID requerido" }, 400);
        const { error } = await admin.auth.admin.deleteUser(b.id);
        return error ? json({ error: error.message }, 400) : json({ ok: true });
      }
      default:
        return json({ error: "Acción inválida" }, 400);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error interno";
    return json({ error: message }, 500);
  }
});
