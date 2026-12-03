import { useEffect, useMemo, useState } from 'react'
import { cargarResoluciones } from '../lib/panel'

const DIAS_ATRASO = 7
const ABIERTOS = ['recibido', 'asignado', 'en_proceso']
const HORA = 3600 * 1000

function formatearDuracion(ms) {
  if (ms < HORA) return `${Math.max(1, Math.round(ms / 60000))} min`
  if (ms < 48 * HORA) return `${Math.round(ms / HORA)} h`
  return `${(ms / (24 * HORA)).toFixed(1)} días`
}

/** Cuenta reportes por un campo y regresa [{ nombre, total }] de mayor a menor. */
function agrupar(reportes, campo, vacio) {
  const cuenta = new Map()
  for (const r of reportes) {
    const clave = r[campo] ?? vacio
    cuenta.set(clave, (cuenta.get(clave) ?? 0) + 1)
  }
  return [...cuenta].map(([nombre, total]) => ({ nombre, total })).sort((a, b) => b.total - a.total)
}

/** Indicadores de atención de la dependencia, calculados con sus reportes. */
export default function Indicadores({ reportes, porDependencia = false }) {
  const [resoluciones, setResoluciones] = useState(null)

  useEffect(() => {
    let activo = true
    cargarResoluciones()
      .then((r) => activo && setResoluciones(r))
      .catch(() => activo && setResoluciones({}))
    return () => { activo = false }
  }, [reportes])

  const datos = useMemo(() => {
    const ahora = Date.now()
    const total = reportes.length
    const resueltos = reportes.filter((r) => r.estado === 'resuelto')
    const abiertos = reportes.filter((r) => ABIERTOS.includes(r.estado))
    const atrasados = abiertos.filter((r) => ahora - new Date(r.creado_en) > DIAS_ATRASO * 24 * HORA)

    const tiempos = resueltos
      .map((r) => resoluciones?.[r.id] && new Date(resoluciones[r.id]) - new Date(r.creado_en))
      .filter((t) => t > 0)
    const promedio = tiempos.length ? tiempos.reduce((a, b) => a + b, 0) / tiempos.length : null

    return {
      total,
      abiertos: abiertos.length,
      porcentaje: total ? Math.round((resueltos.length / total) * 100) : 0,
      resueltos: resueltos.length,
      promedio,
      atrasados: atrasados.length,
      porCategoria: agrupar(reportes, 'categoria', 'Sin categoría'),
      porLugar: agrupar(reportes, 'localidad', 'Sin colonia (solo GPS)').slice(0, 8),
      porDependencia: agrupar(reportes, 'dependencia', 'Sin dependencia'),
    }
  }, [reportes, resoluciones])

  if (reportes.length === 0) {
    return (
      <p className="tablero__vacio">
        {porDependencia
          ? 'Todavía no hay reportes con este filtro.'
          : 'Cuando tu dependencia reciba reportes, aquí verás sus indicadores.'}
      </p>
    )
  }

  return (
    <section className="indicadores" aria-label="Indicadores de atención">
      <dl className="kpis">
        <div className="kpi">
          <dt>Reportes</dt>
          <dd className="kpi__valor">{datos.total}</dd>
          <dd className="kpi__nota">{datos.abiertos} abiertos</dd>
        </div>
        <div className="kpi">
          <dt>Resueltos</dt>
          <dd className="kpi__valor">{datos.porcentaje}%</dd>
          <dd className="kpi__nota">{datos.resueltos} de {datos.total}</dd>
        </div>
        <div className="kpi">
          <dt>Tiempo promedio de atención</dt>
          <dd className="kpi__valor">
            {resoluciones === null ? '…' : datos.promedio == null ? '—' : formatearDuracion(datos.promedio)}
          </dd>
          <dd className="kpi__nota">de recibido a resuelto</dd>
        </div>
        <div className={`kpi${datos.atrasados > 0 ? ' kpi--alerta' : ''}`}>
          <dt>Atrasados</dt>
          <dd className="kpi__valor">{datos.atrasados}</dd>
          <dd className="kpi__nota">
            {datos.atrasados > 0 && <span className="kpi__icono" aria-hidden="true">!</span>}
            abiertos hace más de {DIAS_ATRASO} días
          </dd>
        </div>
      </dl>

      <div className="barras-rejilla">
        <Barras titulo="Por tipo de problema" filas={datos.porCategoria} />
        <Barras titulo="Por colonia o ejido" filas={datos.porLugar} />
        {porDependencia && datos.porDependencia.length > 1 && (
          <Barras titulo="Por dependencia" filas={datos.porDependencia} />
        )}
      </div>
    </section>
  )
}

/** Barras horizontales de una sola serie, con el valor escrito al final de cada barra. */
function Barras({ titulo, filas }) {
  const maximo = Math.max(...filas.map((f) => f.total), 1)
  return (
    <figure className="barras">
      <figcaption className="barras__titulo">{titulo}</figcaption>
      <dl className="barras__lista">
        {filas.map((f) => (
          <div key={f.nombre} className="barras__fila" title={`${f.nombre}: ${f.total}`}>
            <dt className="barras__nombre">{f.nombre}</dt>
            <dd className="barras__valor">
              <span className="barras__barra" style={{ '--ancho': `${(f.total / maximo) * 100}%` }} aria-hidden="true" />
              <span className="barras__numero">{f.total}</span>
            </dd>
          </div>
        ))}
      </dl>
    </figure>
  )
}
