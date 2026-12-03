import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Fog,
  Group,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  RingGeometry,
  Scene,
  Sprite,
  SpriteMaterial,
  Vector3,
  WebGLRenderer,
} from 'three'

/**
 * Escena 3D de la portada: una cuadrícula de puntos que ondula como un mapa de la ciudad
 * y marcadores de reporte que laten. Se dibuja sobre la foto (fondo transparente).
 * Regresa una función para limpiar todo al salir de la página.
 */

const COLORES_MARCADOR = ['#B49CFF', '#5FD3B0', '#FFA07A', '#C9B8FF']

/** Textura redonda con brillo suave, hecha en un canvas (sin descargar imágenes). */
function texturaBrillo() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  r.addColorStop(0, 'rgba(255,255,255,1)')
  r.addColorStop(0.25, 'rgba(255,255,255,0.85)')
  r.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 64, 64)
  return new CanvasTexture(c)
}

export function iniciarEscena(contenedor, { movimiento = true } = {}) {
  const chico = window.matchMedia('(max-width: 48rem)').matches
  let renderer
  try {
    renderer = new WebGLRenderer({ alpha: true, antialias: !chico, powerPreference: 'low-power' })
  } catch {
    return () => {} // sin WebGL: se queda la foto sola
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, chico ? 1.25 : 1.75))
  renderer.setClearColor(0x000000, 0)
  renderer.domElement.setAttribute('aria-hidden', 'true')
  contenedor.appendChild(renderer.domElement)

  const escena = new Scene()
  escena.fog = new Fog(0x0f0c1d, 18, 46)
  const camara = new PerspectiveCamera(45, 1, 0.1, 80)
  camara.position.set(0, 6.5, 14)
  camara.lookAt(0, 0, 0)

  const mundo = new Group()
  escena.add(mundo)
  const brillo = texturaBrillo()

  // ---- Cuadrícula de puntos (la ciudad) ----
  const COLS = chico ? 56 : 96
  const FILAS = chico ? 40 : 60
  const ANCHO = 40
  const FONDO = 26
  const total = COLS * FILAS
  const posiciones = new Float32Array(total * 3)
  const colores = new Float32Array(total * 3)
  const lila = new Color('#B49CFF')
  const menta = new Color('#5FD3B0')
  const tmp = new Color()
  for (let i = 0; i < total; i++) {
    const x = ((i % COLS) / (COLS - 1) - 0.5) * ANCHO
    const z = (Math.floor(i / COLS) / (FILAS - 1) - 0.5) * FONDO
    posiciones[i * 3] = x
    posiciones[i * 3 + 2] = z
    tmp.copy(lila).lerp(menta, Math.min(1, Math.hypot(x, z) / 22))
    colores.set([tmp.r, tmp.g, tmp.b], i * 3)
  }
  const malla = new BufferGeometry()
  malla.setAttribute('position', new BufferAttribute(posiciones, 3))
  malla.setAttribute('color', new BufferAttribute(colores, 3))
  const puntos = new Points(
    malla,
    new PointsMaterial({
      size: chico ? 0.2 : 0.17,
      map: brillo,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  )
  mundo.add(puntos)

  // ---- Marcadores de reporte ----
  const altura = (x, z, t) => Math.sin(x * 0.32 + t) * 0.28 + Math.cos(z * 0.42 + t * 0.8) * 0.28
  const marcadores = []
  const N_MARCADORES = chico ? 9 : 16
  for (let i = 0; i < N_MARCADORES; i++) {
    const x = (chico ? (Math.random() - 0.5) * 0.7 : Math.random() * 0.45) * ANCHO
    const z = (Math.random() - 0.5) * FONDO * 0.75
    const color = new Color(COLORES_MARCADOR[i % COLORES_MARCADOR.length])
    const alto = 1.2 + Math.random() * 1.8

    const haz = new Line(
      new BufferGeometry().setFromPoints([new Vector3(0, 0, 0), new Vector3(0, alto, 0)]),
      new LineBasicMaterial({ color, transparent: true, opacity: 0.7, blending: AdditiveBlending, depthWrite: false }),
    )
    const luz = new Sprite(new SpriteMaterial({ map: brillo, color, transparent: true, blending: AdditiveBlending, depthWrite: false }))
    luz.position.y = alto
    luz.scale.setScalar(1.2)
    const anillo = new Mesh(
      new RingGeometry(0.18, 0.24, 40),
      new MeshBasicMaterial({ color, transparent: true, opacity: 0.6, blending: AdditiveBlending, depthWrite: false }),
    )
    anillo.rotation.x = -Math.PI / 2

    const g = new Group()
    g.add(haz, luz, anillo)
    g.position.set(x, 0, z)
    mundo.add(g)
    marcadores.push({ g, luz, anillo, alto, fase: Math.random() * Math.PI * 2 })
  }

  // ---- Tamaño ----
  function ajustar() {
    const { width, height } = contenedor.getBoundingClientRect()
    if (!width || !height) return
    renderer.setSize(width, height, false)
    camara.aspect = width / height
    // En pantallas angostas se aleja la cámara para que quepa la cuadrícula
    camara.position.z = width < height ? 19 : 14
    camara.updateProjectionMatrix()
  }
  const observaTamano = new ResizeObserver(ajustar)
  observaTamano.observe(contenedor)
  ajustar()

  // ---- Interacción: la escena sigue al puntero o al scroll ----
  const objetivo = { x: 0, y: 0 }
  const alMover = (e) => {
    objetivo.x = (e.clientX / window.innerWidth - 0.5) * 2
    objetivo.y = (e.clientY / window.innerHeight - 0.5) * 2
  }
  window.addEventListener('pointermove', alMover, { passive: true })

  // ---- Animación ----
  let visible = true
  let tiempo = 0
  let ultimo = performance.now()

  function cuadro(ahora = performance.now()) {
    const dt = Math.min((ahora - ultimo) / 1000, 0.05)
    ultimo = ahora
    tiempo += dt * 0.9

    const pos = malla.attributes.position.array
    for (let i = 0; i < total; i++) {
      pos[i * 3 + 1] = altura(pos[i * 3], pos[i * 3 + 2], tiempo)
    }
    malla.attributes.position.needsUpdate = true

    for (const m of marcadores) {
      const base = altura(m.g.position.x, m.g.position.z, tiempo)
      m.g.position.y = base
      const latido = (tiempo * 0.6 + m.fase) % 1
      m.anillo.scale.setScalar(1 + latido * 5)
      m.anillo.material.opacity = 0.65 * (1 - latido)
      m.luz.scale.setScalar(1.1 + Math.sin(tiempo * 2 + m.fase) * 0.2)
    }

    const scroll = Math.min(window.scrollY / 600, 1)
    mundo.rotation.y += ((objetivo.x * 0.18) - mundo.rotation.y) * 0.04
    camara.position.x += ((objetivo.x * 1.6) - camara.position.x) * 0.04
    camara.position.y += ((6.5 - objetivo.y * 1.2 + scroll * 3) - camara.position.y) * 0.04
    camara.lookAt(0, scroll * -1.5, 0)

    renderer.render(escena, camara)
  }

  if (movimiento) {
    // Solo se anima cuando la portada está en pantalla y la pestaña está activa
    const observaVista = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      actualizarBucle()
    })
    observaVista.observe(contenedor)
    const alCambiarPestana = () => actualizarBucle()
    document.addEventListener('visibilitychange', alCambiarPestana)

    function actualizarBucle() {
      const activo = visible && !document.hidden
      if (activo) ultimo = performance.now()
      renderer.setAnimationLoop(activo ? cuadro : null)
    }
    actualizarBucle()

    return () => {
      observaVista.disconnect()
      document.removeEventListener('visibilitychange', alCambiarPestana)
      limpiar()
    }
  }

  // Movimiento reducido: un solo cuadro fijo
  cuadro()
  return limpiar

  function limpiar() {
    renderer.setAnimationLoop(null)
    observaTamano.disconnect()
    window.removeEventListener('pointermove', alMover)
    escena.traverse((o) => {
      o.geometry?.dispose()
      o.material?.dispose()
    })
    brillo.dispose()
    renderer.dispose()
    renderer.domElement.remove()
  }
}
