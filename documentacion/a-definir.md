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
  - [ ] **Opción A (mantener BD simple):** conservar el `enum` de 3 valores (`abierta`, `cerrada`, `ocupada`), mostrar `abierta` como *Disponible / Abierta* y derivar *Limpieza* o *Mantenimiento* desde el `motivo` guardado en `log_estado_habitacion` (o mostrar simplemente *Cerrada* + motivo).
  - [ ] **Opción B (ampliar `enum`):** agregar `'limpieza'` y `'mantenimiento'` a `public.estado_habitacion` (y ajustar el trigger `preparar_reserva` para impedir reservas si `estado in ('cerrada', 'limpieza', 'mantenimiento')`).

### 1.2 Mapa de habitaciones (`piso`, `mapa_x`, `mapa_y`) y pisos de ejemplo
- **En la BD:** existen `piso`, `mapa_x`, `mapa_y` y `tipo` (en los datos de prueba: `standard`, `suite`, pisos 1 y 2).
- **En el diseño:**
  - *Mapa* agrupa tarjetas por piso (pisos 1 a 3; categorías `Deluxe`, `Suite Jr.`, `Grand Suite`).
  - *Abrir / Cerrar* usa pisos 1 a 4 (incluye `Penthouse`).
- **A definir:**
  - [ ] Definir el listado oficial de categorías (`tipo`) y pisos reales del hotel para que los filtros del Mapa, el Catálogo del Home y el CRUD de Administrador coincidan.
  - [ ] Confirmar si el Mapa se renderiza como grilla ordenada por piso (`piso` + `numero`) o posicionado por coordenadas (`mapa_x`, `mapa_y`).

### 1.3 Fotos de habitaciones y subida de imágenes en el CRUD (Consigna punto 7 y 10.a)
- **En la guía de Supabase:** se propone guardar fotos en carpetas estáticas del proyecto (`img/habitaciones/101.jpg`) sin columna en BD.
- **Inconsistencia:** al crear una habitación nueva desde el **CRUD de Administrador** y validar *"imágenes que se suban"* (requisito del PDF), un frontend estático no puede guardar archivos dentro de su propia carpeta compilada.
- **A definir:**
  - [ ] Agregar columna `imagen_url text` en `public.habitaciones` y crear un bucket público `habitaciones` en **Supabase Storage** (lectura pública, escritura solo `es_admin()`), validando tipo MIME (`jpg/png/webp`) y peso máximo desde el frontend.

---

## 2. Reservas y Pagos (`public.reservas` y `public.pagos`)

### 2.1 Estados de reserva (`enum public.estado_reserva`)
- **En la BD:** `('pendiente', 'confirmada', 'liberada', 'cancelada', 'finalizada')`.
- **En el diseño (*Consultar y liberar reservas*):** aparecen `Confirmada`, `Check-in Pendiente` y `En Estadía`.
- **A definir:**
  - [ ] Mapear etiquetas del diseño a los estados reales de la BD (por ejemplo: `pendiente` → *Pendiente / Check-in Pendiente*, `confirmada` → *Confirmada / En Estadía*, `liberada`, `cancelada`, `finalizada`), o ampliar el `enum` si necesitan distinguir *Confirmada* de *En Estadía*.

### 2.2 Código legible de reserva (`HM-9041`)
- **En la BD:** `reservas.id` es un `uuid` (no existe columna de código corto).
- **En el diseño:** tanto en la tabla de Reservas (`HM-9041`) como en Login (*Código de Reserva*: `MOR-8849-BA`) y Responder mail (`RES-8942`) aparece un código corto legible.
- **A definir:**
  - [ ] Agregar columna `codigo text unique` autogenerada (ej. `HM-0001` mediante secuencia/trigger) en `public.reservas`, o formatear un prefijo con los primeros caracteres del UUID.

### 2.3 Métodos de pago (`pagos.metodo`)
- **En la BD:** `check (metodo in ('mercadopago', 'efectivo', 'tarjeta'))`.
- **En el diseño (Modal *Detalle / Pago*):** incluye además **Transferencia Bancaria**.
- **A definir:**
  - [ ] Agregar `'transferencia'` al `check` de `public.pagos`, o quitar *Transferencia Bancaria* del modal para quedar con los 3 métodos de la BD.

### 2.4 Moneda y cargos adicionales del Folio
- **En la BD:**
  - `pagos.moneda` acepta `'ARS'` y `'USD'` (default `'ARS'`), y los precios de prueba de habitaciones están en ARS (`50000`, `95000`, `120000`).
  - `reservas.total` se calcula automáticamente como `precio_noche × noches` (sin cargos adicionales de Spa/Restaurante ni impuestos aparte).
- **En el diseño:**
  - El Home muestra precios tipo `$210 / noche` y el modal de Pago muestra cargos extra (*Cena Privada*, *Spa*), *IVA 21%* y montos en USD.
