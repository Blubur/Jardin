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

## Precios y enlaces de pago (diciembre de 2026)

| Producto | Precio | Dónde está el enlace |
|---|---|---|
| Suscripción mensual (España) | 18,50 €/mes | `components/BotonPago.tsx` → `suscripcion` |
| Suscripción mensual internacional | 24 €/mes | `components/BotonPago.tsx` → `suscripcion-internacional` |
| Capítulo suelto (también con Bizum) | 21,50 € | `components/BotonPago.tsx` → `capitulo-1` |
| 3 meses en un pago, sin renovación | 51 € | `lib/regalos.ts` → `tres-meses` |
| Navidad: una carta | 18 € | `lib/regalos.ts` → `regalo-carta` |
| Navidad: pack de dos cartas | 34 € | `lib/regalos.ts` → `regalo-pack-2` |
| Navidad: 3 meses de regalo | 48 € | `lib/regalos.ts` → `regalo-3-meses` |

Para cambiar un precio hay que hacerlo **en dos sitios**: en Stripe (un
enlace de pago nuevo con el precio nuevo, que se pega en el archivo de la
tabla) y en los textos de la web (desde `/admin`, o en el código si en el
panel no hay nada guardado). Los precios con los que se calcula el ahorro
están arriba del todo en `lib/regalos.ts`.

Todos los capítulos sueltos usan el mismo enlace (`capitulo-1`): la clienta
indica en Stripe qué número quiere.

## Navidad

Todo depende de `FECHA_LIMITE_NAVIDAD` en `lib/regalos.ts` (ahora,
`2026-12-15`). Hasta ese día, a las 23:59 hora de España:

- sale una franja con la cuenta atrás debajo de la barra de arriba, en
  todas las páginas;
- el botón dorado de arriba pone «Regalos» y el de la portada «Regalos de
  Navidad»;
- se ven las secciones de regalos y el plan de 3 meses a precio de Navidad.

Al día siguiente todo vuelve solo a la normalidad, sin tener que publicar
nada. Para el año que viene basta con cambiar la fecha (y los enlaces y los
precios, si cambian).

`/tarjeta-regalo` es una tarjeta para imprimir y dar en mano; al imprimirla
no salen la barra ni el pie de página.

## Dónde se cambia cada cosa

- **Textos, imágenes y preguntas frecuentes:** en la web, desde `/admin`.
  Lo que esté guardado en el panel tiene prioridad sobre el texto por
  defecto del código (`lib/camposEditables.ts`).
  Ojo: «Guardar todo» guarda los textos, pero **no las preguntas
  frecuentes**: cada pregunta tiene su propio botón «Guardar cambios».
  Las preguntas que empiezan por «Amigo invisible:» salen en
  `/faq-amigo-invisible`.
- **Catálogo de capítulos:** en la web, desde `/admin/catalogo`.
  `lib/catalogo.ts` solo se usa si la tabla del catálogo no responde.
- **Pedidos y suscriptoras:** en la web, desde `/admin/pedidos` (se
  pueden marcar como «enviado»). En la pestaña «Suscriptoras», el botón
  «Traer suscripciones de Stripe» trae también las que se dieron de alta
  antes de que la web apuntara los pagos, y «Añadir suscriptora en mano»
  apunta a las que pagan sin Stripe. Los datos de cualquiera se corrigen
  con «Editar».
- **Precios de Navidad, enlaces de regalos y fecha límite:**
  `lib/regalos.ts`.
- **Enlaces de pago de la suscripción y del capítulo suelto:**
  `components/BotonPago.tsx`.
- **Enlace al portal de clientes de Stripe** («Mi suscripción», donde cada
  clienta ve sus facturas, cambia la tarjeta o cancela): `lib/enlaces.ts`.

## Páginas

- `/` — portada con todo el escaparate en una sola página.
- `/tarjeta-regalo` — tarjeta regalo para imprimir.
- `/catalogo`, `/carrito` — capítulos sueltos.
- `/faq`, `/faq-amigo-invisible`, `/politicas`, `/contacto`.
- `/admin`, `/admin/catalogo`, `/admin/pedidos` — administración (solo
  cuentas de la tabla `admins`).
- `/registro`, `/login`, `/recuperar`, `/actualizar-contrasena`,
  `/completar-perfil`, `/perfil`, `/panel` — páginas de la época con
  cuentas de usuaria; siguen en el código pero la web ya no las enlaza para
  comprar.

## Aviso de Stripe (quién ha pagado)

`/api/webhook` recibe los avisos de Stripe y guarda cada pago en Supabase,
con el correo, el nombre y la dirección que la clienta escribe en Stripe:

