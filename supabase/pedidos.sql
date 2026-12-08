-- Tablas que rellena el aviso de Stripe (app/api/webhook/route.ts).
-- Pégalo entero en Supabase → SQL Editor y pulsa Run. Solo hace falta una vez.

-- Un pago completado por fila: suscripción, capítulo suelto o regalo.
create table if not exists pedidos (
  id bigint generated always as identity primary key,
  stripe_session_id text not null unique,
  tipo text not null,                 -- 'suscripcion' o 'pago'
  productos text,                     -- lo comprado, con el nombre de Stripe
  importe_centimos integer,
  moneda text,
  email text,
  nombre text,
  telefono text,
  direccion text,
  stripe_customer_id text,
  stripe_subscription_id text,
  stripe_payment_link text,
  pagado_en timestamptz not null default now(),
  enviado boolean not null default false  -- márcalo tú al mandar el sobre
);

-- Una suscripción por fila, con su estado al día.
create table if not exists suscriptoras (
  stripe_subscription_id text primary key,
  stripe_customer_id text,
  email text,
  nombre text,
  telefono text,
  direccion text,
  plan text,
  estado text,                        -- active, past_due, canceled...
  cancelada_al_final_del_periodo boolean,
  actualizado_en timestamptz not null default now()
);

-- Sin políticas públicas: solo el servidor (clave service_role) lee y escribe.
-- Tú las ves en Supabase → Table Editor.
alter table pedidos enable row level security;
alter table suscriptoras enable row level security;
