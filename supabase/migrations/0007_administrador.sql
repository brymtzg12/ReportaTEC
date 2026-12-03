-- Rol de administrador: una cuenta del panel que ve y atiende los reportes de todas las
-- dependencias. Las demás cuentas siguen viendo solo los de su dependencia.
-- Para hacer administradora una cuenta (desde el editor SQL de Supabase):
--   update public.funcionarios set es_admin = true where nombre = '...';

alter table public.funcionarios
  add column if not exists es_admin boolean not null default false;

comment on column public.funcionarios.es_admin is
  'Si es true, la cuenta ve y cambia el estado de los reportes de todas las dependencias.';

-- ¿La cuenta con sesión iniciada es administradora y está activa?
create or replace function public.soy_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select f.es_admin from public.funcionarios f where f.id = auth.uid() and f.activo),
    false
  )
$$;

revoke all on function public.soy_admin from public, anon;
grant execute on function public.soy_admin to authenticated;

-- ---------- Políticas: el administrador también pasa ----------
drop policy if exists "ve reportes de su dependencia" on public.reportes;
create policy "ve reportes de su dependencia" on public.reportes
  for select to authenticated
  using (dependencia_id = public.mi_dependencia() or public.soy_admin());

drop policy if exists "actualiza reportes de su dependencia" on public.reportes;
create policy "actualiza reportes de su dependencia" on public.reportes
  for update to authenticated
  using (dependencia_id = public.mi_dependencia() or public.soy_admin())
  with check (dependencia_id = public.mi_dependencia() or public.soy_admin());

drop policy if exists "ve fotos de su dependencia" on public.fotos_reporte;
create policy "ve fotos de su dependencia" on public.fotos_reporte
  for select to authenticated
  using (
    public.soy_admin()
    or exists (
      select 1 from public.reportes r
      where r.id = reporte_id and r.dependencia_id = public.mi_dependencia()
    )
  );

drop policy if exists "ve historial de su dependencia" on public.historial_estados;
create policy "ve historial de su dependencia" on public.historial_estados
  for select to authenticated
  using (
    public.soy_admin()
    or exists (
      select 1 from public.reportes r
      where r.id = reporte_id and r.dependencia_id = public.mi_dependencia()
    )
  );

drop policy if exists "funcionario ve fotos de su dependencia" on storage.objects;
create policy "funcionario ve fotos de su dependencia" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'fotos-reportes'
    and (
      public.soy_admin()
      or exists (
        select 1
        from public.fotos_reporte f
        join public.reportes r on r.id = f.reporte_id
        where f.ruta = storage.objects.name and r.dependencia_id = public.mi_dependencia()
      )
    )
  );

-- ---------- Vista del panel: agrega el nombre de la dependencia ----------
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
  d.nombre as dependencia
from public.reportes r
join public.categorias c on c.id = r.categoria_id
left join public.localidades l on l.id = r.localidad_id
left join public.zonas z on z.id = l.zona_id
left join public.dependencias d on d.id = r.dependencia_id;

revoke all on public.reportes_panel from public, anon;
grant select on public.reportes_panel to authenticated;
