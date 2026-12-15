-- Columnas para ver en /admin/pedidos a TODAS las suscriptoras: las que se
-- dieron de alta antes de que existiera el aviso de Stripe (se traen con el
-- botón «Traer suscripciones de Stripe») y las que pagan en mano.
-- Pégalo entero en Supabase → SQL Editor y pulsa Run. Solo hace falta una vez
-- (y no pasa nada si se ejecuta dos veces).

alter table suscriptoras
  add column if not exists origen text not null default 'stripe',  -- 'stripe' o 'en_mano'
  add column if not exists importe_centimos integer,                -- lo que paga al mes
  add column if not exists notas text;                              -- notas tuyas
