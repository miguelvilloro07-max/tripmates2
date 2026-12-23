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
Las búsquedas dentro de TripMates usan Amadeus a través de Supabase Edge Functions; la clave privada nunca se coloca en el frontend ni en variables `VITE_*`.

1. Crea una aplicación en [Amadeus for Developers](https://developers.amadeus.com/) y obtén `Client ID` y `Client Secret`. Empieza con credenciales de prueba; sus resultados son de prueba y no equivalen a disponibilidad de producción.
2. En Supabase, abre **Project Settings > Edge Functions > Secrets** y añade:
   - `AMADEUS_CLIENT_ID`
   - `AMADEUS_CLIENT_SECRET`
   - `AMADEUS_BASE_URL` con `https://test.api.amadeus.com` para pruebas (o `https://api.amadeus.com` cuando tengas acceso de producción).
3. En una terminal, instala/inicia sesión en Supabase CLI (`npx supabase login`), enlaza el proyecto con el Project Ref de **Project Settings > General** (`npx supabase link --project-ref TU_PROJECT_REF`) y despliega:
   - `npx supabase functions deploy search-flights`
   - `npx supabase functions deploy search-stays`
4. Vuelve a cargar TripMates e inicia sesión en un viaje. Los vuelos necesitan códigos IATA de origen y destino; los alojamientos buscan por ciudad. Desde los resultados puedes guardar una oferta en las propuestas del viaje.

La compra no se realiza en TripMates: los resultados son informativos, pueden cambiar y se comparan/reservan en el proveedor. No compartas el `Client Secret` por chat ni lo subas a GitHub.

## Recuerda
- Supabase Free pausa el proyecto tras una semana sin uso: se reactiva desde su panel.
- No hay recuperación de contraseña dentro de la app.
