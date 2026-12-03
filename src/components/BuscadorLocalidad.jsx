import { useId, useMemo, useRef, useState } from 'react'

const MAX_RESULTADOS = 40
const TIPOS = [
  ['todas', 'Todas'],
  ['colonia', 'Colonias'],
  ['ejido', 'Ejidos y comunidades'],
]
const OTRA = 'otra'

/** Quita acentos y mayúsculas para buscar "bolivar" y encontrar "Bolívar". */
const normalizar = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

/** Palabras que la gente antepone ("ejido San Ignacio", "col. Centro") y que no siempre están en el nombre. */
const GENERICAS = new Set(['ejido', 'ej', 'colonia', 'col', 'fracc', 'fraccionamiento', 'barrio', 'rancheria', 'rancho', 'comunidad', 'poblado'])
const palabras = (t) => normalizar(t).split(/[^a-z0-9ñ]+/).filter((p) => p && !GENERICAS.has(p))

/**
 * Buscador de colonia o ejido (combobox accesible).
 * Si el lugar no está en la lista, el ciudadano puede escribir el nombre de una colonia nueva.
 */
export default function BuscadorLocalidad({ localidades, localidadId, setLocalidadId, otra, setOtra, idError }) {
  const base = useId()
  const idLista = `${base}-lista`
  const [texto, setTexto] = useState('')
  const [tipo, setTipo] = useState('todas')
  const [abierto, setAbierto] = useState(false)
  const [activo, setActivo] = useState(0)
  const [modoOtra, setModoOtra] = useState(Boolean(otra))
  const entradaRef = useRef(null)
  const otraRef = useRef(null)

  const indice = useMemo(
    () => localidades.map((l) => ({ ...l, clave: normalizar(`${l.nombre} ${l.zona ?? ''}`) })),
    [localidades],
  )

  const resultados = useMemo(() => {
    const buscadas = palabras(texto)
    const q = buscadas.join(' ')
    const filtrados = indice.filter(
      (l) => (tipo === 'todas' || l.tipo === tipo) && buscadas.every((p) => l.clave.includes(p)),
    )
    // Primero los que empiezan con lo escrito
    if (q) filtrados.sort((a, b) => Number(!normalizar(a.nombre).startsWith(q)) - Number(!normalizar(b.nombre).startsWith(q)))
    return filtrados
  }, [indice, texto, tipo])

  const visibles = resultados.slice(0, MAX_RESULTADOS)
  const opciones = [...visibles, { id: OTRA }]
  const seleccionada = localidades.find((l) => String(l.id) === String(localidadId))

  function elegir(opcion) {
    if (opcion.id === OTRA) {
      setLocalidadId('')
      setModoOtra(true)
      if (!otra && texto.trim()) setOtra(texto.trim())
      setAbierto(false)
      requestAnimationFrame(() => otraRef.current?.focus())
      return
    }
    setLocalidadId(String(opcion.id))
    setOtra('')
    setModoOtra(false)
    setTexto('')
    setAbierto(false)
  }

  function cambiar() {
    setLocalidadId('')
    setOtra('')
    setModoOtra(false)
    requestAnimationFrame(() => entradaRef.current?.focus())
  }

  function teclado(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setAbierto(true)
      setActivo((i) => Math.min(i + 1, opciones.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActivo((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && abierto) {
      e.preventDefault()
      elegir(opciones[activo])
    } else if (e.key === 'Escape') {
      setAbierto(false)
    }
  }

  // Ya eligió una de la lista
  if (seleccionada) {
    return (
      <div className="localidad-elegida">
        <div>
          <span className="localidad-elegida__nombre">{seleccionada.nombre}</span>
          <span className="localidad-elegida__dato">
            {seleccionada.tipo === 'colonia'
              ? `Colonia${seleccionada.zona ? ` · zona ${seleccionada.zona}` : ''}`
              : 'Ejido o comunidad'}
          </span>
        </div>
        <button type="button" className="boton-texto" onClick={cambiar}>Cambiar</button>
      </div>
    )
  }

  // Escribe una colonia que no está en la lista
  if (modoOtra) {
    return (
      <div className="campo">
        <input
          id="localidad-otra"
          ref={otraRef}
          className="control"
          type="text"
          maxLength={120}
          value={otra}
          onChange={(e) => setOtra(e.target.value)}
          placeholder="Ej. Fraccionamiento Los Álamos"
          aria-label="Nombre de tu colonia o ejido"
          autoComplete="off"
          aria-invalid={Boolean(idError) || undefined}
          aria-describedby={`localidad-otra-ayuda${idError ? ` ${idError}` : ''}`}
        />
        <p id="localidad-otra-ayuda" className="buscador__ayuda">
          Escríbelo como lo conocen los vecinos. El Ayuntamiento podrá agregarlo a la lista.{' '}
          <button type="button" className="boton-texto boton-texto--en-linea" onClick={cambiar}>Mejor buscar en la lista</button>
        </p>
      </div>
    )
  }

  const idActivo = abierto ? `${base}-op-${activo}` : undefined

  return (
    <div className="buscador-localidad">
      <div className="tipos" role="group" aria-label="Tipo de lugar">
        {TIPOS.map(([clave, nombre]) => (
          <button
            key={clave}
            type="button"
            className="tipo"
            aria-pressed={tipo === clave}
            onClick={() => { setTipo(clave); setActivo(0); setAbierto(true); entradaRef.current?.focus() }}
          >
            {nombre}
          </button>
        ))}
      </div>

      <div className="combobox">
        <input
          id="localidad"
          ref={entradaRef}
          className="control"
          type="text"
          role="combobox"
          aria-expanded={abierto}
          aria-controls={idLista}
          aria-autocomplete="list"
          aria-activedescendant={idActivo}
          aria-invalid={Boolean(idError) || undefined}
          aria-describedby={idError}
          value={texto}
          onChange={(e) => { setTexto(e.target.value); setActivo(0); setAbierto(true) }}
          onFocus={() => setAbierto(true)}
          onBlur={() => setTimeout(() => setAbierto(false), 150)}
          onKeyDown={teclado}
          placeholder="Escribe tu colonia o ejido…"
          autoComplete="off"
        />
        {abierto && (
          <ul id={idLista} className="combobox__lista" role="listbox" aria-label="Colonias y ejidos">
            {visibles.map((l, i) => (
              <li
                key={l.id}
                id={`${base}-op-${i}`}
                role="option"
                aria-selected={i === activo}
                className="combobox__opcion"
                onMouseDown={(e) => { e.preventDefault(); elegir(l) }}
                onMouseEnter={() => setActivo(i)}
              >
                <span className="combobox__nombre">{l.nombre}</span>
                <span className="combobox__dato">{l.tipo === 'colonia' ? `Colonia${l.zona ? ` · zona ${l.zona}` : ''}` : 'Ejido o comunidad'}</span>
              </li>
            ))}
            {resultados.length > MAX_RESULTADOS && (
              <li className="combobox__mas" role="presentation">
                Hay {resultados.length - MAX_RESULTADOS} más; escribe más letras para encontrarla.
              </li>
            )}
            {visibles.length === 0 && (
              <li className="combobox__mas" role="presentation">No encontramos «{texto}» en la lista.</li>
            )}
            <li
              id={`${base}-op-${visibles.length}`}
              role="option"
              aria-selected={activo === visibles.length}
              className="combobox__opcion combobox__opcion--otra"
              onMouseDown={(e) => { e.preventDefault(); elegir({ id: OTRA }) }}
              onMouseEnter={() => setActivo(visibles.length)}
            >
              <span className="combobox__nombre">+ Mi colonia o ejido no está en la lista</span>
              <span className="combobox__dato">Escribe el nombre a mano</span>
            </li>
          </ul>
        )}
      </div>
      {localidades.length > 0 && (
        <p className="buscador__ayuda">{localidades.length} colonias, ejidos y comunidades de San Pedro. Puedes escribir sin acentos.</p>
      )}
    </div>
  )
}
