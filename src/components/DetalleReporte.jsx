import { useEffect, useRef, useState } from 'react'
import { ESTADOS, formatearFecha } from '../lib/folios'
import { SIGUIENTES, accionPara, cambiarEstado, cargarHistorial, enlacesFotos } from '../lib/panel'

const NOTA_MAX = 500

/** Detalle de un reporte en el panel: datos, fotos, cambio de estado e historial. */
export default function DetalleReporte({ reporte, alCerrar, alCambiar, mostrarDependencia = false }) {
  const [fotos, setFotos] = useState({ estado: 'cargando', urls: [] })
  const [historial, setHistorial] = useState([])
  const [nuevoEstado, setNuevoEstado] = useState(null)
  const [nota, setNota] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const tituloRef = useRef(null)

  useEffect(() => {
    tituloRef.current?.focus()
    let activo = true
    enlacesFotos(reporte.fotos)
      .then((urls) => activo && setFotos({ estado: 'listo', urls }))
      .catch(() => activo && setFotos({ estado: 'error', urls: [] }))
    return () => { activo = false }
  }, [reporte.fotos])

  useEffect(() => {
    let activo = true
    cargarHistorial(reporte.id)
      .then((h) => activo && setHistorial(h))
      .catch(() => activo && setHistorial([]))
    return () => { activo = false }
  }, [reporte.id, reporte.estado])

  const opciones = SIGUIENTES[reporte.estado] ?? []
  const notaObligatoria = nuevoEstado === 'rechazado'

  async function guardar(evento) {
    evento.preventDefault()
    if (notaObligatoria && !nota.trim()) {
      setError('Explica al ciudadano por qué no procede su reporte.')
      return
    }
    setGuardando(true)
    setError('')
    try {
      await cambiarEstado(reporte.id, nuevoEstado, nota)
      setNuevoEstado(null)
      setNota('')
      await alCambiar()
    } catch (e) {
      setError(e?.message || 'No se pudo guardar el cambio. Inténtalo de nuevo.')
    } finally {
      setGuardando(false)
    }
  }

  const mapa =
    reporte.lat != null
      ? `https://www.openstreetmap.org/?mlat=${reporte.lat}&mlon=${reporte.lng}#map=18/${reporte.lat}/${reporte.lng}`
      : null

  return (
    <article className="detalle" aria-labelledby="detalle-titulo">
      <div className="detalle__barra">
        <button type="button" className="boton-texto detalle__volver" onClick={alCerrar}>← Volver a la lista</button>
        <button type="button" className="detalle__cerrar" onClick={alCerrar} aria-label="Cerrar detalle">×</button>
      </div>

      <header className="detalle__cabecera">
        <div>
          <h2 id="detalle-titulo" className="detalle__folio" tabIndex={-1} ref={tituloRef}>{reporte.folio}</h2>
          <p className="detalle__categoria">{reporte.categoria}</p>
        </div>
        <span className={`sello-estado sello-estado--${reporte.estado}`}>{ESTADOS[reporte.estado].nombre}</span>
      </header>

      <dl className="seguimiento__datos">
        <div><dt>Recibido</dt><dd>{formatearFecha(reporte.creado_en)}</dd></div>
        {mostrarDependencia && <div><dt>Dependencia</dt><dd>{reporte.dependencia ?? 'Sin asignar'}</dd></div>}
        <div>
          <dt>Lugar</dt>
          <dd>{reporte.localidad ?? 'Sin colonia'}{reporte.zona ? `, zona ${reporte.zona}` : ''}</dd>
        </div>
        {mapa && (
          <div>
            <dt>GPS</dt>
            <dd>
              <a href={mapa} target="_blank" rel="noreferrer">Ver en el mapa</a>
              {reporte.precision_m != null && <span className="detalle__precision"> ±{reporte.precision_m} m</span>}
            </dd>
          </div>
        )}
        {reporte.referencia && <div><dt>Referencia</dt><dd>{reporte.referencia}</dd></div>}
      </dl>

      <p className="detalle__descripcion">{reporte.descripcion}</p>

      <div className="detalle__fotos">
        {fotos.estado === 'cargando' && <p className="tablero__vacio" role="status">Cargando fotos…</p>}
        {fotos.estado === 'error' && <p className="tablero__vacio">No se pudieron cargar las fotos.</p>}
        {fotos.urls.map((url, i) => (
          <a key={url} href={url} target="_blank" rel="noreferrer" className="detalle__foto">
            <img src={url} alt={`Foto ${i + 1} del reporte ${reporte.folio}`} loading="lazy" />
          </a>
        ))}
      </div>

      <section className="cambio" aria-labelledby="cambio-titulo">
        <h3 id="cambio-titulo" className="seguimiento__subtitulo">Actualizar estado</h3>
        {opciones.length === 0 ? (
          <p className="tablero__vacio">Este reporte está cerrado; ya no cambia de estado.</p>
        ) : (
          <form onSubmit={guardar}>
            <div className="cambio__opciones" role="group" aria-label="Nuevo estado">
              {opciones.map((estado) => (
                <button
                  key={estado}
                  type="button"
                  className={`boton boton--chico ${nuevoEstado === estado ? '' : 'boton--secundario'}`}
                  aria-pressed={nuevoEstado === estado}
                  onClick={() => { setNuevoEstado(estado); setError('') }}
                >
                  {accionPara(reporte.estado, estado)}
                </button>
              ))}
            </div>

            {nuevoEstado && (
              <div className="cambio__confirmar">
                <div className="campo">
                  <label htmlFor="nota">
                    Nota para el ciudadano{' '}
                    <span className="campo__opcional">{notaObligatoria ? '(obligatoria)' : '(opcional)'}</span>
                  </label>
                  <textarea
                    id="nota"
                    className="control"
                    value={nota}
                    maxLength={NOTA_MAX}
                    onChange={(e) => setNota(e.target.value)}
                    aria-describedby="nota-ayuda"
                    placeholder={notaObligatoria ? 'Ej. El terreno es propiedad privada; se turnó a…' : 'Ej. La cuadrilla pasa el jueves.'}
                  />
                  <p id="nota-ayuda" className="buscador__ayuda">
                    El ciudadano la verá al consultar su folio. No escribas datos personales.
                  </p>
                </div>
                {error && <p className="error-campo" role="alert">{error}</p>}
                <div className="cambio__botones">
                  <button type="submit" className="boton boton--chico" disabled={guardando}>
                    {guardando ? 'Guardando…' : `Confirmar: ${ESTADOS[nuevoEstado].nombre}`}
                  </button>
                  <button type="button" className="boton-texto" onClick={() => { setNuevoEstado(null); setError('') }}>
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </form>
        )}
      </section>

      <h3 className="seguimiento__subtitulo">Historial</h3>
      <ol className="historial" role="list">
        {historial.map((h) => (
          <li key={h.id} className="historial__evento">
            <time dateTime={h.creado_en} className="historial__fecha">{formatearFecha(h.creado_en)}</time>
            <strong>{ESTADOS[h.estado_nuevo]?.nombre ?? h.estado_nuevo}</strong>
            {h.nota && <p className="historial__nota">{h.nota}</p>}
          </li>
        ))}
      </ol>
    </article>
  )
}
