-- App de Gastos · esquema inicial
-- Cada persona ve y edita solo lo suyo (RLS por user_id = auth.uid()).

-- ───────────── Categorías ─────────────
create table public.categorias (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nombre      text not null check (length(trim(nombre)) between 1 and 40),
  icono       text not null default 'tag',
  orden       int  not null default 100,
  created_at  timestamptz not null default now()
);
create unique index categorias_user_nombre_uq on public.categorias (user_id, lower(nombre));

-- ───────────── Lugares (súper, tianguis, mercado…) ─────────────
create table public.lugares (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nombre        text not null check (length(trim(nombre)) between 1 and 80),
  tipo          text not null default 'otro' check (tipo in (
                  'super','tianguis','mercado','tienda','restaurante','cafe',
                  'farmacia','gasolinera','en_linea','servicio','otro')),
  zona          text,
  lat           double precision,
  lng           double precision,
  categoria_id  uuid references public.categorias (id) on delete set null,
  created_at    timestamptz not null default now()
);
create unique index lugares_user_nombre_uq on public.lugares (user_id, lower(nombre));
create index lugares_categoria_idx on public.lugares (categoria_id);

-- ───────────── Gastos ─────────────
create table public.gastos (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  monto           numeric(12,2) not null check (monto > 0),
  concepto        text not null default '',
  categoria_id    uuid references public.categorias (id) on delete set null,
  lugar_id        uuid references public.lugares (id) on delete set null,
  fecha           date not null default ((now() at time zone 'America/Mexico_City')::date),
  metodo_pago     text check (metodo_pago in ('efectivo','tarjeta','transferencia','otro')),
  origen          text not null default 'texto' check (origen in ('voz','texto','ticket')),
  texto_original  text,
  ticket_path     text,
  created_at      timestamptz not null default now()
);
create index gastos_user_fecha_idx on public.gastos (user_id, fecha desc);
create index gastos_categoria_idx  on public.gastos (categoria_id);
create index gastos_lugar_idx      on public.gastos (lugar_id);

-- ───────────── Reglas aprendidas (palabra → categoría) ─────────────
create table public.reglas (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  palabra       text not null,
  categoria_id  uuid not null references public.categorias (id) on delete cascade,
  usos          int  not null default 1,
  updated_at    timestamptz not null default now(),
  unique (user_id, palabra)
);
create index reglas_categoria_idx on public.reglas (categoria_id);

-- ───────────── Seguridad: cada quien lo suyo ─────────────
alter table public.categorias enable row level security;
alter table public.lugares    enable row level security;
alter table public.gastos     enable row level security;
alter table public.reglas     enable row level security;

do $$
declare t text;
begin
  foreach t in array array['categorias','lugares','gastos','reglas'] loop
    execute format('create policy "%1$s: ver lo propio" on public.%1$I for select to authenticated using (user_id = (select auth.uid()))', t);
    execute format('create policy "%1$s: crear lo propio" on public.%1$I for insert to authenticated with check (user_id = (select auth.uid()))', t);
    execute format('create policy "%1$s: editar lo propio" on public.%1$I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('create policy "%1$s: borrar lo propio" on public.%1$I for delete to authenticated using (user_id = (select auth.uid()))', t);
  end loop;
end $$;

-- ───────────── Funciones ─────────────
-- Siembra las categorías base la primera vez que alguien entra.
create or replace function public.preparar_cuenta()
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if auth.uid() is null then return; end if;
  if exists (select 1 from public.categorias where user_id = auth.uid()) then return; end if;
  insert into public.categorias (user_id, nombre, icono, orden) values
    (auth.uid(), 'Súper y despensa',       'cart',       1),
    (auth.uid(), 'Comida y restaurantes',  'utensils',   2),
    (auth.uid(), 'Café y antojos',         'coffee',     3),
    (auth.uid(), 'Transporte',             'car',        4),
    (auth.uid(), 'Casa y servicios',       'home',       5),
    (auth.uid(), 'Salud',                  'pill',       6),
    (auth.uid(), 'Entretenimiento',        'ticket',     7),
    (auth.uid(), 'Ropa y cuidado personal','shirt',      8),
    (auth.uid(), 'Suscripciones',          'repeat',     9),
    (auth.uid(), 'Educación',              'book',      10),
    (auth.uid(), 'Mascotas',               'paw',       11),
    (auth.uid(), 'Regalos',                'gift',      12),
    (auth.uid(), 'Otros',                  'package',   13);
end;
$$;

-- Aprende: cuando corriges la categoría, las palabras del concepto quedan ligadas a ella.
create or replace function public.aprender_regla(p_palabras text[], p_categoria uuid)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.reglas (user_id, palabra, categoria_id, usos)
  select distinct auth.uid(), lower(trim(w)), p_categoria, 1
  from unnest(p_palabras) as w
  where auth.uid() is not null and length(trim(w)) >= 3
  on conflict (user_id, palabra) do update
    set categoria_id = excluded.categoria_id,
        usos = case when public.reglas.categoria_id = excluded.categoria_id
                    then public.reglas.usos + 1 else 1 end,
        updated_at = now();
$$;

revoke execute on function public.preparar_cuenta() from public, anon;
revoke execute on function public.aprender_regla(text[], uuid) from public, anon;
grant  execute on function public.preparar_cuenta() to authenticated;
grant  execute on function public.aprender_regla(text[], uuid) to authenticated;

-- ───────────── Fotos de tickets (privadas, carpeta por persona) ─────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('tickets', 'tickets', false, 8388608, array['image/jpeg','image/png','image/webp','image/heic'])
on conflict (id) do nothing;

create policy "tickets: ver los propios" on storage.objects for select to authenticated
  using (bucket_id = 'tickets' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "tickets: subir los propios" on storage.objects for insert to authenticated
  with check (bucket_id = 'tickets' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "tickets: cambiar los propios" on storage.objects for update to authenticated
  using (bucket_id = 'tickets' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "tickets: borrar los propios" on storage.objects for delete to authenticated
  using (bucket_id = 'tickets' and (storage.foldername(name))[1] = (select auth.uid())::text);
