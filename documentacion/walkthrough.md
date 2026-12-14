# Walkthrough — Avance del Proyecto (Hotel Mortadela)

Registro compartido de la evolución arquitectónica, pantallas asentadas y verificaciones del proyecto **Hotel Mortadela** (Lenguajes IV).

---

## 1. Inicialización del Frontend, Tailwind CSS y Primeras Páginas Públicas

### Stack y Configuración Base
- **Repositorio raíz**: [`.gitignore`](../.gitignore) cubriendo `node_modules/`, `dist/` y archivos `.env`.
- **Frontend (`frontend/`)**: React 19 + Vite 8 + JavaScript (`.jsx`) + `react-router-dom` 7.
- **Framework CSS e íconos**: Tailwind CSS v4 (`tailwindcss` + `@tailwindcss/vite`) y `lucide-react` (reemplazando los CDNs de Font Awesome y Material Symbols de Stitch).
- **Tipografías**: Google Fonts **Cormorant Garamond** (serif editorial) + **Plus Jakarta Sans** (UI funcional) cargadas en [`frontend/index.html`](../frontend/index.html).
- **Tema unificado**: [`frontend/src/index.css`](../frontend/src/index.css) define en `@theme` tanto la paleta `brand-*` del Home como los tokens semánticos de `DESIGN.md` (*Haute Hospitality*), corrigiendo el contraste del Login original de Stitch.

### Layout Público, Imágenes y Páginas (Solo Diseño)
- [`frontend/src/main.jsx`](../frontend/src/main.jsx) y [`frontend/src/App.jsx`](../frontend/src/App.jsx): enrutado con `BrowserRouter`.
- [`frontend/src/layouts/MainLayout.jsx`](../frontend/src/layouts/MainLayout.jsx): envuelve `Header` + `<Outlet />` + `Footer`, y gestiona el scroll suave hacia las secciones `#inicio`, `#habitaciones`, `#servicios`, `#ubicacion` y `#consultas` incluso navegando desde `/login`.
- [`frontend/src/components/Header.jsx`](../frontend/src/components/Header.jsx): cabecera dual (navbar desktop/mobile + barra de utilidades con clima, hora local en vivo y cambio de moneda) y botón **INGRESAR** conectado a `/login`.
- [`frontend/src/components/Footer.jsx`](../frontend/src/components/Footer.jsx): pie de página compartido con enlaces a las secciones de Home.
- [`frontend/src/components/SafeImage.jsx`](../frontend/src/components/SafeImage.jsx): renderizado seguro con fallback editorial degradado si falta una imagen local.
- [`frontend/src/pages/Home.jsx`](../frontend/src/pages/Home.jsx): carrusel con controles y autoplay, barra de consulta de fechas, catálogo de habitaciones, servicios, ubicación y formulario de consultas.
- [`frontend/src/pages/Login.jsx`](../frontend/src/pages/Login.jsx): diseño split editorial con selector visual de pestañas, toggle de visibilidad de contraseña y enlace *Atención Concierge* hacia `/#consultas`.
- **Imágenes del Home** en [`frontend/public/images/`](../frontend/public/images/README.md): copiadas `hero-1.jpg`, `hero-2.jpg`, `hero-3.jpg`, `room-deluxe.jpg`, `room-suite.jpg` y `room-penthouse.jpg` (pendientes: `location-map.jpg` y `login-suite.jpg`).

---

## 2. Adopción de Supabase BaaS (Sin Cookies) y Limpieza de Repositorio

