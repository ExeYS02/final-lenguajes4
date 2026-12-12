# Puntos a Definir — Inconsistencias entre Diseño y Base de Datos (Supabase)

Este documento reúne los desajustes detectados entre las pantallas diseñadas actualmente en `frontend/` y el esquema/lógica planteada en la guía de **Supabase**, junto con opciones concretas para definir en equipo antes de conectar la funcionalidad real.

---

## 1. Habitaciones (`public.habitaciones` y `public.log_estado_habitacion`)

### 1.1 Estados de habitación (`enum public.estado_habitacion`)
- **En la BD:** `('abierta', 'cerrada', 'ocupada')`.
- **En el diseño:**
  - *Consultar habitaciones (Mapa)* muestra 4 estados: `Disponible`, `Ocupada`, `Limpieza`, `Mantenimiento`.
  - *Abrir / Cerrar Habitación* muestra: `Abierta`, `Cerrada`, `Cerrada / Limpieza`, `Cerrada / Mantenimiento`.
- **A definir:**

  - [ ] **Opción B (ampliar `enum`):** agregar `'limpieza'` y `'mantenimiento'` a `public.estado_habitacion` (y ajustar el trigger `preparar_reserva` para impedir reservas si `estado in ('cerrada', 'limpieza', 'mantenimiento')`).
XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX( Añadir a columnas )
### 1.2 Mapa de habitaciones (`piso`, `mapa_x`, `mapa_y`) y pisos de ejemplo
- **En la BD:** existen `piso`, `mapa_x`, `mapa_y` y `tipo` (en los datos de prueba: `standard`, `suite`, pisos 1 y 2).
- **En el diseño:**
  - *Mapa* agrupa tarjetas por piso (pisos 1 a 3; categorías `Deluxe`, `Suite Jr.`, `Grand Suite`).
  - *Abrir / Cerrar* usa pisos 1 a 4 (incluye `Penthouse`).
- **A definir:**
  - [ ] Definir el listado oficial de categorías (`tipo`) y pisos reales del hotel para que los filtros del Mapa, el Catálogo del Home y el CRUD de Administrador coincidan.
  - [ ] Confirmar si el Mapa se renderiza como grilla ordenada por piso (`piso` + `numero`) o posicionado por coordenadas (`mapa_x`, `mapa_y`).
XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX( Usar solo piso + numero, usar nombres Suite presidencial, Suite deluxe, habitacion superior y habitacion estandar )

---

## 2. Reservas y Pagos (`public.reservas` y `public.pagos`)



### 2.2 Código legible de reserva (`HM-9041`)
- **En la BD:** `reservas.id` es un `uuid` (no existe columna de código corto).
- **En el diseño:** tanto en la tabla de Reservas (`HM-9041`) como en Login (*Código de Reserva*: `MOR-8849-BA`) y Responder mail (`RES-8942`) aparece un código corto legible.
- **A definir:**
  - [ ] Agregar columna `codigo text unique` autogenerada (ej. `HM-0001` mediante secuencia/trigger) en `public.reservas`, o formatear un prefijo con los primeros caracteres del UUID.
XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX( armar el codigo unico legible mediante trigger )



### 2.5 Seguridad en `UPDATE` de reservas propias y estado al pagar
- **En la BD:**
  - El trigger `reservas_preparar` solo corre `BEFORE INSERT`, mientras la política `res_cancelar_propia` permite al usuario hacer `UPDATE` sobre su reserva `pendiente` sin restringir columnas (`total`, fechas o habitación).
  - Al aprobar un pago (`pagos.estado = 'aprobado'`), conviene confirmar automáticamente `reservas.estado = 'confirmada'`.
- **A definir:**
  - [ ] Agregar trigger `BEFORE UPDATE` en `public.reservas` que impida a usuarios no-staff modificar `total`, fechas o habitación (solo permitir pasar `estado` de `'pendiente'` a `'cancelada'`).
  - [ ] Definir si el paso a `'confirmada'` tras aprobar un pago se hace en trigger SQL o en el servicio/Edge Function de pagos.
XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX ( agregar trigger BEFORE UPDATE )
XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX ( agregar trigger para cambio automatico en reserva a "confirmada" tras la aceptacion del pago )
---

## 3. Consultas y Responder Mail (`public.consultas` y `public.respuestas_consulta`)


### 3.2 Estado `Urgente`, código de reserva y adjuntos en Responder Mail
- **En la BD:** `estado_consulta` solo acepta `('pendiente', 'respondida')`, y ni `consultas` ni `respuestas_consulta` guardan `reserva_id` ni archivos adjuntos.
- **En el diseño ([`ResponderMail.jsx`](../frontend/src/pages/operador/ResponderMail.jsx)):** aparecen el filtro/badge **Urgente**, la referencia **Reserva: `RES-8942`** y el botón **Adjuntar archivo o folio**.
- **A definir:**
  - [ ] Simplificar la vista a los campos reales de la BD (`pendiente` / `respondida`, sin adjuntos ni reserva obligatoria), **o** ampliar la tabla `consultas` con `urgente boolean` / `reserva_id uuid` (opcional).
  - [ ] Confirmar que al insertar una respuesta en `respuestas_consulta` (o desde la Edge Function de Resend) se actualice automáticamente `consultas.estado = 'respondida'`.
  XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX ( añadir estado urgente, añadir los codigos de reservas e implementar trigger para que se actualize automaticamente el estado de la consulta a respondida cuando se inserte una respuesta en respuestas consultas )

