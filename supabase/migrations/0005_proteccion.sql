-- ============================================================
-- ReportaTEC · 0005 · Protección contra abuso
-- Se corre después de 0004.
--
-- Límite de envíos por conexión: 5 reportes por hora y 15 por día.
-- No se guarda la IP: solo una huella (hash) que no se puede revertir,
-- y se borra a las 24 horas.
-- ============================================================

create table public.limite_envios (
  id        bigint generated always as identity primary key,
  huella    text not null,
  creado_en timestamptz not null default now()
);
create index limite_envios_huella_idx on public.limite_envios (huella, creado_en desc);
comment on table public.limite_envios is 'Huellas de envíos recientes para limitar abusos. Se borran a las 24 h.';

alter table public.limite_envios enable row level security;
revoke all on public.limite_envios from public, anon, authenticated;

-- Misma función que en 0002, con el límite de envíos agregado.
create or replace function public.crear_reporte(
  p_clave_envio  uuid,
  p_categoria_id smallint,
  p_descripcion  text,
  p_fotos        text[],
  p_localidad_id integer default null,
  p_lat          double precision default null,
  p_lng          double precision default null,
  p_precision_m  integer default null,
  p_referencia   text default null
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
  v_ip     text;
  v_huella text;
begin
  -- Reintento del mismo envío: regresa el folio que ya existe (no cuenta para el límite).
  select r.folio into v_folio from public.reportes r where r.clave_envio = p_clave_envio;
  if found then
    return v_folio;
  end if;

  -- Límite de envíos por conexión
  v_ip := btrim(split_part(coalesce(current_setting('request.headers', true)::json ->> 'x-forwarded-for', ''), ',', 1));
  if v_ip <> '' then
    v_huella := encode(extensions.digest(v_ip || ':reportatec', 'sha256'), 'hex');
    if (select count(*) from public.limite_envios l
        where l.huella = v_huella and l.creado_en > now() - interval '1 hour') >= 5
       or (select count(*) from public.limite_envios l
        where l.huella = v_huella and l.creado_en > now() - interval '1 day') >= 15 then
      raise exception 'Se enviaron muchos reportes desde esta conexión. Espera un rato e inténtalo de nuevo.'
        using errcode = '22023';
    end if;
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

  insert into public.reportes (clave_envio, categoria_id, descripcion, localidad_id, ubicacion, precision_m, referencia)
  values (
    p_clave_envio,
    p_categoria_id,
    btrim(p_descripcion),
    p_localidad_id,
    case when p_lat is not null
      then extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography end,
    p_precision_m,
    nullif(btrim(p_referencia), '')
  )
  returning id, folio into v_id, v_folio;

  insert into public.fotos_reporte (reporte_id, ruta, orden)
  select v_id, ruta, ordinality::smallint
  from unnest(p_fotos) with ordinality as t(ruta, ordinality);

  if v_huella is not null then
    insert into public.limite_envios (huella) values (v_huella);
    delete from public.limite_envios l where l.creado_en < now() - interval '1 day';
  end if;

  return v_folio;
end;
$$;

revoke all on function public.crear_reporte from public;
grant execute on function public.crear_reporte to anon, authenticated;
