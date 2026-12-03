import { useEffect, useMemo, useRef, useState } from 'react'
import { ESTADOS } from '../lib/folios'

// Centro de San Pedro de las Colonias, Coahuila
const CENTRO = [-102.9827, 25.7592]
// Mapas gratuitos de OpenFreeMap (OpenStreetMap), sin cuenta ni clave
const ESTILO_CLARO = 'https://tiles.openfreemap.org/styles/positron'
const ESTILO_OSCURO = 'https://tiles.openfreemap.org/styles/dark'

// En el mapa los estados se agrupan en 3 colores: con más de 3, los puntos dejan de distinguirse
// (sobre todo para personas con daltonismo). Colores validados para fondo claro y oscuro.
export const GRUPOS_MAPA = [
  { clave: 'sin-atender', nombre: 'Sin atender', estados: ['recibido'] },
  { clave: 'en-atencion', nombre: 'En atención', estados: ['asignado', 'en_proceso'] },
  { clave: 'cerrado', nombre: 'Cerrado', estados: ['resuelto', 'rechazado'] },
]
const COLORES = {
  claro: { 'sin-atender': '#f47230', 'en-atencion': '#257de0', cerrado: '#00b894' },
  oscuro: { 'sin-atender': '#e76624', 'en-atencion': '#338ced', cerrado: '#00a888' },
}

function coloresMapa(oscuro) {
  const css = getComputedStyle(document.documentElement)
  return {
    ...COLORES[oscuro ? 'oscuro' : 'claro'],
    borde: css.getPropertyValue('--color-superficie').trim(),
    seleccion: css.getPropertyValue('--color-texto').trim(),
  }
}

function aGeoJSON(reportes) {
  return {
    type: 'FeatureCollection',
    features: reportes
      .filter((r) => r.lat != null && r.lng != null)
      .map((r) => ({
        type: 'Feature',
        properties: { id: r.id, folio: r.folio, estado: r.estado },
        geometry: { type: 'Point', coordinates: [r.lng, r.lat] },
      })),
  }
}

/** Mapa con los reportes que llegaron con GPS. Al tocar un punto se abre su detalle. */
export default function MapaReportes({ reportes, seleccionado, alSeleccionar }) {
  const contenedorRef = useRef(null)
  const mapaRef = useRef(null)
  const alSeleccionarRef = useRef(alSeleccionar)
  alSeleccionarRef.current = alSeleccionar
  const [estado, setEstado] = useState('cargando')

  const datos = useMemo(() => aGeoJSON(reportes), [reportes])
  const conGps = datos.features.length

  // Crea el mapa una sola vez. MapLibre se carga hasta que se abre esta pestaña.
  useEffect(() => {
    let cancelado = false
    let mapa

    Promise.all([
      import('maplibre-gl'),
      import('maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'),
      import('maplibre-gl/dist/maplibre-gl.css'),
    ])
      .then(([maplibregl, { default: urlTrabajador }]) => {
        if (cancelado) return
        // Vite empaqueta aparte el "worker" que dibuja el mapa; hay que decirle a MapLibre dónde quedó.
        maplibregl.setWorkerUrl(urlTrabajador)
        const oscuro = window.matchMedia('(prefers-color-scheme: dark)').matches
        mapa = new maplibregl.Map({
          container: contenedorRef.current,
          style: oscuro ? ESTILO_OSCURO : ESTILO_CLARO,
          center: CENTRO,
          zoom: 12.5,
          attributionControl: { compact: true },
        })
        mapa.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')
        mapaRef.current = mapa

        mapa.on('load', () => {
          const c = coloresMapa(oscuro)
          mapa.addSource('reportes', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
          mapa.addLayer({
            id: 'reportes-puntos',
            type: 'circle',
            source: 'reportes',
            paint: {
              'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 5, 16, 11],
              'circle-color': ['match', ['get', 'estado'],
                'recibido', c['sin-atender'],
                ['asignado', 'en_proceso'], c['en-atencion'],
                c.cerrado],
              'circle-stroke-color': c.borde,
              'circle-stroke-width': 2,
            },
          })
          mapa.addLayer({
            id: 'reportes-seleccionado',
            type: 'circle',
            source: 'reportes',
            filter: ['==', ['get', 'id'], ''],
            paint: {
              'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 10, 16, 17],
              'circle-color': 'transparent',
              'circle-stroke-color': c.seleccion,
              'circle-stroke-width': 3,
            },
          })
          mapa.on('click', 'reportes-puntos', (e) => alSeleccionarRef.current(e.features[0].properties.id))
          // Al pasar el mouse sobre un punto se muestra su folio y estado
          const globo = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 12, className: 'mapa__globo' })
          mapa.on('mouseenter', 'reportes-puntos', (e) => {
            mapa.getCanvas().style.cursor = 'pointer'
            const { folio, estado: e2 } = e.features[0].properties
            globo.setLngLat(e.features[0].geometry.coordinates).setText(`${folio} · ${ESTADOS[e2]?.nombre ?? e2}`).addTo(mapa)
          })
          mapa.on('mouseleave', 'reportes-puntos', () => {
            mapa.getCanvas().style.cursor = ''
            globo.remove()
          })
          setEstado('listo')
        })
        mapa.on('error', (e) => console.warn('Mapa:', e?.error?.message ?? e))
      })
      .catch((error) => {
        console.error('No se pudo cargar el mapa', error)
        if (!cancelado) setEstado('error')
      })

    return () => {
      cancelado = true
      mapa?.remove()
      mapaRef.current = null
    }
  }, [])

  // Actualiza los puntos cuando cambian los reportes y encuadra el mapa la primera vez.
  const encuadrado = useRef(false)
  useEffect(() => {
    const mapa = mapaRef.current
    if (estado !== 'listo' || !mapa) return
    mapa.getSource('reportes')?.setData(datos)
    if (!encuadrado.current && datos.features.length > 0) {
      encuadrado.current = true
      const lngs = datos.features.map((f) => f.geometry.coordinates[0])
      const lats = datos.features.map((f) => f.geometry.coordinates[1])
      mapa.fitBounds(
        [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]],
        { padding: 60, maxZoom: 15, duration: 0 },
      )
    }
  }, [estado, datos])

  useEffect(() => {
    const mapa = mapaRef.current
    if (estado !== 'listo' || !mapa) return
    mapa.setFilter('reportes-seleccionado', ['==', ['get', 'id'], seleccionado ?? ''])
  }, [estado, seleccionado])

  return (
    <section className="mapa" aria-label="Mapa de reportes">
      <div className="mapa__lienzo" ref={contenedorRef} role="region" aria-label="Mapa interactivo">
        {estado === 'cargando' && <p className="mapa__aviso" role="status">Cargando mapa…</p>}
        {estado === 'error' && <p className="mapa__aviso">No se pudo cargar el mapa. Revisa tu conexión.</p>}
      </div>
      <div className="mapa__pie">
        <ul className="leyenda" role="list" aria-label="Colores del mapa">
          {GRUPOS_MAPA.map((g) => (
            <li key={g.clave} className="leyenda__item" title={g.estados.map((e) => ESTADOS[e].nombre).join(', ')}>
              <span className={`leyenda__punto leyenda__punto--${g.clave}`} aria-hidden="true" />
              {g.nombre}
            </li>
          ))}
        </ul>
        <p className="mapa__cuenta">
          {conGps} de {reportes.length} {reportes.length === 1 ? 'reporte tiene' : 'reportes tienen'} GPS.
          {conGps < reportes.length && ' Los que se ubicaron solo por colonia no aparecen en el mapa.'}
        </p>
      </div>
    </section>
  )
}
