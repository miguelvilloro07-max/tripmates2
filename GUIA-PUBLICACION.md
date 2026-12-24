# Publicar TripMates (paso a paso, todo gratis)

## 1. GitHub
Crea una cuenta en https://github.com y un repositorio **público** llamado `tripmates2` (si usas otro nombre, cambia `base` en `vite.config.ts`). Si ya lo tienes, pasa al punto 2.

## 2. Supabase
En https://supabase.com crea un proyecto **Free** en región europea. Guarda la contraseña de la base de datos solo para ti.

## 3. Migraciones
En **SQL Editor > New query**, pega cada archivo entero y pulsa **Run**, en este orden y **una sola vez cada uno**:
`schema.sql`, `fase3.sql`, `fase4.sql`, `fase5.sql`, `fase6.sql`, `fase8.sql` (la fase 7 no tiene).
Para saber cuáles ya tienes, mira en **Table Editor**: `trips` (schema), `proposals` (3), `polls` (4), `expenses` (5), `entries` (6), columna `invite_expires` en `trips` (8).
No ejecutes nunca `tests/rls.sql` en Supabase.

## 4. Autenticación y direcciones
- **Authentication > Sign In / Providers > Email**: desactiva **Confirm email** (el correo gratuito de Supabase no sirve para enviar a tus amigos).
- **Authentication > URL Configuration**:
  - Site URL: `https://TU-USUARIO.github.io/tripmates2/`
  - Redirect URLs: esa misma y `http://localhost:5173/tripmates2/`

## 5. Variables
En GitHub: **Settings > Secrets and variables > Actions > Variables > New repository variable**.
- `VITE_SUPABASE_URL`: la Project URL (botón **Connect** de Supabase).
- `VITE_SUPABASE_PUBLISHABLE_KEY`: la clave que empieza por `sb_publishable_`.

**Nunca** pongas la clave `secret` ni `service_role` en GitHub ni en el código.

## 6. Publicar
1. **Settings > Pages > Source: GitHub Actions**.
2. Descomprime el ZIP. En **Add file > Upload files**, arrastra su contenido y pulsa **Commit changes**.
3. Las carpetas y archivos que empiezan por punto a veces no se suben. Abre `.github/workflows/deploy.yml` en GitHub, pulsa el lápiz y pega el del ZIP (debe tener un paso `npm test`). Haz igual con `.gitignore` (**Add file > Create new file**).
4. En **Actions**, espera el tic verde. Si está rojo, abre el paso que falla y copia el error.

## 7. Instalar
- **Android (Chrome):** abre la web, ve a **Perfil > Instalar app** (o menú ⋮ > Instalar app).
- **iPhone (Safari):** botón Compartir > **Añadir a pantalla de inicio**. Abre el icono e inicia sesión de nuevo.

## 8. Invitar amigos
Abre el viaje y pulsa **Copiar enlace**. Cada amigo lo abre, se registra y pulsa **Unirme al viaje**.
La invitación dura 7 días. Quien creó el viaje puede generar otra o anularla. Si abren el enlace antes de registrarse y no aparece el botón, que lo vuelvan a abrir.

## 9. Búsqueda directa de vuelos y alojamientos
TripMates consulta Google Flights y Google Hotels mediante SerpApi desde Supabase Edge Functions. La API key privada se guarda en Supabase y nunca se incluye en el frontend ni en variables `VITE_*`. Amadeus retiró su portal Self-Service; no uses sus instrucciones antiguas para esta integración.

1. Crea una cuenta en [SerpApi](https://serpapi.com/) y localiza tu **API Key** en el panel. Revisa allí las cuotas, la prueba disponible y los precios actuales antes de usarla: cada búsqueda puede consumir consultas de tu plan.
2. En Supabase, abre **Project Settings > Edge Functions > Secrets** y añade `SERPAPI_API_KEY` con esa clave.
3. En una terminal, inicia sesión en Supabase CLI (`npx supabase login`), enlaza el proyecto con el Project Ref de **Project Settings > General** (`npx supabase link --project-ref TU_PROJECT_REF`) y despliega:
   - `npx supabase functions deploy search-flights`
   - `npx supabase functions deploy search-stays`
4. Despliega también `npx supabase functions deploy search-activities` para habilitar la búsqueda de actividades en Google Maps dentro de TripMates. Recarga la app e inicia sesión en un viaje. Vuelos requieren códigos IATA; alojamientos buscan por ciudad. Desde los resultados puedes guardar ofertas. En **Explorar > Actividades** puedes elegir Google Maps dentro de la app o OpenStreetMap como alternativa.

La compra no se realiza en TripMates: los resultados son informativos, pueden cambiar y se comparan/reservan fuera de la app. No compartas la API key por chat ni la subas a GitHub.

## Recuerda
- Supabase Free pausa el proyecto tras una semana sin uso: se reactiva desde su panel.
- No hay recuperación de contraseña dentro de la app.
