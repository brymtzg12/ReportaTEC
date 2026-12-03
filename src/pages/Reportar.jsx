import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import CampoFotos from '../components/CampoFotos'
import CampoUbicacion from '../components/CampoUbicacion'
import { ICONO_CATEGORIA } from '../components/Iconos'
import { CATALOGOS_RESPALDO, cargarCatalogos } from '../lib/catalogos'
import { formatearPeso } from '../lib/comprimirImagen'
import { enviarReporte, mensajeDeError, nuevaClaveEnvio } from '../lib/enviarReporte'
import { guardarFolio } from '../lib/folios'
import { supabase } from '../lib/supabase'

const DESCRIPCION_MIN = 10
const DESCRIPCION_MAX = 500

/** Revisa el formulario y regresa un objeto { campo: mensaje } con lo que falta. */
function validar({ categoriaId, descripcion, fotos, gps, localidadId, localidadOtra }) {
  const errores = {}
  if (!categoriaId) errores.categoria = 'Elige qué tipo de problema es.'

  if (fotos.some((f) => f.procesando)) errores.fotos = 'Espera a que terminen de prepararse las fotos.'
  else if (fotos.length === 0) errores.fotos = 'Agrega al menos una foto del problema.'

  const otra = localidadOtra.trim()
  if (otra && otra.length < 3) {
    errores.ubicacion = 'Escribe el nombre completo de tu colonia o ejido.'
  } else if (gps.estado !== 'listo' && !localidadId && !otra) {
    errores.ubicacion = 'Indica dónde está: usa tu ubicación o busca tu colonia o ejido.'
  }

  const texto = descripcion.trim()
  if (texto.length < DESCRIPCION_MIN) {
    errores.descripcion = `Cuéntanos un poco más: escribe al menos ${DESCRIPCION_MIN} letras.`
  } else if (texto.length > DESCRIPCION_MAX) {
    errores.descripcion = `La descripción puede tener hasta ${DESCRIPCION_MAX} letras.`
  }
  return errores
}

const CAMPO_DE_ERROR = { categoria: 'categoria-0', descripcion: 'descripcion', fotos: 'fotos', ubicacion: 'localidad' }
const ENVIO_INICIAL = { estado: 'inactivo', progreso: '', mensaje: '' }

