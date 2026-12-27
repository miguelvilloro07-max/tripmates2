# Activar el buscador de vuelos

1. Crea una cuenta gratuita en https://serpapi.com y copia tu **API Key** (Dashboard). No la pegues en GitHub ni en el código.
2. Supabase > **SQL Editor**: ejecuta `supabase/fase9.sql` una sola vez.
3. Supabase > **Edge Functions > Secrets**: añade `SERPAPI_KEY` con tu clave.
4. **Edge Functions > Deploy a new function > Via Editor**:
   - Nombre: `flights` (exactamente).
   - En `index.ts` pega `supabase/functions/flights/index.ts`.
   - **Add file**, llámalo `core.ts` y pega `supabase/functions/flights/core.ts`.
   - Pulsa **Deploy**.
5. En los ajustes de la función, desactiva **Verify JWT with legacy secret**. La función comprueba la sesión ella misma.
6. Sube a GitHub el resto del ZIP, incluido `public/airports.json`.
7. Prueba: Explorar > Vuelos. Haz una búsqueda y compara el precio con Google Flights.

Si falla, mira **Edge Functions > flights > Logs**.

## Límites (se cambian en `take_flight_search`, en fase9.sql)
12 búsquedas por usuario cada 24 h, 45 por hora y 240 al mes para todos. SerpApi gratis: 250 al mes y 50 por hora.

Lista de aeropuertos: datos públicos de https://ourairports.com (aeropuertos grandes y medianos con vuelos regulares).
