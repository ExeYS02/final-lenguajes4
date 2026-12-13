import { supabase } from './supabaseClient';

export const ROLE_HOME_ROUTES = {
  usuario: '/usuario/informacion',
  operador: '/operador/habitaciones',
  administrador: '/admin/dashboard',
};

export const ROLE_LABELS = {
  usuario: 'Usuario',
  operador: 'Operador',
  administrador: 'Administrador',
};

export function getDefaultRouteByRole(rol) {
  return ROLE_HOME_ROUTES[rol] || '/usuario/informacion';
}

export function getRoleLabel(rol) {
  return ROLE_LABELS[rol] || 'Usuario';
}

function createFriendlyError(message) {
  const err = new Error(message);
  err.isTranslated = true;
  return err;
}

/**
 * Traduce cualquier error de Supabase Auth / PostgREST a un mensaje claro en español.
 */
export function translateAuthError(error) {
  if (!error) {
    return 'Ocurrió un error inesperado. Intente nuevamente.';
  }

  if (error.isTranslated && error.message) {
    return error.message;
  }

  const code = String(error.code || '').toLowerCase();
  const message = String(error.message || '').toLowerCase();

  if (
    code === 'invalid_credentials' ||
    message.includes('invalid login credentials')
  ) {
    return 'El correo electrónico o la contraseña son incorrectos.';
  }

  if (
    code === 'email_not_confirmed' ||
    message.includes('email not confirmed')
  ) {
    return 'Debe confirmar su correo electrónico antes de iniciar sesión. Revise su bandeja de entrada.';
  }

  if (
    code === 'user_already_exists' ||
    code === 'email_exists' ||
    message.includes('user already registered') ||
    message.includes('already been registered')
  ) {
    return 'Ya existe una cuenta registrada con ese correo electrónico.';
  }

  if (
    code === 'weak_password' ||
    message.includes('password should be at least')
  ) {
    return 'La contraseña debe tener al menos 6 caracteres.';
  }

  if (
    code === 'same_password' ||
    message.includes('new password should be different')
  ) {
    return 'La nueva contraseña debe ser diferente de su contraseña actual.';
  }

  if (
    code === 'otp_expired' ||
    message.includes('token has expired or is invalid') ||
    message.includes('expired') ||
    message.includes('invalid otp') ||
    message.includes('invalid token')
  ) {
    return 'El código de 6 dígitos es incorrecto o ha expirado. Verifique o solicite uno nuevo.';
  }

  if (
    code === 'over_email_send_rate_limit' ||
    code === 'over_request_rate_limit' ||
    message.includes('rate limit') ||
    message.includes('only request this after') ||
    message.includes('too many requests')
  ) {
    return 'Por seguridad, debe esperar unos segundos antes de solicitar un nuevo correo.';
  }

  if (
    message.includes('unable to validate email address') ||
    message.includes('invalid format') ||
    code === 'validation_failed'
  ) {
    return 'El formato del correo electrónico no es válido.';
  }

  if (code === 'signup_disabled' || message.includes('signups not allowed')) {
    return 'El registro de nuevas cuentas se encuentra deshabilitado temporalmente.';
  }

  if (code === 'user_banned' || message.includes('banned')) {
    return 'Esta cuenta se encuentra suspendida. Comuníquese con la recepción.';
  }

  if (
    message.includes('failed to fetch') ||
    message.includes('network') ||
    message.includes('fetch')
  ) {
    return 'No pudimos comunicarnos con el servidor. Verifique su conexión a internet.';
  }

  return 'No se pudo completar la operación. Verifique los datos e intente nuevamente.';
}

/**
 * Obtiene el perfil del usuario desde public.perfiles.
 * Tolerante si aún no se ejecutó 05_nacionalidad_perfiles.sql (código 42703).
 */
export async function fetchPerfilByUserId(userId) {
  if (!userId) return null;

  const { data, error } = await supabase
    .from('perfiles')
    .select(
      'id, nombre, apellido, email, telefono, nacionalidad, rol, activo, avatar_url, created_at'
    )
    .eq('id', userId)
    .maybeSingle();

  if (error?.code === '42703') {
    const fallback = await supabase
      .from('perfiles')
      .select('id, nombre, apellido, email, telefono, rol, activo, avatar_url, created_at')
      .eq('id', userId)
      .maybeSingle();

    if (fallback.error) {
      throw createFriendlyError(
        'No pudimos cargar los datos de su perfil. Intente nuevamente.'
      );
    }

    return fallback.data ? { ...fallback.data, nacionalidad: null } : null;
  }

  if (error) {
    throw createFriendlyError(
      'No pudimos cargar los datos de su perfil. Intente nuevamente.'
    );
  }

  return data;
}

/**
 * Inicia sesión con correo y contraseña y valida que el perfil esté activo.
 */
export async function loginWithPassword({ email, password }) {
  const cleanEmail = String(email || '').trim().toLowerCase();

  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password,
  });

  if (error) {
    throw createFriendlyError(translateAuthError(error));
  }

  const perfil = await fetchPerfilByUserId(data.user?.id);

  if (!perfil) {
    await supabase.auth.signOut();
    throw createFriendlyError(
      'No encontramos un perfil asociado a esta cuenta. Comuníquese con administración.'
    );
  }

  if (perfil.activo === false) {
    await supabase.auth.signOut();
    throw createFriendlyError(
      'Su cuenta se encuentra deshabilitada. Comuníquese con administración.'
    );
  }

  return {
    session: data.session,
    user: data.user,
    perfil,
  };
}

/**
 * Registra un nuevo cliente (rol 'usuario' por trigger handle_new_user).
 */
