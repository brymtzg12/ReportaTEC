-- Endurecimiento de seguridad. Se corre después de 0007.
--
-- 1. El límite de envíos usa la IP que pone Cloudflare (el visitante no la puede inventar)
--    y, si no llega ninguna IP, aplica el límite igual en lugar de dejar pasar todo.
-- 2. Tope de fotos sin reporte: si alguien sube fotos sin terminar reportes, se frena.
-- 3. El administrador puede ver y borrar desde el panel las fotos que quedaron sin reporte.
-- 4. Folios con 7 caracteres al final (antes 5): mucho más difíciles de adivinar.
-- 5. Límite de consultas fallidas de folio por conexión.
-- 6. La vista del panel trae la fecha de resolución (los indicadores ya no se cortan en 1000 filas).

-- ---------- 1. Huella de la conexión ----------
-- Cloudflare escribe cf-connecting-ip con la IP real y reemplaza lo que mande el visitante.
-- El primer valor de x-forwarded-for, en cambio, lo puede escribir quien hace la petición.
create or replace function public.huella_conexion()
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  v_cabeceras json := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::json;
  v_ip text;
begin
  v_ip := nullif(btrim(v_cabeceras ->> 'cf-connecting-ip'), '');
  if v_ip is null then
    v_ip := nullif(btrim(split_part(coalesce(v_cabeceras ->> 'x-forwarded-for', ''), ',', 1)), '');
  end if;
  -- Sin IP no se deja pasar sin límite: todas esas peticiones comparten una sola huella.
  return encode(extensions.digest(coalesce(v_ip, 'sin-ip') || ':reportatec', 'sha256'), 'hex');
end;
$$;

revoke all on function public.huella_conexion from public, anon, authenticated;

-- crear_reporte igual que en 0006, con la nueva huella.
create or replace function public.crear_reporte(
  p_clave_envio     uuid,
  p_categoria_id    smallint,
  p_descripcion     text,
  p_fotos           text[],
  p_localidad_id    integer default null,
  p_lat             double precision default null,
  p_lng             double precision default null,
  p_precision_m     integer default null,
  p_referencia      text default null,
  p_localidad_texto text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_folio  text;
  v_id     uuid;
  v_ruta   text;
  v_orden  smallint := 0;
  v_huella text := public.huella_conexion();
  v_texto  text := nullif(btrim(p_localidad_texto), '');
begin
  -- Reintento del mismo envío: regresa el folio que ya existe (no cuenta para el límite).
  select r.folio into v_folio from public.reportes r where r.clave_envio = p_clave_envio;
  if found then
    return v_folio;
  end if;

  if (select count(*) from public.limite_envios l
      where l.huella = v_huella and l.creado_en > now() - interval '1 hour') >= 5
     or (select count(*) from public.limite_envios l
      where l.huella = v_huella and l.creado_en > now() - interval '1 day') >= 15 then
    raise exception 'Se enviaron muchos reportes desde esta conexión. Espera un rato e inténtalo de nuevo.'
      using errcode = '22023';
  end if;

  if coalesce(array_length(p_fotos, 1), 0) not between 1 and 3 then
    raise exception 'El reporte necesita entre 1 y 3 fotos.' using errcode = '22023';
  end if;
  if (p_lat is null) <> (p_lng is null) then
    raise exception 'La ubicación GPS está incompleta.' using errcode = '22023';
  end if;
  if p_lat is not null and not (p_lat between 25.0 and 26.5 and p_lng between -104.0 and -102.0) then
    raise exception 'La ubicación está fuera del municipio.' using errcode = '22023';
  end if;
  if p_localidad_id is not null
     and not exists (select 1 from public.localidades l where l.id = p_localidad_id and l.activa) then
    raise exception 'La colonia o ejido no está en la lista.' using errcode = '22023';
  end if;
  if v_texto is not null and char_length(v_texto) not between 3 and 120 then
    raise exception 'Escribe el nombre completo de tu colonia o ejido.' using errcode = '22023';
  end if;
  if p_lat is null and p_localidad_id is null and v_texto is null then
    raise exception 'Indica dónde está el problema.' using errcode = '22023';
  end if;
  if not exists (select 1 from public.categorias c where c.id = p_categoria_id and c.activa) then
    raise exception 'La categoría no existe.' using errcode = '22023';
  end if;

  foreach v_ruta in array p_fotos loop
    v_orden := v_orden + 1;
    if v_ruta <> p_clave_envio::text || '/' || v_orden || '.jpg'
       or not exists (select 1 from storage.objects o where o.bucket_id = 'fotos-reportes' and o.name = v_ruta) then
      raise exception 'La foto % no se subió correctamente.', v_orden using errcode = '22023';
    end if;
  end loop;

  insert into public.reportes
    (clave_envio, categoria_id, descripcion, localidad_id, localidad_texto, ubicacion, precision_m, referencia)
  values (
    p_clave_envio,
    p_categoria_id,
    btrim(p_descripcion),
    p_localidad_id,
    case when p_localidad_id is null then v_texto end,
    case when p_lat is not null
      then extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography end,
    p_precision_m,
    nullif(btrim(p_referencia), '')
  )
  returning id, folio into v_id, v_folio;

  insert into public.fotos_reporte (reporte_id, ruta, orden)
  select v_id, ruta, ordinality::smallint
  from unnest(p_fotos) with ordinality as t(ruta, ordinality);

  insert into public.limite_envios (huella) values (v_huella);
  delete from public.limite_envios l where l.creado_en < now() - interval '1 day';

  return v_folio;
end;
$$;

revoke all on function public.crear_reporte from public;
grant execute on function public.crear_reporte to anon, authenticated;

-- ---------- 2. Tope de fotos sin reporte ----------
-- Una foto que se subió y no quedó ligada a un reporte es "huérfana". En el uso normal duran
-- unos segundos (se suben y enseguida se crea el reporte). Si se juntan muchas, alguien está
-- subiendo archivos sin reportar: se frenan las subidas para no llenar el almacenamiento.
create or replace function public.cupo_fotos_disponible()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select count(*) from storage.objects o
      where o.bucket_id = 'fotos-reportes'
        and o.created_at > now() - interval '1 hour'
        and not exists (select 1 from public.fotos_reporte f where f.ruta = o.name)) < 30
    and
    (select count(*) from storage.objects o
      where o.bucket_id = 'fotos-reportes'
        and o.created_at > now() - interval '1 day'
        and not exists (select 1 from public.fotos_reporte f where f.ruta = o.name)) < 100
