# El Jardín de las Herederas — web

Escaparate + registro + panel de usuario para la entrega mensual de
"El Jardín de las Herederas".

## Puesta en marcha

1. Instala dependencias:
   ```
   npm install
   ```
2. Crea un proyecto gratuito en https://supabase.com
3. Copia `.env.local.example` como `.env.local` y rellena
   `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   (los encuentras en Project Settings → API de tu proyecto de Supabase).
4. En el editor SQL de Supabase, crea la tabla de suscripciones:
   ```sql
   create table suscripciones (
     user_id uuid primary key references auth.users(id),
     stripe_customer_id text,
     stripe_subscription_id text,
     plan text,
     estado text,
     capitulo_actual integer
   );

   alter table suscripciones enable row level security;

   create policy "Cada usuaria ve solo su fila"
     on suscripciones for select
     using (auth.uid() = user_id);
   ```
5. En el mismo SQL Editor, crea también la tabla de perfiles (dirección
   postal obligatoria, teléfono opcional):
   ```sql
   create table perfiles (
     user_id uuid primary key references auth.users(id),
     direccion_postal text not null,
     telefono text
   );

   alter table perfiles enable row level security;

   create policy "Cada usuaria ve y edita solo su perfil"
     on perfiles for all
     using (auth.uid() = user_id)
     with check (auth.uid() = user_id);
   ```
6. En Authentication → URL Configuration, añade la URL de tu web
   (en local: `http://localhost:3000`, en producción la de Vercel) tanto
   en "Site URL" como en "Redirect URLs" — si no, el enlace de "he
   olvidado mi contraseña" no funcionará.
7. Arranca en local:
   ```
   npm run dev
   ```
   y abre http://localhost:3000

## Páginas incluidas

- `/` — escaparate del proyecto
- `/registro` — alta (nick, nombre completo, correo, contraseña) e inicio
  de sesión, con enlace a recuperación de contraseña
- `/recuperar` — solicitar el correo de restablecimiento de contraseña
- `/actualizar-contrasena` — página a la que llega el enlace del correo
  para elegir la nueva contraseña
- `/completar-perfil` — dirección postal (obligatoria) y teléfono
  (opcional); el panel redirige aquí si falta
- `/panel` — plan, estado y capítulo actual de la usuaria (protegido)

## Aviso de Stripe (quién ha pagado)

`/api/webhook` recibe los avisos de Stripe y guarda cada pago en Supabase,
con el correo, el nombre y la dirección que la clienta escribe en Stripe:

- tabla `pedidos`: una fila por cada pago completado;
- tabla `suscriptoras`: una fila por suscripción, con su estado al día.

Para ponerlo en marcha:

1. En Supabase → SQL Editor, ejecuta `supabase/pedidos.sql`.
2. En Stripe → Desarrolladores → Webhooks, añade un endpoint con la URL
   `https://TU-DOMINIO/api/webhook` y estos eventos:
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
   `customer.subscription.created`, `customer.subscription.updated`,
   `customer.subscription.deleted`.
3. Copia el "secreto de firma" del endpoint (`whsec_...`) y ponlo en Vercel
   como `STRIPE_WEBHOOK_SECRET`. También hacen falta `STRIPE_SECRET_KEY`,
   `NEXT_PUBLIC_SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`.
4. Para que llegue la dirección, activa "Recoger dirección de envío" en cada
   enlace de pago de Stripe.

## Despliegue

Sube el repositorio a GitHub y conéctalo a Vercel (plan gratuito).
Añade las mismas variables de `.env.local` en Vercel → Settings →
Environment Variables.
