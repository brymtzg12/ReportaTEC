import { useEffect, useRef } from 'react'

/** ¿Vale la pena la escena 3D en este dispositivo? En equipos muy limitados se queda la foto sola. */
function equipoSuficiente() {
  const memoria = navigator.deviceMemory ?? 4
  const nucleos = navigator.hardwareConcurrency ?? 4
  const ahorro = navigator.connection?.saveData === true
  return !ahorro && memoria >= 2 && nucleos >= 4
}

/**
 * Lienzo 3D de la portada. Three.js se descarga aparte, después de mostrar la página,
 * para que el formulario y lo demás no esperen por él.
 */
export default function Escena3D({ className }) {
  const ref = useRef(null)

  useEffect(() => {
    const contenedor = ref.current
    if (!contenedor || !equipoSuficiente()) return
    const movimiento = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let limpiar = () => {}
    let cancelado = false

    const empezar = () =>
      import('../lib/escena3d.js').then(({ iniciarEscena }) => {
        if (cancelado) return
        limpiar = iniciarEscena(contenedor, { movimiento })
        contenedor.classList.add('escena--lista')
      })

    // Espera a que el navegador esté libre para no competir con la carga de la página
    const id = 'requestIdleCallback' in window ? requestIdleCallback(empezar, { timeout: 1200 }) : setTimeout(empezar, 300)

    return () => {
      cancelado = true
      if ('cancelIdleCallback' in window) cancelIdleCallback(id)
      else clearTimeout(id)
      limpiar()
    }
  }, [])

  return <div ref={ref} className={`escena ${className ?? ''}`} aria-hidden="true" />
}
