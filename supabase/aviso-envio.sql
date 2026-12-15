-- Columna para recordar a qué pedidos ya se les mandó el correo «Tu sobre ya
-- va de camino», y no repetirlo si desmarcas y vuelves a marcar «Enviado».
-- Pégalo entero en Supabase → SQL Editor y pulsa Run. Solo hace falta una vez
-- (y no pasa nada si se ejecuta dos veces).

alter table pedidos
  add column if not exists aviso_envio_en timestamptz;

-- Los pedidos que ya estaban marcados como enviados no reciben correo.
update pedidos set aviso_envio_en = now() where enviado and aviso_envio_en is null;