$$;

revoke all on function public.cupo_fotos_disponible from public;
grant execute on function public.cupo_fotos_disponible to anon, authenticated;

drop policy if exists "ciudadano sube fotos" on storage.objects;
create policy "ciudadano sube fotos" on storage.objects
  for insert to anon, authenticated
  with check (
    bucket_id = 'fotos-reportes'
    and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[1-3]\.jpg$'
    and public.cupo_fotos_disponible()
  );

-- ---------- 3. Limpieza de fotos huérfanas (solo administrador) ----------
-- Supabase pide borrar archivos con la API de Storage, no con SQL. Por eso el panel del
-- administrador lista las huérfanas con esta función y las borra con la API.
create or replace function public.fotos_huerfanas()
returns table (ruta text, subida_en timestamptz, peso bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select o.name, o.created_at, coalesce((o.metadata ->> 'size')::bigint, 0)
  from storage.objects o
  where public.soy_admin()
    and o.bucket_id = 'fotos-reportes'
    and o.created_at < now() - interval '1 hour'
    and not exists (select 1 from public.fotos_reporte f where f.ruta = o.name)
  order by o.created_at
  limit 1000
$$;

revoke all on function public.fotos_huerfanas from public, anon;
grant execute on function public.fotos_huerfanas to authenticated;

drop policy if exists "administrador borra fotos huérfanas" on storage.objects;
create policy "administrador borra fotos huérfanas" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'fotos-reportes'
    and public.soy_admin()
    and created_at < now() - interval '1 hour'
    and not exists (select 1 from public.fotos_reporte f where f.ruta = storage.objects.name)
  );

-- ---------- 4. Folios de 7 caracteres ----------
-- RT-2612-K7Q3M8P: 32^7 ≈ 34 mil millones de combinaciones por mes.
-- Los folios viejos de 5 caracteres siguen funcionando.
create or replace function public.generar_folio()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  alfabeto constant text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  bytes bytea := extensions.gen_random_bytes(7);
  sufijo text := '';