export async function registerUsuario({
  nombre,
  apellido,
  email,
  telefono,
  nacionalidad,
  password,
}) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanNombre = String(nombre || '').trim();
  const cleanApellido = String(apellido || '').trim();
  const cleanTelefono = String(telefono || '').trim();
  const cleanNacionalidad = String(nacionalidad || 'Otro').trim() || 'Otro';

  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password,
    options: {
      data: {
        nombre: cleanNombre,
        apellido: cleanApellido,
        telefono: cleanTelefono,
        nacionalidad: cleanNacionalidad,
        contrasena: password,
      },
    },
  });

  if (error) {
    throw createFriendlyError(translateAuthError(error));
  }

  // Cuando Confirm email está activo y el correo ya existe, Supabase devuelve identities: []
  if (
    data?.user &&
    Array.isArray(data.user.identities) &&
    data.user.identities.length === 0
  ) {
    throw createFriendlyError(
      'Ya existe una cuenta registrada con ese correo electrónico.'
    );
  }

  if (data.session && data.user) {
    const perfil = await fetchPerfilByUserId(data.user.id);
    return {
      requiresEmailConfirmation: false,
      session: data.session,
      user: data.user,
      perfil,
    };
  }

  return {
    requiresEmailConfirmation: true,
    session: null,
    user: data.user,
    perfil: null,
  };
}

/**
 * Cierra la sesión activa en Supabase.
 */
export async function logoutSession() {
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw createFriendlyError(translateAuthError(error));
  }
}

/**
 * Consulta pública de una reserva por Código (HM-XXXX) y Apellido del titular.
 * Usa la RPC segura public.localizar_reserva (06_rpc_login_publico.sql).
 */
export async function localizarReservaPublica({ codigo, apellido }) {
  const cleanCodigo = String(codigo || '').trim().toUpperCase();
  const cleanApellido = String(apellido || '').trim();

  const { data, error } = await supabase.rpc('localizar_reserva', {
    p_codigo: cleanCodigo,
    p_apellido: cleanApellido,
  });

  if (error) {
    if (
      error.code === 'PGRST202' ||
      error.message?.includes('localizar_reserva')
    ) {
      throw createFriendlyError(
        'Falta ejecutar el script supabase/sql/06_rpc_login_publico.sql en el SQL Editor de Supabase.'
      );
    }
    throw createFriendlyError(translateAuthError(error));
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row) {
    throw createFriendlyError(
      'No encontramos ninguna reserva que coincida con ese código y apellido. Verifique los datos ingresados.'
    );
  }

  return {
    codigo: row.codigo,
    estado: row.estado,
    fechaIngreso: row.fecha_ingreso,
    fechaEgreso: row.fecha_egreso,
    noches: Number(row.noches ?? 0),
    cantHuespedes: Number(row.cant_huespedes ?? 1),
    total: Number(row.total ?? 0),
    totalAbonado: Number(row.total_abonado ?? 0),
    huespedNombre: row.huesped_nombre || cleanApellido,
    habitacionNumero: row.habitacion_numero,
    habitacionPiso: Number(row.habitacion_piso ?? 1),
    habitacionNombre: row.habitacion_nombre,
    habitacionTipo: row.habitacion_tipo,
  };
}

/**
 * Paso 1 de recuperación: verifica que el correo corresponda a un cliente activo
 * y solicita el envío del código OTP de 6 dígitos vía Supabase Auth.
 */
export async function solicitarOtpRecuperacion(email) {
  const cleanEmail = String(email || '').trim().toLowerCase();

  const { data: existe, error: rpcError } = await supabase.rpc(
    'verificar_correo_registrado',
    {
      p_email: cleanEmail,
    }
  );

  if (rpcError) {
    if (
      rpcError.code === 'PGRST202' ||
      rpcError.message?.includes('verificar_correo_registrado')
    ) {
      throw createFriendlyError(
        'Falta ejecutar el script supabase/sql/06_rpc_login_publico.sql en el SQL Editor de Supabase.'
      );
    }
    throw createFriendlyError(translateAuthError(rpcError));
  }

  if (!existe) {
    throw createFriendlyError(
      'No encontramos ninguna cuenta activa asociada a ese correo electrónico.'
    );
  }

  const { error: resetError } =
    await supabase.auth.resetPasswordForEmail(cleanEmail);

  if (resetError) {
    throw createFriendlyError(translateAuthError(resetError));
  }

  return { ok: true, email: cleanEmail };
}

/**
 * Paso 2 de recuperación: verifica el código OTP de 6 dígitos contra Supabase Auth
 * y establece la sesión temporal de recuperación.
 */
export async function verificarOtpRecuperacion({ email, token }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanToken = String(token || '').replace(/\D/g, '');

  const { data, error } = await supabase.auth.verifyOtp({
    email: cleanEmail,
    token: cleanToken,
    type: 'recovery',
  });

  if (error) {
    throw createFriendlyError(translateAuthError(error));
  }

  return {
    session: data.session,
    user: data.user,
  };
}

/**
 * Paso 3 de recuperación: actualiza la contraseña en Supabase Auth, sincroniza
 * la columna académica public.perfiles.contrasena y cierra la sesión temporal.
 */
export async function actualizarContrasenaRecuperada({ userId, newPassword }) {
  const { data, error } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (error) {
    throw createFriendlyError(translateAuthError(error));
  }

  const targetId = userId || data?.user?.id;
  if (targetId) {
    // Sincronización best-effort con la columna académica 03_columna_contrasena.sql
    await supabase
      .from('perfiles')
      .update({ contrasena: newPassword })
      .eq('id', targetId);
  }

  await supabase.auth.signOut();
  return { ok: true };
}