export default function Reportar() {
  const [catalogos, setCatalogos] = useState({ ...CATALOGOS_RESPALDO, origen: 'cargando' })
  const [categoriaId, setCategoriaId] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [fotos, setFotos] = useState([])
  const [gps, setGps] = useState({ estado: 'inactivo' })
  const [localidadId, setLocalidadId] = useState('')
  const [localidadOtra, setLocalidadOtra] = useState('')
  const [referencia, setReferencia] = useState('')
  const [intentoEnviar, setIntentoEnviar] = useState(false)
  const [envio, setEnvio] = useState(ENVIO_INICIAL)
  const [listo, setListo] = useState(null)
  const [copiado, setCopiado] = useState(false)
  const alertaRef = useRef(null)
  const resultadoRef = useRef(null)
  // La clave de envío se conserva entre reintentos mientras el reporte no cambie.
  const claveRef = useRef({ clave: null, firma: null })

  useEffect(() => {
    let activo = true
    cargarCatalogos()
      .then((datos) => activo && setCatalogos(datos))
      .catch(() => activo && setCatalogos({ ...CATALOGOS_RESPALDO, origen: 'error' }))
    return () => { activo = false }
  }, [])

  const errores = validar({ categoriaId, descripcion, fotos, gps, localidadId, localidadOtra })
  const mostrar = (campo) => (intentoEnviar ? errores[campo] : undefined)
  const largo = descripcion.trim().length
  const enviando = envio.estado === 'enviando'

  async function mandar() {
    const datos = {
      categoriaId,
      descripcion: descripcion.trim(),
      fotos: fotos.map((f) => f.archivo),
      localidadId,
      localidadOtra: localidadId ? '' : localidadOtra.trim(),
      gps: gps.estado === 'listo' ? gps : null,
      referencia: referencia.trim(),
    }
    const categoria = catalogos.categorias.find((c) => String(c.id) === categoriaId)

    // Sin base de datos configurada: solo se muestra lo que se enviaría.
    if (!supabase) {
      const localidad = catalogos.localidades.find((l) => String(l.id) === localidadId)
      setListo({
        vistaPrevia: true,
        categoria: categoria?.nombre,
        descripcion: datos.descripcion,
        fotos: datos.fotos.map((f) => f.size),
        ubicacion: datos.gps ? `${gps.lat.toFixed(5)}, ${gps.lng.toFixed(5)} (±${gps.precision} m)` : null,
        localidad: localidad ? `${localidad.nombre} · zona ${localidad.zona}` : datos.localidadOtra || null,
      })
      return
    }

    const firma = JSON.stringify([categoriaId, datos.descripcion, fotos.map((f) => f.id), localidadId, datos.localidadOtra, gps.lat, gps.lng, datos.referencia])
    if (claveRef.current.firma !== firma) claveRef.current = { clave: nuevaClaveEnvio(), firma }

    setEnvio({ estado: 'enviando', progreso: 'Preparando…', mensaje: '' })
    try {
      const folio = await enviarReporte({ ...datos, claveEnvio: claveRef.current.clave }, (progreso) =>
        setEnvio((e) => ({ ...e, progreso })),
      )
      guardarFolio(folio, categoria?.nombre)
      setListo({ folio, categoria: categoria?.nombre })
      setEnvio(ENVIO_INICIAL)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      requestAnimationFrame(() => resultadoRef.current?.focus())
    } catch (error) {
      console.error('Error al enviar el reporte', error)
      setEnvio({ estado: 'error', progreso: '', mensaje: mensajeDeError(error) })
    }
  }

  // Si el envío falló por falta de señal, se reintenta solo al volver la conexión.
  const mandarRef = useRef(mandar)
  mandarRef.current = mandar
  useEffect(() => {
    if (envio.estado !== 'error') return
    const alVolver = () => mandarRef.current()
    window.addEventListener('online', alVolver)
    return () => window.removeEventListener('online', alVolver)
  }, [envio.estado])

  function enviar(evento) {
    evento.preventDefault()
    if (enviando) return
    setIntentoEnviar(true)
    if (Object.keys(errores).length > 0) {
      // Lleva el foco al resumen de errores para que se lea en voz alta
      requestAnimationFrame(() => alertaRef.current?.focus())
      return
    }
    mandar()
  }

  function nuevoReporte() {
    setListo(null)
    setIntentoEnviar(false)
    setEnvio(ENVIO_INICIAL)
    setCategoriaId('')
    setDescripcion('')
    fotos.forEach((f) => f.url && URL.revokeObjectURL(f.url))
    setFotos([])
    setGps({ estado: 'inactivo' })
    setLocalidadId('')
    setLocalidadOtra('')
    setReferencia('')
    setCopiado(false)
    claveRef.current = { clave: null, firma: null }
    window.scrollTo({ top: 0 })
  }

  async function copiarFolio() {
    try {
      await navigator.clipboard.writeText(listo.folio)
      setCopiado(true)
    } catch {
      setCopiado(false)
    }
  }

  const listaErrores = Object.entries(errores)

  return (
    <div className="pagina contenedor">
      {listo?.folio && (
        <section className="confirmacion entrada" aria-labelledby="titulo-folio">
          <p className="etiqueta">Reporte enviado</p>
          <h2 id="titulo-folio" tabIndex={-1} ref={resultadoRef}>Recibimos tu reporte</h2>
          <p>Guarda este folio. Con él puedes ver en qué va tu reporte.</p>
          <div className="folio-emitido">
            <span className="folio-emitido__etiqueta">Tu folio</span>
            <strong className="folio-emitido__valor">{listo.folio}</strong>
            <button type="button" className="boton boton--secundario boton--chico" onClick={copiarFolio}>
              {copiado ? 'Copiado' : 'Copiar folio'}
            </button>
          </div>
          <p className="confirmacion__nota">
            {listo.categoria ? `Tu reporte de «${listo.categoria}» ya se turnó a la dependencia que lo atiende. ` : ''}
            El folio también queda guardado en este celular, en «Mi folio».
          </p>
          <div className="confirmacion__acciones">
            <Link className="boton" to={`/folio?f=${encodeURIComponent(listo.folio)}`}>Ver seguimiento</Link>
            <button type="button" className="boton-texto" onClick={nuevoReporte}>Hacer otro reporte</button>
          </div>
        </section>
      )}

      {listo?.vistaPrevia && (
        <section className="confirmacion entrada" aria-live="polite">
          <p className="etiqueta">Vista previa · sin base de datos</p>
          <h2>El reporte está completo</h2>
          <p>Falta el archivo <code>.env</code> con las claves de Supabase, así que no se guardó. Esto es lo que se enviaría:</p>
          <dl>
            <dt>Problema</dt><dd>{listo.categoria}</dd>
            <dt>Descripción</dt><dd>{listo.descripcion}</dd>
            <dt>Fotos</dt><dd>{listo.fotos.length} ({listo.fotos.map(formatearPeso).join(', ')})</dd>
            {listo.ubicacion && <><dt>GPS</dt><dd>{listo.ubicacion}</dd></>}
            {listo.localidad && <><dt>Lugar</dt><dd>{listo.localidad}</dd></>}
          </dl>
          <div className="confirmacion__acciones">
            <button type="button" className="boton boton--secundario" onClick={() => setListo(null)}>
              Volver al formulario
            </button>
            <button type="button" className="boton-texto" onClick={nuevoReporte}>Empezar otro reporte</button>
          </div>
        </section>
      )}

      <div hidden={Boolean(listo)}>
        <header className="pagina__cabecera entrada">
          <p className="etiqueta">Nuevo reporte</p>
          <h1>¿Qué problema encontraste?</h1>
          <p>Llena los cuatro pasos. Tu reporte llega a la dependencia que atiende ese tipo de problema en tu zona.</p>
        </header>

        {catalogos.origen === 'respaldo' && (
          <p className="nota nota--modo">
            <strong>Modo sin conexión a la base de datos.</strong> Falta el archivo <code>.env</code> con las claves de
            Supabase; se usan categorías y colonias de ejemplo.
          </p>
        )}
        {catalogos.origen === 'error' && (
          <p className="nota nota--modo">
            No se pudo cargar la lista de categorías y colonias. Se muestran las de respaldo; revisa tu conexión.
          </p>
        )}

        <form className="formulario" onSubmit={enviar} noValidate aria-busy={enviando}>
          <fieldset className="formulario__campos" disabled={enviando}>
            {/* 01 · Categoría */}
            <div className="bloque">
              <span className="bloque__numero" aria-hidden="true">01</span>
              <fieldset aria-describedby={mostrar('categoria') ? 'error-categoria' : undefined}>
                <legend>Tipo de problema</legend>
                <p className="bloque__ayuda">Elige el que más se parezca.</p>
                <div className="categorias">
                  {catalogos.categorias.map((c, i) => {
                    const Icono = ICONO_CATEGORIA[c.clave] ?? ICONO_CATEGORIA.otro
                    return (
                      <label key={c.id} className="categoria">
                        <input
                          id={`categoria-${i}`}
                          type="radio"
                          name="categoria"
                          value={c.id}
                          checked={categoriaId === String(c.id)}
                          onChange={(e) => setCategoriaId(e.target.value)}
                        />
                        <span className="categoria__tarjeta">
                          <Icono className="categoria__icono" />
                          <span>
                            <span className="categoria__nombre">{c.nombre}</span>
                            <span className="categoria__desc">{c.descripcion}</span>
                          </span>
                        </span>
                      </label>
                    )
                  })}
                </div>
                {mostrar('categoria') && <p id="error-categoria" className="error-campo">{errores.categoria}</p>}
              </fieldset>
            </div>

            {/* 02 · Fotos */}
            <div className="bloque">
              <span className="bloque__numero" aria-hidden="true">02</span>
              <fieldset>
                <legend>Fotos</legend>
                <p className="bloque__ayuda">Hasta tres. Que se vea bien el problema y algo del lugar.</p>
                <CampoFotos fotos={fotos} setFotos={setFotos} idError={mostrar('fotos') ? 'error-fotos' : undefined} />
                {mostrar('fotos') && <p id="error-fotos" className="error-campo">{errores.fotos}</p>}
              </fieldset>
            </div>

            {/* 03 · Ubicación */}
            <div className="bloque">
              <span className="bloque__numero" aria-hidden="true">03</span>
              <fieldset>
                <legend>¿Dónde está?</legend>
                <p className="bloque__ayuda">Con una de las dos opciones es suficiente.</p>
                <CampoUbicacion
                  gps={gps}
                  setGps={setGps}
                  localidadId={localidadId}
                  setLocalidadId={setLocalidadId}
                  localidadOtra={localidadOtra}
                  setLocalidadOtra={setLocalidadOtra}
                  referencia={referencia}
                  setReferencia={setReferencia}
                  localidades={catalogos.localidades}
                  idError={mostrar('ubicacion') ? 'error-ubicacion' : undefined}
                />
                {mostrar('ubicacion') && <p id="error-ubicacion" className="error-campo">{errores.ubicacion}</p>}
              </fieldset>
            </div>

            {/* 04 · Descripción */}
            <div className="bloque">
              <span className="bloque__numero" aria-hidden="true">04</span>
              <div>
                <label htmlFor="descripcion" className="bloque__titulo">Cuéntanos qué pasa</label>
                <p className="bloque__ayuda">Desde cuándo está así, qué tan grande es o si afecta a alguien.</p>
                <div className="campo">
                  <textarea
                    id="descripcion"
                    className="control"
                    value={descripcion}
                    onChange={(e) => setDescripcion(e.target.value)}
                    maxLength={DESCRIPCION_MAX + 50}
                    aria-invalid={Boolean(mostrar('descripcion')) || undefined}
                    aria-describedby={`contador-descripcion${mostrar('descripcion') ? ' error-descripcion' : ''}`}
                    placeholder="Ej. Hay una fuga de aguas negras desde hace tres días y ya llega a la banqueta."
                  />
                  <span id="contador-descripcion" className={`contador${largo > DESCRIPCION_MAX ? ' contador--limite' : ''}`}>
                    {largo} / {DESCRIPCION_MAX}
                  </span>
                </div>
                {mostrar('descripcion') && <p id="error-descripcion" className="error-campo">{errores.descripcion}</p>}
              </div>
            </div>
          </fieldset>

          <div className="envio">
            {intentoEnviar && listaErrores.length > 0 && (
              <div className="alerta" role="alert" tabIndex={-1} ref={alertaRef}>
                <strong>Falta completar {listaErrores.length === 1 ? 'un paso' : `${listaErrores.length} pasos`}:</strong>
                <ul>
                  {listaErrores.map(([campo, mensaje]) => (
                    <li key={campo}>
                      <a
                        href={`#${CAMPO_DE_ERROR[campo]}`}
                        onClick={(e) => {
                          // Si escribió su colonia a mano, el campo visible es otro.
                          const otra = campo === 'ubicacion' && document.getElementById('localidad-otra')
                          if (otra) { e.preventDefault(); otra.focus() }
                        }}
                      >
                        {mensaje}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {envio.estado === 'error' && (
              <div className="alerta" role="alert">
                <strong>Tu reporte no se envió todavía.</strong>
                {envio.mensaje}
              </div>
            )}
            <button type="submit" className="boton boton--bloque" disabled={enviando}>
              {enviando && <span className="girando girando--boton" aria-hidden="true" />}
              {enviando ? envio.progreso : envio.estado === 'error' ? 'Reintentar envío' : 'Enviar reporte'}
            </button>
            <p className="envio__resumen" aria-live="polite">
              {enviando
                ? 'No cierres esta página. Si se va la señal, se reintenta solo.'
                : 'Al enviarlo recibirás un folio para consultar su avance.'}
            </p>
          </div>
        </form>
      </div>
    </div>
  )
}
