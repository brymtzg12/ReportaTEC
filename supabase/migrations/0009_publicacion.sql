
alter table public.reportes
  add column if not exists autoriza_publicar boolean not null default false,
  add column if not exists publicado_fb_en   timestamptz,
  add column if not exists publicacion_fb_id text;

comment on column public.reportes.autoriza_publicar is 'El ciudadano autorizó publicar una foto con tipo, colonia, estado y folio en Facebook.';

-- ---------- 2. crear_reporte con la autorización ----------
-- Igual que en 0008, con un parámetro más al final. Las llamadas sin él siguen funcionando.
drop function if exists public.crear_reporte(uuid, smallint, text, text[], integer, double precision, double precision, integer, text, text);

create function public.crear_reporte(
  p_clave_envio       uuid,
  p_categoria_id      smallint,
  p_descripcion       text,
  p_fotos             text[],
  p_localidad_id      integer default null,
  p_lat               double precision default null,
  p_lng               double precision default null,
  p_precision_m       integer default null,
  p_referencia        text default null,
  p_localidad_texto   text default null,
  p_autoriza_publicar boolean default false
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
    (clave_envio, categoria_id, descripcion, localidad_id, localidad_texto, ubicacion, precision_m, referencia, autoriza_publicar)
  values (
    p_clave_envio,
    p_categoria_id,
    btrim(p_descripcion),
    p_localidad_id,
    case when p_localidad_id is null then v_texto end,
    case when p_lat is not null
      then extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography end,
    p_precision_m,
    nullif(btrim(p_referencia), ''),
    coalesce(p_autoriza_publicar, false)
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

-- ---------- 3. Vista del panel con los datos de publicación ----------
-- Igual que en 0008, con tres columnas más al final.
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
  (select max(h.creado_en) from public.historial_estados h
    where h.reporte_id = r.id and h.estado_nuevo = 'resuelto') as resuelto_en,
  r.autoriza_publicar,
  r.publicado_fb_en,
  r.publicacion_fb_id
from public.reportes r
join public.categorias c on c.id = r.categoria_id
left join public.localidades l on l.id = r.localidad_id
left join public.zonas z on z.id = l.zona_id
left join public.dependencias d on d.id = r.dependencia_id;

revoke all on public.reportes_panel from public, anon;
grant select on public.reportes_panel to authenticated;

-- ---------- 4. Preparar y registrar la publicación (solo administrador) ----------
-- Regresa lo único que se publica: nunca la descripción, la referencia ni el GPS.
create or replace function public.preparar_publicacion(p_reporte uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v jsonb;
begin
  if not public.soy_admin() then
    raise exception 'Solo el administrador puede publicar en Facebook.' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'folio',             r.folio,
    'estado',            r.estado,
    'categoria',         c.nombre,
    'localidad',         coalesce(l.nombre, r.localidad_texto),
    'foto',              (select f.ruta from public.fotos_reporte f where f.reporte_id = r.id order by f.orden limit 1),
    'autoriza_publicar', r.autoriza_publicar,
    'publicado_fb_en',   r.publicado_fb_en
  )
  into v
  from public.reportes r
  join public.categorias c on c.id = r.categoria_id
  left join public.localidades l on l.id = r.localidad_id
  where r.id = p_reporte;

  if v is null then
    raise exception 'El reporte no existe.' using errcode = '22023';
  end if;
  if not (v ->> 'autoriza_publicar')::boolean then
    raise exception 'El ciudadano no autorizó publicar este reporte.' using errcode = '22023';
  end if;
  if v ->> 'publicado_fb_en' is not null then
    raise exception 'Este reporte ya se publicó en Facebook.' using errcode = '22023';
  end if;
  if v ->> 'estado' = 'rechazado' then
    raise exception 'Un reporte rechazado no se publica.' using errcode = '22023';
  end if;

  return v;
end;
$$;

revoke all on function public.preparar_publicacion from public, anon;
grant execute on function public.preparar_publicacion to authenticated;

create or replace function public.registrar_publicacion(p_reporte uuid, p_post_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.soy_admin() then
    raise exception 'Solo el administrador puede publicar en Facebook.' using errcode = '42501';
  end if;

  update public.reportes r
     set publicado_fb_en = now(),
         publicacion_fb_id = left(btrim(p_post_id), 100)
   where r.id = p_reporte
     and r.autoriza_publicar
     and r.publicado_fb_en is null;

  if not found then
    raise exception 'No se pudo registrar la publicación.' using errcode = '22023';
  end if;
end;
$$;

revoke all on function public.registrar_publicacion from public, anon;
grant execute on function public.registrar_publicacion to authenticated;
