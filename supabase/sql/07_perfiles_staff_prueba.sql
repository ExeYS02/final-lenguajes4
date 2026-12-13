-- =====================================================================
-- 07_perfiles_staff_prueba.sql
-- Configura los perfiles de prueba del staff: 1 Administrador y 1 Operador.
--
-- PASOS PREVIOS (en Supabase Dashboard -> Authentication -> Users -> Add user):
--   1. Crear usuario Administrador (marcar "Auto Confirm User"):
--        Email:      admin@hotelmortadela.com
--        Contraseña: Admin123!
--   2. Crear usuario Operador (marcar "Auto Confirm User"):
--        Email:      operador@hotelmortadela.com
--        Contraseña: Operador123!
--
-- Luego ejecutar este script UNA vez en el SQL Editor (requiere haber
-- corrido antes 05_nacionalidad_perfiles.sql).
-- Al ejecutarse en el SQL Editor, auth.uid() es null, por lo que el trigger
-- proteger_rol permite asignar los roles de staff.
-- =====================================================================

-- 1. Perfil Administrador
update public.perfiles
set
  nombre       = 'Elena',
  apellido     = 'Vance',
  telefono     = '+54 11 4321-0001',
  nacionalidad = 'Argentina',
  rol          = 'administrador',
  activo       = true,
  contrasena   = 'Admin123!'
where lower(email) = 'admin@hotelmortadela.com';

-- 2. Perfil Operador
update public.perfiles
set
  nombre       = 'Lucía',
  apellido     = 'Fernández',
  telefono     = '+54 11 4321-0002',
  nacionalidad = 'Argentina',
  rol          = 'operador',
  activo       = true,
  contrasena   = 'Operador123!'
where lower(email) = 'operador@hotelmortadela.com';

-- Verificación: deberían aparecer 2 filas con sus roles asignados
select email, nombre, apellido, rol, nacionalidad, activo
from public.perfiles
where lower(email) in ('admin@hotelmortadela.com', 'operador@hotelmortadela.com')
order by rol;
