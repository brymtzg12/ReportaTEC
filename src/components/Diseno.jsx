import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { IconoMarca } from './Iconos'

/**
 * Inclinación 3D de tarjetas al pasar el mouse. Cualquier elemento con `data-inclinable`
 * se inclina hacia el puntero. Solo con mouse y si la persona no pidió reducir el movimiento.
 */
function useInclinacion() {
  useEffect(() => {
    const permitido = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)')
    if (!permitido.matches) return
    let actual = null
    const mover = (e) => {
      const el = e.target.closest?.('[data-inclinable]')
      if (actual && actual !== el) {
        actual.style.removeProperty('--rx')
        actual.style.removeProperty('--ry')
        actual.style.removeProperty('--mx')
        actual.style.removeProperty('--my')
      }
      actual = el
      if (!el) return
      const r = el.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width
      const y = (e.clientY - r.top) / r.height
      el.style.setProperty('--ry', `${(x - 0.5) * 8}deg`)
      el.style.setProperty('--rx', `${(0.5 - y) * 8}deg`)
      el.style.setProperty('--mx', `${x * 100}%`)
      el.style.setProperty('--my', `${y * 100}%`)
    }
    document.addEventListener('pointermove', mover, { passive: true })
    return () => document.removeEventListener('pointermove', mover)
  }, [])
}

/** Estructura común de todas las páginas: encabezado, contenido y pie. */
export default function Diseno() {
  const { pathname } = useLocation()
  const enPortada = pathname === '/'
  const [arriba, setArriba] = useState(true)
  useInclinacion()

  useEffect(() => {
    const revisar = () => setArriba(window.scrollY < 24)
    revisar()
    window.addEventListener('scroll', revisar, { passive: true })
    return () => window.removeEventListener('scroll', revisar)
  }, [])

  // Cada página nueva empieza desde arriba
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])

  const clases = ['encabezado']
  if (enPortada && arriba) clases.push('encabezado--sobre-foto')
  if (!arriba) clases.push('encabezado--flotando')

  return (
    <div className={`app${enPortada ? ' app--portada' : ''}`}>
      <a className="saltar" href="#contenido">Saltar al contenido</a>
      <header className={clases.join(' ')}>
        <div className="contenedor encabezado__fila">
          <Link to="/" className="marca" aria-label="ReportaTEC, inicio">
            <span className="marca__icono"><IconoMarca /></span>
            <span>Reporta<span className="marca__tec">TEC</span></span>
          </Link>
          <nav className="nav" aria-label="Principal">
            <NavLink to="/reportar">Reportar</NavLink>
            <NavLink to="/folio">Mi folio</NavLink>
            <NavLink to="/panel" className="nav__opcional">Funcionarios</NavLink>
          </nav>
        </div>
      </header>

      <main id="contenido" key={pathname} className="transicion">
        <Outlet />
      </main>

      <footer className="pie">
        <div className="contenedor pie__fila">
          <div>
            <span className="pie__marca">Reporta<span className="marca__tec">TEC</span></span>
            <span>Reportes ciudadanos de San Pedro de las Colonias, Coahuila</span>
          </div>
          <span className="pie__emergencia">Emergencias: llama al <strong>911</strong></span>
        </div>
        <div className="contenedor pie__legal">
          <nav aria-label="Información">
            <Link to="/como-funciona">Cómo funciona</Link>
            <Link to="/privacidad">Aviso de privacidad</Link>
            <Link to="/terminos">Términos de uso</Link>
          </nav>
          <span>© {new Date().getFullYear()} ReportaTEC</span>
        </div>
      </footer>
    </div>
  )
}
