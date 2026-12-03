
create view public.reportes_panel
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
  ) as fotos
from public.reportes r
join public.categorias c on c.id = r.categoria_id
left join public.localidades l on l.id = r.localidad_id
left join public.zonas z on z.id = l.zona_id;

revoke all on public.reportes_panel from public, anon;
grant select on public.reportes_panel to authenticated;
