
create or replace function public.canalizar_reporte()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_zona smallint;
begin
  if new.localidad_id is null and new.ubicacion is not null then
    select l.id into new.localidad_id
    from public.localidades l
    where l.centro is not null
      and extensions.st_dwithin(l.centro, new.ubicacion, 5000)
    order by extensions.st_distance(l.centro, new.ubicacion)
    limit 1;
  end if;

  if new.localidad_id is not null then
    select l.zona_id into v_zona from public.localidades l where l.id = new.localidad_id;
  end if;

  new.dependencia_id := coalesce(
    (select r.dependencia_id from public.reglas_canalizacion r
      where r.categoria_id = new.categoria_id and r.zona_id = v_zona),
    (select c.dependencia_id from public.categorias c where c.id = new.categoria_id)
  );
  return new;
end;
$$;

create trigger reportes_canalizar
  before insert on public.reportes
  for each row execute function public.canalizar_reporte();

-- ---------- Ciclo de estados ----------
-- Cambios permitidos:
--   recibido   → asignado, en_proceso, rechazado
--   asignado   → en_proceso, rechazado
--   en_proceso → resuelto, rechazado
--   resuelto   → en_proceso   (se reabre si el problema regresó)
--   rechazado  → (final)
create or replace function public.transicion_valida(p_de public.estado_reporte, p_a public.estado_reporte)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case p_de
    when 'recibido'   then p_a in ('asignado', 'en_proceso', 'rechazado')
    when 'asignado'   then p_a in ('en_proceso', 'rechazado')
    when 'en_proceso' then p_a in ('resuelto', 'rechazado')
    when 'resuelto'   then p_a = 'en_proceso'
    else false
  end
$$;

-- Reemplaza la versión de 0001: ahora valida el cambio de estado y anota a qué
-- dependencia se turnó el reporte al crearlo.
create or replace function public.registrar_cambio_estado()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.historial_estados (reporte_id, estado_anterior, estado_nuevo, nota)
    values (
      new.id, null, new.estado,
      (select 'Turnado a ' || d.nombre from public.dependencias d where d.id = new.dependencia_id)
    );
  elsif new.estado is distinct from old.estado then
    if not public.transicion_valida(old.estado, new.estado) then
      raise exception 'No se puede pasar un reporte de «%» a «%».', old.estado, new.estado
        using errcode = '22023';
    end if;
    new.actualizado_en := now();
    insert into public.historial_estados (reporte_id, estado_anterior, estado_nuevo, funcionario_id, nota)
    values (
      new.id, old.estado, new.estado,
      (select f.id from public.funcionarios f where f.id = auth.uid()),
      nullif(btrim(current_setting('reportatec.nota_estado', true)), '')
    );
  end if;
  return new;
end;
$$;

-- Cambio de estado desde el panel, con una nota opcional que queda en el historial.
-- Corre con los permisos del funcionario: las reglas RLS impiden tocar reportes de otra dependencia.
create or replace function public.cambiar_estado(
  p_reporte_id uuid,
  p_estado     public.estado_reporte,
  p_nota       text default null
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  perform set_config('reportatec.nota_estado', coalesce(p_nota, ''), true);
  update public.reportes set estado = p_estado where id = p_reporte_id;
  if not found then
    raise exception 'El reporte no existe o no pertenece a tu dependencia.' using errcode = '42501';
  end if;
end;
$$;

-- ---------- Consulta por folio ----------
-- Lo que el ciudadano puede ver de su reporte. No incluye la descripción, las fotos
-- ni las coordenadas exactas, por si alguien adivina un folio ajeno.
create or replace function public.consultar_folio(p_folio text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'folio',          r.folio,
    'estado',         r.estado,
    'categoria',      c.nombre,
    'dependencia',    d.nombre,
    'localidad',      l.nombre,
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
  from public.reportes r
  join public.categorias c on c.id = r.categoria_id
  left join public.dependencias d on d.id = r.dependencia_id
  left join public.localidades l on l.id = r.localidad_id
  where r.folio = upper(btrim(p_folio))
$$;

-- ---------- Permisos ----------
revoke all on function public.canalizar_reporte from public, anon, authenticated;
revoke all on function public.transicion_valida from public;
grant execute on function public.transicion_valida to authenticated;
revoke all on function public.cambiar_estado from public, anon;
grant execute on function public.cambiar_estado to authenticated;
revoke all on function public.consultar_folio from public;
grant execute on function public.consultar_folio to anon, authenticated;
