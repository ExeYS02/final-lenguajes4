# Backend (Node.js + Express + Supabase)

Carpeta reservada para el servidor API del proyecto (Fase 2). Toda conexión a Supabase, variables secretas (`.env`) y lógica de negocio vivirá exclusivamente acá.

## Comandos para inicializarlo cuando pasemos a la Fase 2

```powershell
cd backend
npm init -y
npm install express cors dotenv @supabase/supabase-js
```

> Si más adelante definimos autenticación con cookies `HttpOnly`, agregaremos también `cookie-parser`.

## Scripts sugeridos en `backend/package.json`

Con Node 24 no hace falta instalar `nodemon`:

```json
{
  "main": "server.js",
  "scripts": {
    "dev": "node --watch server.js",
    "start": "node server.js"
  }
}
```

## Estructura objetivo

```text
backend/
├── .env               # Nunca versionado (ignorado por /.gitignore)
├── .env.example       # Plantilla de variables sin valores reales
├── package.json
├── server.js          # Punto de entrada de Express
├── config/            # Conexión a Supabase (supabase.js)
├── middlewares/       # Middlewares de Express (ej. auth)
├── routes/            # Definición de endpoints REST
├── controllers/       # Manejo de req/res y códigos HTTP
└── services/          # Lógica de negocio y consultas a Supabase
```
