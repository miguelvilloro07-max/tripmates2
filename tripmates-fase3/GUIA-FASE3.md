# Guía de la fase 3

1. Supabase > SQL Editor: pega `supabase/fase3.sql` y pulsa **Run** (una sola vez). No repitas `schema.sql`.
2. Sube los archivos del ZIP a tu repositorio respetando las carpetas y espera el tic verde en **Actions**.
3. Prueba con dos cuentas del mismo viaje (deben ver las mismas propuestas) y una tercera sin invitación (no debe ver nada).

## Límites de OpenStreetMap
- [Política de Nominatim](https://operations.osmfoundation.org/policies/nominatim/): máximo 1 petición por segundo sumando a todos los usuarios, solo búsquedas lanzadas por una persona, sin autocompletar, citando OpenStreetMap. Tú eres responsable de cumplirla. Puede retirar el acceso.
- Overpass: [servidores compartidos](https://wiki.openstreetmap.org/wiki/Overpass_API), a veces saturados. Sirven para un grupo de amigos, no para una app masiva.

Las propuestas no se editan: se borran y se crean de nuevo. Cualquier miembro puede borrarlas.
