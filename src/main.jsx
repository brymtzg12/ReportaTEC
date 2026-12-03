import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
// Fuentes servidas desde el propio sitio (sin pedirlas a Google: más rápido y sin compartir la IP del visitante)
import '@fontsource-variable/bricolage-grotesque/opsz.css'
import '@fontsource-variable/onest/wght.css'
import '@fontsource/ibm-plex-mono/500.css'
import Diseno from './components/Diseno'
import Inicio from './pages/Inicio'
import './styles/tokens.css'
import './styles/app.css'

// Cada página se descarga hasta que se visita: quien solo reporta no baja el código del panel.
const Reportar = lazy(() => import('./pages/Reportar'))
const Folio = lazy(() => import('./pages/Folio'))
const Panel = lazy(() => import('./pages/Panel'))
const Privacidad = lazy(() => import('./pages/Privacidad'))
const Terminos = lazy(() => import('./pages/Terminos'))
const ComoFunciona = lazy(() => import('./pages/ComoFunciona'))
const NoEncontrado = lazy(() => import('./pages/NoEncontrado'))

const cargando = (
  <div className="pagina contenedor cargando-pagina" role="status">
    <span className="girando" aria-hidden="true" /> Cargando…
  </div>
)

const conCarga = (elemento) => <Suspense fallback={cargando}>{elemento}</Suspense>

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<Diseno />}>
          <Route index element={<Inicio />} />
          <Route path="reportar" element={conCarga(<Reportar />)} />
          <Route path="folio" element={conCarga(<Folio />)} />
          <Route path="panel" element={conCarga(<Panel />)} />
          <Route path="privacidad" element={conCarga(<Privacidad />)} />
          <Route path="terminos" element={conCarga(<Terminos />)} />
          <Route path="como-funciona" element={conCarga(<ComoFunciona />)} />
          <Route path="*" element={conCarga(<NoEncontrado />)} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
