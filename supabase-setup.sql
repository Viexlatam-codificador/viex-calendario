-- Ejecuta esto completo en Supabase: SQL Editor → New query → Run

create table if not exists brands (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  color text not null default '#0B7A75',
  created_at timestamptz default now()
);

create table if not exists content_items (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid references brands(id) on delete cascade,
  date date not null,
  platform text not null,
  type text,
  text text,
  flyer_url text,
  created_at timestamptz default now()
);

alter table brands enable row level security;
alter table content_items enable row level security;

-- Esta app no tiene login propio: cualquiera con la URL puede leer/escribir.
-- Suficiente para uso personal. Si más adelante quieres protegerlo con
-- contraseña, dímelo y lo agregamos con Supabase Auth.
create policy "permitir todo brands" on brands for all using (true) with check (true);
create policy "permitir todo content_items" on content_items for all using (true) with check (true);