- tabla `pedidos`: una fila por cada pago completado, con la casilla
  `enviado`. Cada mes de suscripción es un pedido: el de las que pagan por
  Stripe se crea al llegar el cobro (`invoice.paid` o `invoice.payment_succeeded`), y el de las que pagan
  en mano se crea solo al abrir `/admin/pedidos` (`lib/pedidosMensuales.ts`);
- tabla `suscriptoras`: una fila por suscripción, con su estado al día
  (también las que pagan en mano, con `origen = 'en_mano'`).

Configuración (ya hecha en producción):

1. En Supabase → SQL Editor, ejecutar `supabase/pedidos.sql` y después
   `supabase/suscriptoras-antiguas.sql`.
2. En Stripe → Desarrolladores → Webhooks, un endpoint con la URL
   `https://www.jardindelasherederas.es/api/webhook` y los eventos
   `checkout.session.completed`, `customer.subscription.created`,
   `customer.subscription.updated`, `customer.subscription.deleted` e
   `invoice.paid` (o `invoice.payment_succeeded`, que sirve igual)
   (y `checkout.session.async_payment_succeeded` si algún día se acepta
   domiciliación SEPA).
3. En cada enlace de pago de Stripe, activar "Recoger dirección de envío".

### Aviso al móvil

Con cada suscripción o pedido nuevo (no con los cobros de cada mes) y cuando
alguien cancela su suscripción (o anula la cancelación), la web
manda una notificación al móvil mediante la app gratuita **ntfy**
(`lib/avisos.ts`). Para activarlo:

1. Instalar ntfy en el móvil (App Store o Google Play).
2. En la app, «+» → suscribirse a un tema con un nombre largo e
   inventado (p. ej. `jardin-avisos-` seguido de letras al azar). Quien sepa
   el nombre podría leer los avisos, así que no lo compartas.
3. En Vercel → Settings → Environment Variables, añadir `NTFY_TOPIC` con
   ese mismo nombre (entorno Production) y volver a desplegar.

Sin la variable no se avisa y todo funciona igual.

### Correos a las suscriptoras

La web escribe sola a las clientas con **Resend** (`lib/correos.ts`, donde
están también los textos):

- **Bienvenida** cuando alguien se suscribe.
- **Bienvenida de pago único** con un capítulo suelto, y **gracias por tu
  regalo** con un regalo.
- **Tu sobre ya va de camino** la primera vez que marcas un pedido como
  «Enviado» en /admin/pedidos (no en los pagos en mano).

Para activarlo:

1. En resend.com, dominio `jardindelasherederas.es` verificado (registros DNS
   en Nominalia).
2. En Supabase → SQL Editor, ejecutar `supabase/aviso-envio.sql`.
3. En Resend → API Keys, crear una clave con permiso «Sending access» y
   ponerla en Vercel como `RESEND_API_KEY`. Añadir también
   `CORREO_RESPUESTAS` con tu correo de verdad, para que las respuestas te
   lleguen. Después, volver a desplegar.

Sin `RESEND_API_KEY` no se manda ningún correo y todo funciona igual.

## Google y vistas previas al compartir

- Título y descripción de Google para toda la web, y la imagen que sale al
  compartir un enlace: `lib/seo.ts` (la imagen es `public/vista-previa.png`,
  1200 × 630).
- Título y descripción de cada página: el `metaPagina(...)` de su `page.tsx`
  o `layout.tsx`.
- `/sitemap.xml` (lista de páginas para Google): `app/sitemap.ts`. Si creas una
  página pública nueva, añádela ahí.
- `/robots.txt`: `app/robots.ts`. Las páginas de cuenta y administración llevan
  «noindex» para que no salgan en Google.
- La portada lleva datos estructurados (quién eres, el libro y los precios de los
  planes, sacados de los mismos textos que se ven) y `/faq` lleva sus preguntas.
- Google Search Console: propiedad de dominio `jardindelasherederas.es`,
  verificada con un registro TXT en el DNS de Vercel.

## Variables de entorno (Vercel → Settings → Environment Variables)

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
- `NTFY_TOPIC` (opcional: tema de ntfy para el aviso al móvil)
- `RESEND_API_KEY`, `CORREO_RESPUESTAS` (correos a las clientas; `CORREO_REMITENTE` opcional)
- `STRIPE_PRICE_SUSCRIPCION`, `STRIPE_PRICE_CAPITULO`,
  `STRIPE_COUPON_PREVENTA` (solo para las páginas antiguas con cuenta)
- `NEXT_PUBLIC_SITE_URL`

Ahora solo están en **Production**, por eso las vistas previas de los PR
salen en rojo en Vercel (sin ellas `next build` falla). No afecta a la web
publicada. Si quieres vistas previas que funcionen, márcalas también para
**Preview**.

## Trabajar en local

```
npm install
npm run dev
```

con un `.env.local` que tenga las mismas variables, y abre
http://localhost:3000.
