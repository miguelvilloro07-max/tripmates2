# Guía de la fase 2

## 1. Crear Supabase (gratis)
1. Entra en https://supabase.com, crea una cuenta y pulsa **New project** (plan Free, región europea). Guarda la contraseña de la base de datos para ti: no va en el código.
2. Abre **SQL Editor > New query**, pega TODO el archivo `supabase/schema.sql` y pulsa **Run**. Debe salir "Success". Se ejecuta una sola vez.
3. Ve a **Authentication > Sign In / Providers > Email** y **desactiva "Confirm email"**. Guarda.
   (El correo gratuito de Supabase solo envía a los miembros de tu equipo, así que tus amigos no podrían registrarse. A cambio, no se comprueba que el correo sea real.)
4. En **Authentication > URL Configuration**, pon en **Site URL**: `https://miguelvilloro07-max.github.io/tripmates2/`

## 2. Copiar las dos variables
- `VITE_SUPABASE_URL`: la **Project URL** (botón **Connect**, arriba), del tipo `https://xxxx.supabase.co`
- `VITE_SUPABASE_PUBLISHABLE_KEY`: en **Project Settings > API Keys**, la que empieza por `sb_publishable_`

La clave publishable puede verse en la web: los datos los protegen las políticas de seguridad.
**Nunca** uses la clave `secret` ni `service_role`.

## 3. Configurar GitHub
En tu repositorio: **Settings > Secrets and variables > Actions > pestaña Variables > New repository variable**.
Crea las dos variables, con esos nombres exactos.

## 4. Subir los archivos
1. Descomprime el ZIP.
2. En GitHub: **Add file > Upload files**. Arrastra el **contenido** de la carpeta `tripmates2` (no la carpeta en sí).
3. Pulsa **Commit changes**.
4. Comprueba `.github/workflows/deploy.yml` en GitHub: bajo `run: npm run build` debe aparecer `env:` con las dos variables.
   Si no (las carpetas con punto a veces no se suben), ábrelo, pulsa el lápiz, pega el contenido del archivo del ZIP y guarda.
5. En la pestaña **Actions**, espera el tic verde. Abre la web y recarga.

Si creas las variables después de subir: **Actions > Publicar TripMates > Run workflow**.

## 5. Probar
1. Regístrate (contraseña de 8 caracteres o más) y crea un viaje.
2. Copia el enlace de invitación y ábrelo en una ventana de incógnito con otra cuenta.
3. Edita el viaje en una ventana: la otra debe actualizarse sola.
4. Con una tercera cuenta sin invitación no debe verse el viaje.

## Cómo funcionan los permisos
| Acción | Creador | Invitado |
|---|---|---|
| Ver y editar el viaje, invitar | Sí | Sí |
| Eliminar el viaje, expulsar | Sí | No |
| Salir del viaje | No | Sí |

Cuando alguien sale o es expulsado, el código de invitación cambia.

## En tu ordenador (opcional)
Copia `.env.example` como `.env.local`, pon tus valores y ejecuta `npm install` y `npm run dev`.

## Bueno saber
- El plan gratuito pausa el proyecto tras una semana sin uso; se reactiva desde el panel de Supabase.
- Aún no hay recuperación de contraseña (necesita un servicio de correo propio).