Tras integrar la carpeta [`supabase/`](../supabase/) con la Edge Function [`gestionar-operadores/index.ts`](../supabase/functions/gestionar-operadores/index.ts):
- **Dependencia en su lugar correcto**: instalado `@supabase/supabase-js` dentro de [`frontend/package.json`](../frontend/package.json) (y eliminados `package.json` / `package-lock.json` accidentales de la raíz).
- **Limpieza de arquitectura anterior**: eliminados `backend/README.md` y `frontend/src/services/api.js`.
- **Cliente Supabase centralizado**: creado [`frontend/src/services/supabaseClient.js`](../frontend/src/services/supabaseClient.js) leyendo `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
- **Variables de entorno**: restaurada la plantilla [`frontend/.env.example`](../frontend/.env.example); cada integrante mantiene su `frontend/.env` local ignorado por [`frontend/.gitignore`](../frontend/.gitignore).

---

## 3. Portal de Operadores (Diseño y Navegación Provisional)

### Estructura Asentada
- [`frontend/src/index.css`](../frontend/src/index.css): completados los tokens semánticos restantes de `DESIGN.md` (`error`, `error-container`, `tertiary-fixed`, `outline-variant`, `on-secondary-container`) y `.ambient-shadow`.
- [`frontend/src/layouts/OperatorLayout.jsx`](../frontend/src/layouts/OperatorLayout.jsx): barra superior unificada (`Hotel Mortadela · Portal de Operadores`, perfil y `Cerrar Sesión` → `/login`) + barra lateral colapsable en desktop y drawer móvil.
- [`frontend/src/pages/Login.jsx`](../frontend/src/pages/Login.jsx): agregado el botón provisional **"Entrar como operador"** (marcado como *Temporal* para eliminarlo al conectar Auth) apuntando a `/operador/habitaciones`.
- **Pantallas del Portal Operador** (`frontend/src/pages/operador/`):
  - [`MapaHabitaciones.jsx`](../frontend/src/pages/operador/MapaHabitaciones.jsx) (`/operador/habitaciones`): filtros de piso, estado y tipo + mapa por plantas y panel de selección rápida.
  - [`GestionReservas.jsx`](../frontend/src/pages/operador/GestionReservas.jsx) (`/operador/reservas`): métricas, buscador/filtros, tabla de reservas, modal de **Detalle y Procesar Pago** con selector real de método de pago y modal separado de **Liberar reserva**.
  - [`ControlHabitaciones.jsx`](../frontend/src/pages/operador/ControlHabitaciones.jsx) (`/operador/control-habitaciones`): contadores dinámicos, filtros, tarjetas de apertura/cierre y tabla de registro reciente de movimientos.
  - [`ResponderMail.jsx`](../frontend/src/pages/operador/ResponderMail.jsx) (`/operador/consultas`): buscador, chips de estado, bandeja de entrada, vista de detalle, plantillas rápidas y compositor de respuesta.

### Correcciones Visuales Aplicadas sobre los HTML de Stitch
- Unificación de cabecera, sidebar y botón *Cerrar Sesión* en un solo layout compartido.
- Separación del modal de *Liberar reserva* respecto al modal de *Detalle / Procesar Pago* (en Stitch salían mezclados y con montos fijos).
- Corrección de desbordes de texto (`101`/`103`/`105`/`301` en el Mapa, KPI `28` en Reservas, badge *Mantenimiento* y `<select>` de plantillas en Responder mail).

---

## Verificaciones Ejecutadas

| Etapa | Comando | Resultado |
| --- | --- | --- |
| Linter (`frontend`) | `npm --prefix frontend run lint` | Exitoso (0 errores, 0 warnings) |
| Build de producción (`frontend`) | `npm --prefix frontend run build` | Exitoso en `1.89s` (`dist/assets/*.css` `92.57 kB`, `*.js` `1,030.68 kB`) |
| Protección de secretos | `git check-ignore -v frontend/.env` | Confirmado (`frontend/.gitignore:15:.env`) |

---

## 4. Ajustes de Diseño Acordados (Reservas, Consultas y Login Generalizado)

- **[`frontend/src/pages/operador/GestionReservas.jsx`](../frontend/src/pages/operador/GestionReservas.jsx)**:
  - Eliminado *Transferencia Bancaria* del modal de pago para dejar exactamente los 3 métodos de la BD (`tarjeta`, `efectivo`, `mercadopago`) en una grilla de 3 columnas.
  - Confirmado el *Folio de Estadía* sin línea de IVA (mostrando *Total de reserva*, *Total abonado* y *Saldo pendiente* en ARS).
- **[`frontend/src/pages/Home.jsx`](../frontend/src/pages/Home.jsx)**:
  - Agregados los campos **Nombre**, **Apellido** y **Asunto** al formulario de *Consultas & Asistencia*.
- **[`frontend/src/pages/Login.jsx`](../frontend/src/pages/Login.jsx)**:
  - Generalizado el copy para los 3 roles: *Portal Integral*, *Atención Personalizada*, *Bienvenido*, *Acceso al sistema*, nueva bajada descriptiva, pestaña *Ingreso* y campo *Correo Electrónico*.
  - Eliminados el checkbox *Mantener mi sesión activa*, el bloque *Club Mortadela Privilege*, las insignias *Heritage Collection 2026* / *Encriptación 256-Bit SSL* y las leyendas legales, reemplazando el pie por la insignia en globo **Portal Seguro**.
  - Mantenida sin cambios la columna izquierda oscura y el botón provisional *Entrar como operador*.

---

## 5. Portal de Usuario (Huésped) y Categorías Definitivas de Habitaciones

- **Catálogo compartido**: creado [`frontend/src/constants/roomsCatalog.js`](../frontend/src/constants/roomsCatalog.js) con las **4 categorías definitivas** (*Suite Presidencial*, *Suite Deluxe*, *Habitación Superior*, *Habitación Estándar*) y los 6 servicios del hotel.
- **Imágenes definitivas**: copiadas en [`frontend/public/images/`](../frontend/public/images/README.md) (`room-presidencial.jpg`, `room-deluxe.jpg`, `room-superior.jpg`, `room-estandar.jpg`).
- **Actualización de [`frontend/src/pages/Home.jsx`](../frontend/src/pages/Home.jsx)**: la sección *Nuestras Habitaciones* muestra ahora las 4 categorías definitivas en una grilla de 4 columnas (2 en tablet, 1 en móvil).
- **Acceso temporal en [`frontend/src/pages/Login.jsx`](../frontend/src/pages/Login.jsx)**: agregado botón provisional **"Entrar como usuario"** junto a *"Entrar como operador"* (y modo *Registrate* con campos Nombre, Apellido, Email, Teléfono y Contraseña).
- **Layout compartido [`frontend/src/layouts/UserLayout.jsx`](../frontend/src/layouts/UserLayout.jsx)**: topbar + menú lateral colapsable con la versión final completa de los **4 ítems**:
  1. `/usuario/informacion` → [`InformacionUsuario.jsx`](../frontend/src/pages/usuario/InformacionUsuario.jsx)
  2. `/usuario/habitaciones` → [`TiposHabitacionesServicios.jsx`](../frontend/src/pages/usuario/TiposHabitacionesServicios.jsx)
  3. `/usuario/reservar` → [`ReservaHabitacion.jsx`](../frontend/src/pages/usuario/ReservaHabitacion.jsx)
  4. `/usuario/consulta` → [`ConsultaEmail.jsx`](../frontend/src/pages/usuario/ConsultaEmail.jsx)

---

## 6. Portal de Administrador (Diseño y Navegación Provisional)

- **Tokens visuales**: agregados `--color-secondary-fixed-dim` y `--color-on-secondary-fixed-variant` en [`frontend/src/index.css`](../frontend/src/index.css) para los gráficos y badges del Dashboard.
- **Layout compartido [`frontend/src/layouts/AdminLayout.jsx`](../frontend/src/layouts/AdminLayout.jsx)**: topbar + menú lateral colapsable con los **3 ítems completos** (*Dashboard*, *Gestión de Habitaciones* y *Gestión de Operadores*).
- **Acceso temporal en [`frontend/src/pages/Login.jsx`](../frontend/src/pages/Login.jsx)**: bloque provisional actualizado con botones de acceso rápido para los 3 roles (**Usuario**, **Operador**, **Admin**).
- **Pantallas del Portal Administrador** (`frontend/src/pages/admin/`):
  1. `/admin/dashboard` → [`DashboardAdmin.jsx`](../frontend/src/pages/admin/DashboardAdmin.jsx): selector de período (*Últimos 30 días*, *Este Trimestre*, *Año Actual*), 4 KPIs, gráfico SVG de evolución mensual (barras + tendencia), 2 donuts (*Estado de reservas* y *Rendimiento por Operador: Mails*), barras de ingresos por unidad de negocio y tabla de rendimiento por tipo de habitación.
  2. `/admin/habitaciones` → [`GestionHabitacionesAdmin.jsx`](../frontend/src/pages/admin/GestionHabitacionesAdmin.jsx): contadores en vivo, búsqueda/filtros por categoría y estado, tabla CRUD y modal crear/editar habitación.
  3. `/admin/operadores` → [`GestionOperadoresAdmin.jsx`](../frontend/src/pages/admin/GestionOperadoresAdmin.jsx): contadores en vivo, búsqueda/filtros por turno y estado, tabla CRUD y modal crear/editar operador.

---

## 7. Fase 1: Conexión Funcional de la Pantalla Home

### Base de Datos y Edge Function (`supabase/`)
- **[`supabase/sql/04_rpc_disponibilidad.sql`](../supabase/sql/04_rpc_disponibilidad.sql)**: función RPC pública `public.consultar_disponibilidad(p_tipo, p_ingreso, p_egreso)` (`SECURITY DEFINER`, permisos `anon` y `authenticated`, validación con fecha local de Buenos Aires) que verifica disponibilidad por tipo de habitación y rango de fechas sin exponer datos privados de `public.reservas`.
- **[`supabase/functions/enviar-consulta/index.ts`](../supabase/functions/enviar-consulta/index.ts)**: Edge Function opcional (Opción A con Resend) que lee `RESEND_API_KEY` y `CONSULTAS_DESTINO_EMAIL` desde los secretos de Supabase (sin correos hardcodeados en el código).

### Servicios, Catálogo e Imágenes HD
- **Imágenes HD (`1024×576 px`)**: reemplazadas `room-presidencial.jpg`, `room-deluxe.jpg`, `room-superior.jpg` y `room-estandar.jpg` en [`frontend/public/images/`](../frontend/public/images/README.md), mejorando la nitidez tanto en Home como en el Portal Usuario.
- **[`frontend/src/constants/roomsCatalog.js`](../frontend/src/constants/roomsCatalog.js)**: alineado `dbTipo` exacto con `02_cambios_bd.sql` (`'Suite presidencial'`, `'Suite deluxe'`, `'Habitación superior'`, `'Habitación estándar'`), tarifas estrictamente en **ARS** y helper `formatARS`.
- **[`frontend/src/services/externalApisService.js`](../frontend/src/services/externalApisService.js)**: integración en vivo con **Open-Meteo** (clima de Buenos Aires Capital / CABA) y **DolarApi** (cotizaciones informativas USD, EUR y BRL en ARS) con caché de 15 minutos en `sessionStorage`.
- **[`frontend/src/services/disponibilidadService.js`](../frontend/src/services/disponibilidadService.js)**: lectura de tarifas base desde `public.habitaciones` y consulta de disponibilidad vía RPC `consultar_disponibilidad`.
- **[`frontend/src/services/consultasService.js`](../frontend/src/services/consultasService.js)**: agregada `enviarConsultaPublica()`, que persiste en `public.consultas` (`estado: 'pendiente'`) e invoca de forma no bloqueante a la Edge Function `enviar-consulta`.

### Componentes y Pantallas Conectadas
- **[`frontend/src/components/DatePickerInput.jsx`](../frontend/src/components/DatePickerInput.jsx)**: calendario reutilizable con estética *Haute Hospitality* (meses/días en español, formato `DD/MM/YYYY`, dirección de popover configurable y cierre con `Escape`/clic externo) listo para reutilizar en formularios de fechas posteriores.
- **[`frontend/src/components/HotelLocationMap.jsx`](../frontend/src/components/HotelLocationMap.jsx)**: mapa interactivo con **Leaflet** (`leaflet` instalado en `frontend/package.json`) centrado en **Av. Corrientes entre Maipú y Esmeralda, CABA** con marcadores para el hotel y el **Obelisco**.
- **[`frontend/src/components/Header.jsx`](../frontend/src/components/Header.jsx)**: header secundario conectado al clima en tiempo real de **Buenos Aires (CABA)**, reloj en zona horaria argentina y cotizaciones informativas en ARS.
- **[`frontend/src/components/Footer.jsx`](../frontend/src/components/Footer.jsx)**: dirección actualizada a Av. Corrientes entre Maipú y Esmeralda y eliminada la sección *Club Privilegio*.
- **[`frontend/src/pages/Home.jsx`](../frontend/src/pages/Home.jsx)**: barra de consulta con `DatePickerInput` + selector de *Tipo de habitación* + modal de disponibilidad con enlace a `/login`, tarifas en ARS desde Supabase, mapa interactivo con destaque al Obelisco (sin botón de Google Maps) y formulario *Consultas & Asistencia* conectado a Supabase.

---

## 8. Fase 2: Inicio de Sesión, Autenticación Real y Rutas Protegidas

### Scripts SQL Archivados (`supabase/sql/`)
- **[`supabase/sql/05_nacionalidad_perfiles.sql`](../supabase/sql/05_nacionalidad_perfiles.sql)**: agrega `nacionalidad text` a `public.perfiles` y actualiza `public.handle_new_user()` preservando `contrasena` (`03_columna_contrasena.sql`).
- **[`supabase/sql/06_rpc_login_publico.sql`](../supabase/sql/06_rpc_login_publico.sql)**: funciones RPC `SECURITY DEFINER` (`anon` y `authenticated`):
  - `public.localizar_reserva(p_codigo, p_apellido)`: consulta segura por Código de Reserva + Apellido del titular (insensible a mayúsculas y tildes).
  - `public.verificar_correo_registrado(p_email)`: verifica si un correo corresponde a un perfil activo antes de enviar el OTP de recuperación.
- **[`supabase/sql/07_perfiles_staff_prueba.sql`](../supabase/sql/07_perfiles_staff_prueba.sql)**: script para configurar los 2 perfiles de prueba del staff tras crearlos en *Authentication → Users → Add user*:
  - **Administrador**: `admin@hotelmortadela.com` / `Admin123!` (`Elena Vance`, rol `administrador`)
  - **Operador**: `operador@hotelmortadela.com` / `Operador123!` (`Lucía Fernández`, rol `operador`)

### Capa de Autenticación, Nacionalidad y Rutas Protegidas
- **[`frontend/src/constants/nationalities.js`](../frontend/src/constants/nationalities.js)** y **[`frontend/src/components/NationalitySelect.jsx`](../frontend/src/components/NationalitySelect.jsx)**: selector buscable reutilizable con **30 países frecuentes** (incluyendo Argentina) + opción aparte **"Otro"** que despliega un campo opcional (guardando `"Otro"` si queda vacío).
- **[`frontend/src/services/authService.js`](../frontend/src/services/authService.js)**: autenticación (`loginWithPassword`, `registerUsuario`, `logoutSession`), traductor completo al español (`translateAuthError`), consulta rápida `localizarReservaPublica`, y recuperación por OTP en 3 pasos (`solicitarOtpRecuperacion` → `verificarOtpRecuperacion` → `actualizarContrasenaRecuperada` sincronizando `perfiles.contrasena`).
- **[`frontend/src/context/AuthContext.jsx`](../frontend/src/context/AuthContext.jsx)**, **[`frontend/src/context/useAuth.js`](../frontend/src/context/useAuth.js)** y **[`frontend/src/components/ProtectedRoute.jsx`](../frontend/src/components/ProtectedRoute.jsx)**: estado global de sesión JWT (sin cookies), soporte `isRecoveryFlow` y protección de rutas por rol (`usuario`, `operador`, `administrador`).
- **[`frontend/src/pages/Login.jsx`](../frontend/src/pages/Login.jsx)**:
  - Formularios controlados con `noValidate`, `key` única por modo y `changeViewMode()` que limpia todos los campos y errores al alternar entre *Ingreso*, *Código de Reserva*, *Registro* y *Recuperar contraseña*.
  - Validaciones inline 100% en español acordes al diseño *Haute Hospitality*.
  - Modal de **Resumen de Estadía** por Código de Reserva + Apellido destacando **Piso** y **Número de Habitación**.
  - Flujo guiado de **Recuperar contraseña** en 3 pasos con código OTP de 6 dígitos, cronómetro de **5 minutos (`05:00`)** y botón *Reenviar código* habilitado a los **60 segundos**.
  - Eliminados los botones provisionales de acceso rápido.
- **[`frontend/src/main.jsx`](../frontend/src/main.jsx)**, **[`frontend/src/App.jsx`](../frontend/src/App.jsx)**, **[`frontend/src/components/Header.jsx`](../frontend/src/components/Header.jsx)**, **[`frontend/src/layouts/UserLayout.jsx`](../frontend/src/layouts/UserLayout.jsx)**, **[`frontend/src/layouts/OperatorLayout.jsx`](../frontend/src/layouts/OperatorLayout.jsx)** y **[`frontend/src/layouts/AdminLayout.jsx`](../frontend/src/layouts/AdminLayout.jsx)**: conectado `AuthProvider`, rutas protegidas por rol, botón dinámico `MI PORTAL` / `INGRESAR`, nombre/rol reales del usuario autenticado y cierre de sesión real (`signOut`).

---

## 9. Fase 3: Conectividad del Portal de Usuario (`reserva_servicios`, Efectivo y Mercado Pago)

### Base de Datos y Edge Functions (`supabase/`)
- **[`supabase/sql/08_servicios_oficiales_y_rpc_reserva.sql`](../supabase/sql/08_servicios_oficiales_y_rpc_reserva.sql)**:
  - Sincroniza los **4 servicios oficiales** con sus precios diarios en ARS (`Spa Holístico & Sauna` \$25.000, `Restaurante De Autor` \$30.000, `Piscina Climatizada` \$12.000, `Transfer Privado` \$20.000) y limpia los 5 servicios de prueba anteriores si no están referenciados.
  - Crea la RPC segura `public.buscar_opciones_reserva(p_tipo, p_ingreso, p_egreso, p_huespedes)` (`SECURITY DEFINER`, `authenticated`) para buscar disponibilidad de la categoría solicitada y de los otros tipos compatibles por fecha y capacidad sin exponer reservas ajenas.
- **[`supabase/functions/crear-preferencia-mp/index.ts`](../supabase/functions/crear-preferencia-mp/index.ts)**: valida JWT y titularidad de la reserva, arma el detalle desde la BD (alojamiento + `reserva_servicios`), crea la preferencia en **Mercado Pago Checkout Pro** en ARS y registra el pago inicial en `public.pagos` (`estado: 'pendiente'`, `mp_preference_id`).
- **[`supabase/functions/webhook-mp/index.ts`](../supabase/functions/webhook-mp/index.ts)**: verifica el estado real contra la API de Mercado Pago (`GET /v1/payments/{id}`) y actualiza `public.pagos` (`estado: 'aprobado'`), disparando automáticamente `pagos_confirmar_reserva` para confirmar la reserva.

### Catálogo, Servicios y Pantallas Conectadas (`frontend/src/`)
- **[`frontend/src/constants/roomsCatalog.js`](../frontend/src/constants/roomsCatalog.js)**: `HOTEL_SERVICES` unificado a los **4 servicios oficiales de la Home** y helper `getRoomCategoryByDbTipo()`.
- **[`frontend/src/services/usuarioService.js`](../frontend/src/services/usuarioService.js)**: `actualizarPerfilUsuario`, `fetchServiciosDisponibles`, `buscarOpcionesReserva`, `crearReservaConServicios` (inserta `reserva_servicios` con `cantidad = noches` para cumplir `(precio_noche + servicios) * noches` con los triggers de `05_precio_servicios.sql`, más rollback seguro y manejo de `23P01`), `iniciarPagoMercadoPago`, `fetchMisReservasResumen` y `enviarConsultaUsuario`.
- **[`frontend/src/pages/usuario/InformacionUsuario.jsx`](../frontend/src/pages/usuario/InformacionUsuario.jsx)**: saludo con el nombre real del huésped, leyenda recortada, ficha única de *Datos Personales* con *Fecha de registro* integrada (eliminada la tarjeta *Socio*), edición real en `public.perfiles` con `NationalitySelect` y leyenda de hospitalidad reubicada debajo con tipografía agrandada.
- **[`frontend/src/pages/usuario/TiposHabitacionesServicios.jsx`](../frontend/src/pages/usuario/TiposHabitacionesServicios.jsx)**: tarifas ARS en vivo desde BD, aviso destacado de **Wi-Fi y Aire Acondicionado** incluidos en todas las habitaciones y los 4 servicios oficiales con su tarifa diaria en ARS.
- **[`frontend/src/pages/usuario/ReservaHabitacion.jsx`](../frontend/src/pages/usuario/ReservaHabitacion.jsx)**: calendarios `DatePickerInput`, campo *Cantidad de Personas* (1 habitación por reserva, eliminado el botón de agregar múltiples tipos), selector dinámico de los 4 servicios que oculta los ya agregados, modal de disponibilidad principal + recomendaciones alternativas, y flujo de pago en **Efectivo** (comprobante `HM-XXXX` en estado `pendiente` para cobro/liberación por el Operador) o **Mercado Pago Checkout Pro** (redirección y lectura de retorno `?mp_status=...`).
- **[`frontend/src/pages/usuario/ConsultaEmail.jsx`](../frontend/src/pages/usuario/ConsultaEmail.jsx)**: campos **Nombre**, **Apellido** y **Correo Electrónico** precargados y bloqueados (`readOnly disabled`), selector opcional de reserva propia `HM-XXXX`, validaciones en español y registro real en `public.consultas`.

---

## 10. Mejoras de Seguimiento del Huésped, Retorno Mercado Pago y Correos

### Edge Functions y Plantillas (`supabase/`)
- **[`supabase/functions/mp-retorno/index.ts`](../supabase/functions/mp-retorno/index.ts)** y **[`supabase/functions/crear-preferencia-mp/index.ts`](../supabase/functions/crear-preferencia-mp/index.ts)**: puente HTTPS público para `back_urls` (sin `auto_return`) que habilita el botón **"Volver al sitio"** en Mercado Pago incluso cuando el frontend corre en `http://localhost:5173`, redirigiendo al usuario a `/usuario/reservar?tab=mis-reservas&mp_status=...&codigo=HM-XXXX`.
- **[`supabase/functions/enviar-respuesta-mail/index.ts`](../supabase/functions/enviar-respuesta-mail/index.ts)**: Edge Function autenticada (staff) que envía al correo del huésped la respuesta del Operador usando **Gmail SMTP (`nodemailer`)** con diseño *Haute Hospitality* y actualiza `public.respuestas_consulta.enviado_por_correo = true`.
- **[`supabase/templates/reset_password.html`](../supabase/templates/reset_password.html)**: plantilla HTML editorial *Haute Hospitality* (compatible con Gmail) lista para pegar en *Supabase Dashboard → Authentication → Email Templates → Reset Password* con el asunto `Código de verificación · Hotel Mortadela`.

### Pantallas y Servicios (`frontend/src/`)
- **[`frontend/src/services/usuarioService.js`](../frontend/src/services/usuarioService.js)**: agregadas `fetchMisReservasDetalladas`, `cancelarReservaPropia` y `fetchMisConsultas`.
- **[`frontend/src/services/consultasService.js`](../frontend/src/services/consultasService.js)** y **[`frontend/src/pages/operador/ResponderMail.jsx`](../frontend/src/pages/operador/ResponderMail.jsx)**: `responderConsulta()` guarda en BD y además dispara `enviar-respuesta-mail`, mostrando confirmación e insignia `Enviada por correo` en cada respuesta.
- **[`frontend/src/pages/usuario/ReservaHabitacion.jsx`](../frontend/src/pages/usuario/ReservaHabitacion.jsx)**: agregado switch **Nueva Reserva / Ver mis reservas** con código, estado, piso/habitación, desglose de servicios, saldo en ARS y acciones de **Pagar con Mercado Pago** o **Cancelar reserva** en reservas pendientes.
- **[`frontend/src/pages/usuario/ConsultaEmail.jsx`](../frontend/src/pages/usuario/ConsultaEmail.jsx)**: agregado switch **Nueva Consulta / Ver mis consultas** para consultar el historial, el estado de cada consulta y las respuestas recibidas del hotel.

---

## 11. Menú Unificado del Portal de Administrador (Admin + Usuario + Operador)

- **[`frontend/src/App.jsx`](../frontend/src/App.jsx)**: anidadas las 4 pantallas de Usuario bajo `/admin/usuario/*` y las 4 pantallas de Operador bajo `/admin/operador/*` dentro de `AdminLayout` (protegidas por `ProtectedRoute allowedRoles={['administrador']}`), manteniendo `/usuario/*` y `/operador/*` aislados para sus roles respectivos.
- **[`frontend/src/layouts/AdminLayout.jsx`](../frontend/src/layouts/AdminLayout.jsx)**: menú lateral organizado en 3 secciones con separadores titulados (**Menú de Administrador**, **Menú Usuario** y **Menú Operador**), scroll interno independiente y soporte en modo colapsado y móvil.
- **[`frontend/src/pages/usuario/TiposHabitacionesServicios.jsx`](../frontend/src/pages/usuario/TiposHabitacionesServicios.jsx)** y **[`frontend/src/pages/operador/MapaHabitaciones.jsx`](../frontend/src/pages/operador/MapaHabitaciones.jsx)**: actualizadas las navegaciones internas a rutas relativas (`relative="path"`) para permanecer dentro de `AdminLayout` cuando navega un administrador.
- **[`frontend/src/pages/usuario/ReservaHabitacion.jsx`](../frontend/src/pages/usuario/ReservaHabitacion.jsx)**, **[`frontend/src/services/usuarioService.js`](../frontend/src/services/usuarioService.js)**, **[`supabase/functions/crear-preferencia-mp/index.ts`](../supabase/functions/crear-preferencia-mp/index.ts)** y **[`supabase/functions/mp-retorno/index.ts`](../supabase/functions/mp-retorno/index.ts)**: propagación segura de `returnPath` en lista blanca (`/usuario/reservar` o `/admin/usuario/reservar`) para el retorno desde Mercado Pago.