begin
  for i in 0..6 loop
    sufijo := sufijo || substr(alfabeto, 1 + (get_byte(bytes, i) % 32), 1);
  end loop;
  return 'RT-' || to_char(now() at time zone 'America/Monterrey', 'YYMM') || '-' || sufijo;
end;
$$;

revoke all on function public.generar_folio from public, anon, authenticated;

-- ---------- 5. Límite de consultas fallidas de folio ----------
create table if not exists public.limite_consultas (
  id        bigint generated always as identity primary key,
  huella    text not null,
  creado_en timestamptz not null default now()
);
create index if not exists limite_consultas_huella_idx on public.limite_consultas (huella, creado_en desc);
comment on table public.limite_consultas is 'Consultas de folio que no existían, para frenar a quien intente adivinar. Se borran a las 24 h.';

alter table public.limite_consultas enable row level security;
revoke all on public.limite_consultas from public, anon, authenticated;

-- Igual que en 0006, pero ahora registra los folios que no existen y frena tras 20 en una hora.
drop function if exists public.consultar_folio(text);
create function public.consultar_folio(p_folio text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_huella    text := public.huella_conexion();
  v_resultado jsonb;
begin
  if (select count(*) from public.limite_consultas l
      where l.huella = v_huella and l.creado_en > now() - interval '1 hour') >= 20 then
    raise exception 'Se consultaron muchos folios que no existen desde esta conexión. Espera un rato e inténtalo de nuevo.'
      using errcode = '22023';
  end if;

  select jsonb_build_object(
    'folio',          r.folio,
    'estado',         r.estado,
    'categoria',      c.nombre,
    'dependencia',    d.nombre,
    'localidad',      coalesce(l.nombre, r.localidad_texto),
    'creado_en',      r.creado_en,
    'actualizado_en', r.actualizado_en,
    'historial', coalesce((
      select jsonb_agg(
               jsonb_build_object('estado', h.estado_nuevo, 'fecha', h.creado_en, 'nota', h.nota)
               order by h.creado_en, h.id)
      from public.historial_estados h
      where h.reporte_id = r.id
    ), '[]'::jsonb)
  )
  into v_resultado
  from public.reportes r
  join public.categorias c on c.id = r.categoria_id
  left join public.dependencias d on d.id = r.dependencia_id
  left join public.localidades l on l.id = r.localidad_id
  where r.folio = upper(btrim(p_folio));

  if v_resultado is null then
    insert into public.limite_consultas (huella) values (v_huella);
    delete from public.limite_consultas l where l.creado_en < now() - interval '1 day';
  end if;

  return v_resultado;
end;
$$;

revoke all on function public.consultar_folio from public;
grant execute on function public.consultar_folio to anon, authenticated;

-- ---------- 6. Vista del panel con fecha de resolución ----------
create or replace view public.reportes_panel
with (security_invoker = true)
as
select
  r.id,
  r.folio,
  r.estado,
  r.descripcion,
  r.referencia,
  r.precision_m,
  r.creado_en,
  r.actualizado_en,
  r.dependencia_id,
  c.nombre as categoria,
  c.clave  as categoria_clave,
  l.nombre as localidad,
  z.nombre as zona,
  extensions.st_y(r.ubicacion::extensions.geometry) as lat,
  extensions.st_x(r.ubicacion::extensions.geometry) as lng,
  coalesce(
    (select array_agg(f.ruta order by f.orden) from public.fotos_reporte f where f.reporte_id = r.id),
    '{}'
  ) as fotos,
  r.localidad_texto,
  d.nombre as dependencia,
  -- Última vez que se marcó como resuelto (si se reabrió y se volvió a resolver, cuenta la última)
  (select max(h.creado_en) from public.historial_estados h
    where h.reporte_id = r.id and h.estado_nuevo = 'resuelto') as resuelto_en
from public.reportes r
join public.categorias c on c.id = r.categoria_id
left join public.localidades l on l.id = r.localidad_id
left join public.zonas z on z.id = l.zona_id
left join public.dependencias d on d.id = r.dependencia_id;

revoke all on public.reportes_panel from public, anon;
grant select on public.reportes_panel to authenticated;

-- Funciones viejas que anon recibió por los permisos por defecto de Supabase
revoke all on function public.mi_dependencia from anon;
revoke all on function public.transicion_valida from anon;
