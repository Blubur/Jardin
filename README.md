# El Jardín de las Herederas — web

Web de "El Jardín de las Herederas": escaparate, venta de la suscripción
mensual, capítulos sueltos y regalos de Navidad, y un panel de
administración para la autora.

Se vende **sin registro**: los botones de compra llevan a enlaces de pago
de Stripe (buy.stripe.com) y un aviso de Stripe (`/api/webhook`) apunta
cada pago en Supabase.

Hecha con Next.js 14, TypeScript y Tailwind. Usa Supabase (datos, inicio de
sesión de la administración, imágenes) y Stripe (pagos). Se publica en
Vercel: cada cambio que entra en `main` se despliega solo.

## Dónde se cambia cada cosa

- **Textos, imágenes y preguntas frecuentes:** en la web, desde `/admin`.
- **Catálogo de capítulos:** en la web, desde `/admin/catalogo`.
  `lib/catalogo.ts` solo se usa si la tabla del catálogo no responde.
- **Precios, enlaces y fecha límite de Navidad:** `lib/regalos.ts`.
- **Enlaces de pago de la suscripción y los capítulos:**
  `components/BotonPago.tsx`.
- **Enlace al portal de clientes de Stripe:** `lib/enlaces.ts`.

## Páginas

- `/` — portada con todo el escaparate en una sola página.
- `/catalogo`, `/carrito` — capítulos sueltos.
- `/faq`, `/faq-amigo-invisible`, `/politicas`, `/contacto`.
- `/admin`, `/admin/catalogo` — administración (solo cuentas de la tabla
  `admins`).
- `/registro`, `/login`, `/recuperar`, `/actualizar-contrasena`,
  `/completar-perfil`, `/perfil`, `/panel` — páginas de la época con
  cuentas de usuaria; siguen en el código pero la web ya no las enlaza para
  comprar.

## Aviso de Stripe (quién ha pagado)

`/api/webhook` recibe los avisos de Stripe y guarda cada pago en Supabase,
con el correo, el nombre y la dirección que la clienta escribe en Stripe:

- tabla `pedidos`: una fila por cada pago completado, con la casilla
  `enviado`;
- tabla `suscriptoras`: una fila por suscripción, con su estado al día.

Configuración (ya hecha en producción):

1. En Supabase → SQL Editor, ejecutar `supabase/pedidos.sql`.
2. En Stripe → Desarrolladores → Webhooks, un endpoint con la URL
   `https://www.jardindelasherederas.es/api/webhook` y los eventos
   `checkout.session.completed`, `customer.subscription.created`,
   `customer.subscription.updated` y `customer.subscription.deleted`
   (y `checkout.session.async_payment_succeeded` si algún día se acepta
   domiciliación SEPA).
3. En cada enlace de pago de Stripe, activar "Recoger dirección de envío".

## Variables de entorno (Vercel → Settings → Environment Variables)

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
- `STRIPE_PRICE_SUSCRIPCION`, `STRIPE_PRICE_CAPITULO`,
  `STRIPE_COUPON_PREVENTA` (solo para las páginas antiguas con cuenta)
- `NEXT_PUBLIC_SITE_URL`

Márcalas también para **Preview** si quieres que las vistas previas de los
PR compilen: sin ellas `next build` falla.

## Trabajar en local

```
npm install
npm run dev
```

con un `.env.local` que tenga las mismas variables, y abre
http://localhost:3000.