- **A definir:**
  - [ ] Unificar la moneda base del sistema (`ARS` o `USD`, con conversión usando la API de cambio de moneda de la barra superior).
  - [ ] Decidir si el Folio de Pago muestra únicamente el total calculado por la reserva (`precio_noche × noches`), o si se agrega una tabla de cargos adicionales.

### 2.5 Seguridad en `UPDATE` de reservas propias y estado al pagar
- **En la BD:**
  - El trigger `reservas_preparar` solo corre `BEFORE INSERT`, mientras la política `res_cancelar_propia` permite al usuario hacer `UPDATE` sobre su reserva `pendiente` sin restringir columnas (`total`, fechas o habitación).
  - Al aprobar un pago (`pagos.estado = 'aprobado'`), conviene confirmar automáticamente `reservas.estado = 'confirmada'`.
- **A definir:**
  - [ ] Agregar trigger `BEFORE UPDATE` en `public.reservas` que impida a usuarios no-staff modificar `total`, fechas o habitación (solo permitir pasar `estado` de `'pendiente'` a `'cancelada'`).
  - [ ] Definir si el paso a `'confirmada'` tras aprobar un pago se hace en trigger SQL o en el servicio/Edge Function de pagos.

---

## 3. Consultas y Responder Mail (`public.consultas` y `public.respuestas_consulta`)

### 3.1 Campos faltantes en el formulario de Consultas del Home
- **En la BD:** `public.consultas` exige `nombre not null`, `email not null`, `asunto not null` y `mensaje not null`.
- **En el diseño ([`Home.jsx`](../frontend/src/pages/Home.jsx)):** el formulario actual solo pide `email` y `mensaje`.
- **A definir:**
  - [ ] Sumar los campos **`Nombre`** y **`Asunto`** al formulario de *Consultas & Asistencia* en `Home.jsx`.

### 3.2 Estado `Urgente`, código de reserva y adjuntos en Responder Mail
- **En la BD:** `estado_consulta` solo acepta `('pendiente', 'respondida')`, y ni `consultas` ni `respuestas_consulta` guardan `reserva_id` ni archivos adjuntos.
- **En el diseño ([`ResponderMail.jsx`](../frontend/src/pages/operador/ResponderMail.jsx)):** aparecen el filtro/badge **Urgente**, la referencia **Reserva: `RES-8942`** y el botón **Adjuntar archivo o folio**.
- **A definir:**
  - [ ] Simplificar la vista a los campos reales de la BD (`pendiente` / `respondida`, sin adjuntos ni reserva obligatoria), **o** ampliar la tabla `consultas` con `urgente boolean` / `reserva_id uuid` (opcional).
  - [ ] Confirmar que al insertar una respuesta en `respuestas_consulta` (o desde la Edge Function de Resend) se actualice automáticamente `consultas.estado = 'respondida'`.

---

## 4. Login, Registro y Roles (`public.perfiles` y Supabase Auth)

### 4.1 Generalización del Login para los 3 roles
- **En la BD:** un mismo inicio de sesión con `email` + `password` (Supabase Auth) autentica a `usuario`, `operador` y `administrador` según `perfiles.rol`.
- **En el diseño ([`Login.jsx`](../frontend/src/pages/Login.jsx)):** los textos están orientados solo a huéspedes (*Acceso a Huéspedes*, *Membresía / Email*, *Código de Reserva*, *Solicitar Membresía*), y actualmente existe un botón **temporal** *"Entrar como operador"*.
- **A definir:**
  - [ ] Ajustar los textos de `Login.jsx` para que sirva de forma clara a los 3 roles (huéspedes, operadores y administradores).
  - [ ] Definir si la pestaña **Código de Reserva** se mantiene (requiere consulta/RPC puntual sin login o con código + email) o se retira para simplificar.
  - [ ] Crear la vista/flujo de **Registro de Usuario** (`nombre`, `apellido`, `telefono`, `email`, `password` → `supabase.auth.signUp`), conectado al botón *Solicitar Membresía / Registrarse*.
  - [ ] Eliminar el botón provisional *"Entrar como operador"* de `Login.jsx` una vez implementado `AuthContext` + `ProtectedRoute` por rol.

---

## 5. Imágenes Pendientes y APIs Web (Consigna punto 7)

- [ ] **Imágenes faltantes en `frontend/public/images/`:** agregar `location-map.jpg` (o reemplazar por mapa interactivo real como Leaflet/Google Maps en `#ubicacion`) y `login-suite.jpg` (foto lateral de `Login.jsx`).
- [ ] **APIs Web (mínimo 2 exigidas por la cátedra):** definir cuáles se integrarán y desde dónde:
  - Clima y temperatura en la barra superior (ej. Open-Meteo).
  - Cotización de monedas USD/EUR/BRL en la barra superior (ej. DolarApi / ExchangeRate).
  - MercadoPago (Edge Function) y Correo / Resend (Edge Function).
  - Mapa interactivo en Ubicación (Leaflet / Google Maps).
