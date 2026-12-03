import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ESTADOS,
  FORMATO_FOLIO,
  consultarFolio,
  foliosGuardados,
  formatearFecha,
  normalizarFolio,
} from '../lib/folios'
import { supabase } from '../lib/supabase'

const RUTA_NORMAL = ['recibido', 'asignado', 'en_proceso', 'resuelto']

export default function Folio() {
  const [params, setParams] = useSearchParams()
  const folioUrl = params.get('f') ?? ''
  const [texto, setTexto] = useState(folioUrl)
  const [consulta, setConsulta] = useState({ estado: 'inactivo' })
  const [guardados] = useState(foliosGuardados)
  const resultadoRef = useRef(null)

  const buscar = useCallback(async (folio) => {
    if (!FORMATO_FOLIO.test(folio)) {
      setConsulta({ estado: 'invalido' })
      return
    }
    setConsulta({ estado: 'buscando' })
    try {
      const reporte = await consultarFolio(folio)
      setConsulta(reporte ? { estado: 'listo', reporte } : { estado: 'no-existe', folio })
    } catch (error) {
      console.error('Error al consultar el folio', error)
      // 22023: la base frenó la consulta por demasiados folios inexistentes desde esta conexión
      setConsulta(error?.code === '22023' && error.message
        ? { estado: 'error', mensaje: error.message }
        : { estado: 'error' })
    }
    requestAnimationFrame(() => resultadoRef.current?.focus())
  }, [])

  // Si se llega con ?f=RT-…, se consulta en automático
  useEffect(() => {
    if (!folioUrl || !supabase) return
    const folio = normalizarFolio(folioUrl)
    setTexto(folio)
    buscar(folio)
  }, [folioUrl, buscar])

  function enviar(evento) {
    evento.preventDefault()
    const folio = normalizarFolio(texto)
    setTexto(folio)
    if (folio === folioUrl) buscar(folio)
    else setParams({ f: folio })
  }

  const invalido = consulta.estado === 'invalido'

  return (
    <div className="pagina contenedor">
      <header className="pagina__cabecera">
        <h1>Consulta tu folio</h1>
        <p>Escribe el folio que recibiste al enviar tu reporte para ver en qué estado está.</p>
      </header>

      <div className="consulta">
      <div className="consulta__lado">

      {!supabase ? (
        <p className="nota nota--modo">
          <strong>Modo sin conexión a la base de datos.</strong> Falta el archivo <code>.env</code> con las claves de
          Supabase, así que no se pueden consultar folios.
        </p>
      ) : (
        <form className="buscador" onSubmit={enviar} noValidate role="search">
          <label htmlFor="folio" className="buscador__etiqueta">Folio</label>
          <div className="buscador__fila">
            <input
              id="folio"
              className="control control--folio"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="RT-2612-K7Q3M8P"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              aria-invalid={invalido || undefined}
              aria-describedby={invalido ? 'error-folio' : 'ayuda-folio'}
            />
            <button type="submit" className="boton" disabled={consulta.estado === 'buscando'}>
              {consulta.estado === 'buscando' ? 'Buscando…' : 'Consultar'}
            </button>
          </div>
          {invalido ? (
            <p id="error-folio" className="error-campo">
              Revisa el folio: empieza con RT y tiene la forma RT-2612-K7Q3M8P.
            </p>
          ) : (
            <p id="ayuda-folio" className="buscador__ayuda">Puedes escribirlo con o sin guiones.</p>
          )}
        </form>
      )}

      {guardados.length > 0 && (
        <section className="guardados" aria-labelledby="titulo-guardados">
          <h2 id="titulo-guardados" className="guardados__titulo">Enviados desde este celular</h2>
          <ul role="list">
            {guardados.map((g) => (
              <li key={g.folio}>
                <Link
                  to={`/folio?f=${encodeURIComponent(g.folio)}`}
                  className="guardado"
                  aria-current={consulta.reporte?.folio === g.folio || undefined}
                >
                  <span className="guardado__folio">{g.folio}</span>
                  <span className="guardado__dato">{g.categoria ?? 'Reporte'}, {formatearFecha(g.fecha)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      </div>

      <div className="resultado" ref={resultadoRef} tabIndex={-1} aria-live="polite">
        {(consulta.estado === 'inactivo' || consulta.estado === 'invalido') && (
          <div className="resultado__vacio">
            <p>Aquí aparece el avance de tu reporte: quién lo atiende, en qué paso va y las notas de la dependencia.</p>
          </div>
        )}
        {consulta.estado === 'buscando' && (
          <div className="resultado__vacio" role="status"><span className="girando" aria-hidden="true" /> Buscando el folio…</div>
        )}
        {consulta.estado === 'listo' && <Seguimiento reporte={consulta.reporte} />}
        {consulta.estado === 'no-existe' && (
          <div className="marcador">
            <p><strong>No encontramos el folio {consulta.folio}.</strong></p>
            <p>Revisa que esté bien escrito. Si acabas de enviar el reporte y no tenías señal, quizá no alcanzó a llegar.</p>
          </div>
        )}
        {consulta.estado === 'error' && (
          <div className="alerta">
            <strong>No se pudo consultar el folio.</strong>
            {consulta.mensaje ?? 'Revisa tu conexión a internet e inténtalo de nuevo.'}
          </div>
        )}
      </div>
      </div>
    </div>
  )
}

function Seguimiento({ reporte }) {
  const rechazado = reporte.estado === 'rechazado'
  const actual = RUTA_NORMAL.indexOf(reporte.estado)
  const historial = [...reporte.historial].reverse()

  return (
    <article className="comprobante">
      <header className="comprobante__cabeza">
        <div>
          <span className="comprobante__rotulo">Folio</span>
          <h2 className="comprobante__folio">{reporte.folio}</h2>
        </div>
        <span className={`sello-estado sello-estado--${reporte.estado}`}>{ESTADOS[reporte.estado]?.nombre}</span>
      </header>
      <div className="comprobante__cuerpo">

      <dl className="seguimiento__datos">
        <div><dt>Problema</dt><dd>{reporte.categoria}</dd></div>
        <div><dt>Lo atiende</dt><dd>{reporte.dependencia ?? 'Por asignar'}</dd></div>
        {reporte.localidad && <div><dt>Lugar</dt><dd>{reporte.localidad}</dd></div>}
        <div><dt>Enviado</dt><dd>{formatearFecha(reporte.creado_en)}</dd></div>
      </dl>

      {!rechazado && (
        <ol className="ruta" aria-label="Avance del reporte">
          {RUTA_NORMAL.map((estado, i) => (
            <li
              key={estado}
              className={`ruta__paso${i < actual ? ' ruta__paso--hecho' : ''}${i === actual ? ' ruta__paso--actual' : ''}`}
              aria-current={i === actual ? 'step' : undefined}
            >
              <span className="ruta__punto" aria-hidden="true" />
              <span className="ruta__nombre">{ESTADOS[estado].nombre}</span>
            </li>
          ))}
        </ol>
      )}
      <p className="seguimiento__detalle">{ESTADOS[reporte.estado]?.detalle}</p>

      <h3 className="seguimiento__subtitulo">Historial</h3>
      <ol className="historial" role="list">
        {historial.map((h, i) => (
          <li key={`${h.fecha}-${i}`} className="historial__evento">
            <time dateTime={h.fecha} className="historial__fecha">{formatearFecha(h.fecha)}</time>
            <strong>{ESTADOS[h.estado]?.nombre ?? h.estado}</strong>
            {h.nota && <p className="historial__nota">{h.nota}</p>}
          </li>
        ))}
      </ol>
      </div>
    </article>
  )
}
