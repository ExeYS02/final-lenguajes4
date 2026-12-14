import { supabase } from './supabaseClient';

export const CONSULTA_STATUS_META = {
  urgente: {
    label: 'Urgente',
    badge: 'bg-error-container text-on-error-container',
  },
  pendiente: {
    label: 'Sin responder',
    badge: 'bg-secondary-fixed text-on-secondary-fixed',
  },
  respondida: {
    label: 'Respondida',
    badge: 'bg-surface-container text-on-surface-variant',
  },
};

export const CONSULTA_FILTER_CHIPS = [
  { id: 'all', label: 'Todos' },
  { id: 'pendiente', label: 'Sin responder' },
  { id: 'respondida', label: 'Respondidos' },
  { id: 'urgente', label: 'Urgentes' },
];

const CONSULTA_SELECT =
  'id, usuario_id, reserva_id, nombre, email, asunto, mensaje, estado, created_at, reservas(codigo), respuestas_consulta(id, mensaje, operador_id, fecha_envio, enviado_por_correo, perfiles(nombre, apellido))';

/**
 * Consulta mensajes de huéspedes en Supabase aplicando filtro por estado y búsqueda textual.
 */
export async function fetchConsultas({
  estado = 'all',
  busqueda = '',
} = {}) {
  let query = supabase
    .from('consultas')
    .select(CONSULTA_SELECT)
    .order('created_at', { ascending: false });

  if (estado !== 'all') {
    query = query.eq('estado', estado);
  }

  const sanitizedSearch = busqueda.trim().replace(/[,%()]/g, '');
  if (sanitizedSearch) {
    const reservasRes = await supabase
      .from('reservas')
      .select('id')
      .ilike('codigo', `%${sanitizedSearch}%`);

    const reservaIds = (reservasRes.data ?? []).map((r) => r.id);

    const orClauses = [
      `nombre.ilike.%${sanitizedSearch}%`,
      `email.ilike.%${sanitizedSearch}%`,
      `asunto.ilike.%${sanitizedSearch}%`,
      `mensaje.ilike.%${sanitizedSearch}%`,
    ];

    if (reservaIds.length > 0) {
      orClauses.push(`reserva_id.in.(${reservaIds.join(',')})`);
    }

    query = query.or(orClauses.join(','));
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(error.message || 'No se pudieron consultar los mensajes.');
  }

  return (data ?? []).map((item) => ({
    ...item,
    respuestas_consulta: [...(item.respuestas_consulta ?? [])].sort(
      (a, b) => new Date(a.fecha_envio) - new Date(b.fecha_envio)
    ),
  }));
}

/**
 * Registra una respuesta en public.respuestas_consulta y asegura estado 'respondida'.
 */
export async function responderConsulta({ consultaId, mensaje }) {
  const cleanMessage = mensaje.trim();
  if (!cleanMessage) {
    throw new Error('Escribe una respuesta antes de enviar.');
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const payload = {
    consulta_id: consultaId,
    mensaje: cleanMessage,
    ...(user?.id ? { operador_id: user.id } : {}),
  };

  const { data: inserted, error: insertError } = await supabase
    .from('respuestas_consulta')
    .insert(payload)
    .select('id, consulta_id, mensaje, fecha_envio')
    .maybeSingle();

  if (insertError) {
    throw new Error(
      insertError.message || 'No se pudo guardar la respuesta en la base de datos.'
    );
  }

  if (!inserted) {
    throw new Error(
      'No tienes permisos o una sesión activa de operador para responder consultas.'
    );
  }

  // Respaldo explícito por si el trigger automático aún no actualiza consultas.estado
  await supabase
    .from('consultas')
    .update({ estado: 'respondida' })
    .eq('id', consultaId)
    .neq('estado', 'respondida');

  // Enviar notificación al correo del huésped vía Edge Function enviar-respuesta-mail
  // (no bloquea ni revierte el guardado ya realizado en la base de datos)
  let emailEnviado = false;
  let emailAviso = '';
  try {
    const { data: mailData, error: mailError } =
      await supabase.functions.invoke('enviar-respuesta-mail', {
        body: { respuestaId: inserted.id },
      });

    if (!mailError && mailData?.ok) {
      emailEnviado = true;
    } else if (mailData?.message) {
      emailAviso = mailData.message;
    } else if (mailError) {
      emailAviso =
        'La respuesta se guardó en la base, pero no se pudo enviar el correo (verifique el despliegue de enviar-respuesta-mail y los secretos GMAIL_USER / GMAIL_PASS).';
    }
  } catch {
    emailAviso =
      'La respuesta se guardó en la base, pero la función de correo aún no está disponible.';
  }

  return {
    ...inserted,
    emailEnviado,
    emailAviso,
  };
}

/**
 * Registra una consulta desde la pantalla pública Home en public.consultas
 * e intenta notificar vía Edge Function enviar-consulta (Resend) si está desplegada.
 */
export async function enviarConsultaPublica({
  nombre,
  apellido,
  email,
  asunto,
  mensaje,
}) {
  const fullName = `${(nombre ?? '').trim()} ${(apellido ?? '').trim()}`.trim();
  const cleanEmail = (email ?? '').trim();
  const cleanAsunto = (asunto ?? '').trim();
  const cleanMensaje = (mensaje ?? '').trim();

  if (!fullName || !cleanEmail || !cleanAsunto || !cleanMensaje) {
    throw new Error('Complete todos los campos antes de enviar la consulta.');
  }

  const { error: insertError } = await supabase.from('consultas').insert({
    nombre: fullName,
    email: cleanEmail,
    asunto: cleanAsunto,
    mensaje: cleanMensaje,
    estado: 'pendiente',
  });

  if (insertError) {
    throw new Error(
      insertError.message || 'No se pudo registrar su consulta en el sistema.'
    );
  }

  // Notificación opcional vía Edge Function + Resend (no bloquea el guardado en Supabase)
  let emailNotificado = false;
  try {
    const { data, error: fnError } = await supabase.functions.invoke(
      'enviar-consulta',
      {
        body: {
          nombre: fullName,
          email: cleanEmail,
          asunto: cleanAsunto,
          mensaje: cleanMensaje,
        },
      }
    );
    if (!fnError && data?.ok) {
      emailNotificado = true;
    }
  } catch {
    // Si la Edge Function aún no está desplegada, la consulta ya quedó guardada en Supabase
  }

  return { ok: true, emailNotificado };
}
