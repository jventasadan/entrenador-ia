# Cuentas de usuario (Supabase) — puesta en marcha

La app ya trae el inicio de sesión, la pantalla de "cuenta pendiente de validación" y la copia de datos en la nube.
Está **apagada** hasta que rellenes los datos de tu proyecto de Supabase (mientras tanto funciona como hasta ahora, sin cuentas).

## 1. Crear el proyecto
1. En https://supabase.com crea un proyecto nuevo (región UE, por ejemplo Frankfurt, por privacidad).
2. SQL Editor → pega todo `supabase/schema.sql` → Run.

## 2. Ajustes de autenticación (Authentication)
- **Providers → Email**: activado. **Confirm email: DESACTIVADO** (la validación la haces tú, no el usuario).
- **URL Configuration**:
  - Site URL: `https://jventasadan.github.io/entrenador-ia/`
  - Redirect URLs: añade `https://jventasadan.github.io/entrenador-ia/` (sirve para el enlace de "he olvidado mi contraseña").
- Password: longitud mínima 8.

## 3. Que te llegue el aviso a J.ventas.adan@gmail.com (sin n8n)
Se usa una función de Supabase + Resend (gratis hasta 100 correos al día).
1. Crea una cuenta en https://resend.com **con el correo J.ventas.adan@gmail.com** (así puede enviarte avisos sin configurar dominio).
2. En Resend: API Keys → crea una y cópiala.
3. En Supabase: Edge Functions → Deploy a new function → nombre `nueva-alta` → pega el contenido de `supabase/functions/nueva-alta/index.ts`.
4. En Supabase: Edge Functions → Secrets → añade `RESEND_API_KEY` con la clave de Resend.
5. En `schema.sql` cambia `TU-PROYECTO` y `TU-ANON-KEY` (Project Settings → API) y vuelve a ejecutar el archivo.
Sin este paso la app funciona igual: solo que no te llega el aviso y tendrías que mirar la tabla `profiles` de vez en cuando.

## 4. Aprobar a una persona
Cuando llegue el correo: Supabase → Table Editor → `profiles` → marca **approved** en su fila (o ejecuta el `update` del final de `schema.sql`).
La persona pulsa "Comprobar si ya está lista" y entra.

## 5. Conectar la app
Project Settings → API: copia **Project URL** y **anon public key** en `.env.production` y súbelo (o pásamelos y lo hago yo).
La anon key es pública por diseño; los datos están protegidos por las reglas del `schema.sql`. **Nunca** pongas la `service_role` key en la app.

## Cómo está protegido
- Cada persona solo puede leer y escribir su propia fila (`auth.uid() = user_id`).
- Nadie puede aprobarse a sí mismo: la columna `approved` no se puede modificar desde la app.
- Hasta que no esté aprobada, la cuenta no puede guardar datos.

## Pendiente antes de vender (datos de salud = datos sensibles en el RGPD)
- Política de privacidad y aviso legal enlazados en el registro.
- Borrado de cuenta completo (hoy "Borrar mis datos" vacía los datos, pero la cuenta sigue existiendo).
- Contrato de encargado de tratamiento con Supabase y registro de actividades.
