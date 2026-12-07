import { useCallback, useEffect, useMemo, useState } from 'react'
import DetalleReporte from '../components/DetalleReporte'
import FotosHuerfanas from '../components/FotosHuerfanas'
import Indicadores from '../components/Indicadores'
import MapaReportes from '../components/MapaReportes'
import { ESTADOS, formatearFecha } from '../lib/folios'
import { CLAVE_ACTIVIDAD, MAX_REPORTES, cargarFuncionario, cargarReportes, cerrarSesion, iniciarSesion, marcar, useSesion } from '../lib/panel'
import { supabase } from '../lib/supabase'

// En computadoras compartidas del Ayuntamiento la sesión se cierra sola tras 30 min sin uso.
const INACTIVIDAD_MS = 30 * 60 * 1000

function useCierrePorInactividad(activo) {
  useEffect(() => {
    if (!activo) return
    const revisar = () => {
      const ultima = Number(localStorage.getItem(CLAVE_ACTIVIDAD) ?? Date.now())
      if (Date.now() - ultima > INACTIVIDAD_MS) cerrarSesion()
    }
    revisar() // si se abrió el panel después de mucho tiempo, se cierra de una vez
    marcar()
    const eventos = ['pointerdown', 'keydown', 'scroll']
    eventos.forEach((e) => window.addEventListener(e, marcar, { passive: true }))
    const intervalo = setInterval(revisar, 60 * 1000)
    document.addEventListener('visibilitychange', revisar)
    return () => {
      eventos.forEach((e) => window.removeEventListener(e, marcar))
      clearInterval(intervalo)
      document.removeEventListener('visibilitychange', revisar)
    }
  }, [activo])
}

const FILTROS = ['todos', 'recibido', 'asignado', 'en_proceso', 'resuelto', 'rechazado']
const VISTAS = [['lista', 'Lista'], ['mapa', 'Mapa'], ['indicadores', 'Indicadores']]

export default function Panel() {
  const { cargando, sesion } = useSesion()
  const [funcionario, setFuncionario] = useState({ estado: 'inactivo' })

  useEffect(() => {
    if (!sesion) {
      setFuncionario({ estado: 'inactivo' })
      return
    }
    let activo = true
    setFuncionario({ estado: 'cargando' })
    cargarFuncionario(sesion.user.id)
      .then((datos) => activo && setFuncionario(datos ? { estado: 'listo', datos } : { estado: 'sin-permiso' }))
      .catch(() => activo && setFuncionario({ estado: 'error' }))
    return () => { activo = false }
  }, [sesion])

  useCierrePorInactividad(Boolean(sesion))

  if (!supabase) {
    return (
      <div className="pagina contenedor">
        <Cabecera />
        <p className="nota nota--modo">
          <strong>Modo sin conexión a la base de datos.</strong> El panel necesita el archivo <code>.env</code> con las
          claves de Supabase.
        </p>
      </div>
    )
  }

  if (cargando || funcionario.estado === 'cargando') {
    return (
      <div className="pagina contenedor cargando-pagina" role="status">
        <span className="girando" aria-hidden="true" /> Cargando…
      </div>
    )
  }

  if (!sesion) return <Acceso />

  if (funcionario.estado !== 'listo') {
    return (
      <div className="pagina contenedor">
        <Cabecera />
        <div className="alerta panel-aviso">
          <strong>
            {funcionario.estado === 'sin-permiso'
              ? 'Esta cuenta no tiene acceso al panel.'
              : 'No se pudieron cargar los datos de tu cuenta.'}
          </strong>
          {funcionario.estado === 'sin-permiso'
            ? 'Pide al administrador que te dé de alta como funcionario de tu dependencia.'
            : 'Revisa tu conexión e inténtalo de nuevo.'}
        </div>
        <button type="button" className="boton boton--secundario" onClick={cerrarSesion}>Cerrar sesión</button>
      </div>
    )
  }

  return <Tablero funcionario={funcionario.datos} />
}

function Cabecera() {
  return (
    <header className="pagina__cabecera">
      <h1>Panel de funcionarios</h1>
      <p>Cada dependencia ve los reportes que le corresponden y actualiza su estado.</p>
    </header>
  )
}

function Acceso() {
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  async function entrar(evento) {
    evento.preventDefault()
    if (!correo.trim() || !contrasena) {
      setError('Escribe tu correo y tu contraseña.')
      return
    }
    setEnviando(true)
    setError('')
    try {
      await iniciarSesion(correo, contrasena)
    } catch (e) {
      setError(
        e?.status === 429 || e?.code === 'over_request_rate_limit'
          ? 'Hubo demasiados intentos. Espera unos minutos y vuelve a intentarlo.'
          : e?.code === 'invalid_credentials' || e?.status === 400
            ? 'El correo o la contraseña no son correctos.'
            : 'No se pudo iniciar sesión. Revisa tu conexión.',
      )
      setEnviando(false)
    }
  }

  return (
    <div className="pagina contenedor">
      <Cabecera />
      <form className="acceso" onSubmit={entrar} noValidate>
        <div className="campo">
          <label htmlFor="correo">Correo</label>
          <input
            id="correo"
            type="email"
            className="control"
            autoComplete="username"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
          />
        </div>
        <div className="campo">
          <label htmlFor="contrasena">Contraseña</label>
          <input
            id="contrasena"
            type="password"
            className="control"
            autoComplete="current-password"
            value={contrasena}
            onChange={(e) => setContrasena(e.target.value)}
          />
        </div>
        {error && <p className="error-campo" role="alert">{error}</p>}
        <button type="submit" className="boton boton--bloque" disabled={enviando}>
          {enviando ? 'Entrando…' : 'Entrar al panel'}
        </button>
        <p className="acceso__nota">Solo para personal del Ayuntamiento. Las cuentas las da de alta el administrador.</p>
      </form>
    </div>
  )
}

function Tablero({ funcionario }) {
  const [reportes, setReportes] = useState({ estado: 'cargando', lista: [] })
  const [filtro, setFiltro] = useState('todos')
  const [busqueda, setBusqueda] = useState('')
  const [seleccionado, setSeleccionado] = useState(null)
  const [vista, setVista] = useState('lista')
  const [dependencia, setDependencia] = useState('todas')
  const esAdmin = funcionario.esAdmin

  const recargar = useCallback(async () => {
    try {
      const lista = await cargarReportes()
      setReportes({ estado: 'listo', lista })
    } catch (error) {
      console.error('Error al cargar reportes', error)
      setReportes((r) => ({ ...r, estado: 'error' }))
    }
  }, [])

  useEffect(() => { recargar() }, [recargar])

  // Dependencias que aparecen en los reportes, para el filtro del administrador
  const dependencias = useMemo(() => {
    const cuenta = new Map()
    for (const r of reportes.lista) {
      const nombre = r.dependencia ?? 'Sin asignar'
      cuenta.set(nombre, (cuenta.get(nombre) ?? 0) + 1)
    }
    return [...cuenta].sort((a, b) => a[0].localeCompare(b[0], 'es'))
  }, [reportes.lista])

  const deLaDependencia = useMemo(
    () => (dependencia === 'todas'
      ? reportes.lista
      : reportes.lista.filter((r) => (r.dependencia ?? 'Sin asignar') === dependencia)),
    [reportes.lista, dependencia],
  )

  const conteo = useMemo(() => {
    const c = { todos: deLaDependencia.length }
    for (const r of deLaDependencia) c[r.estado] = (c[r.estado] ?? 0) + 1
    return c
  }, [deLaDependencia])

  const visibles = useMemo(() => {
    const texto = busqueda.trim().toLowerCase()
    return deLaDependencia.filter(
      (r) =>
        (filtro === 'todos' || r.estado === filtro) &&
        (!texto ||
          [r.folio, r.categoria, r.localidad, r.descripcion, esAdmin ? r.dependencia : null]
            .some((v) => v?.toLowerCase().includes(texto))),
    )
  }, [deLaDependencia, filtro, busqueda, esAdmin])

  const actual = reportes.lista.find((r) => r.id === seleccionado) ?? null

  return (
    <div className="pagina contenedor contenedor--ancho">
      <header className="tablero__cabecera">
        <div>
          <h1>Reportes</h1>
          <p className="tablero__usuario">
            {esAdmin ? 'Todas las dependencias' : funcionario.dependencia}
            <span aria-hidden="true"> / </span>
            {funcionario.nombre}
          </p>
        </div>
        <div className="tablero__acciones">
          <button type="button" className="boton boton--secundario boton--chico" onClick={recargar}>Actualizar</button>
          <button type="button" className="boton-texto" onClick={cerrarSesion}>Cerrar sesión</button>
        </div>
      </header>

      {reportes.lista.length >= MAX_REPORTES && (
        <p className="nota">
          Se muestran los {MAX_REPORTES} reportes más recientes; los indicadores se calculan solo con ellos.
        </p>
      )}

      <div className="tablero__controles">
      <div className="vistas" role="group" aria-label="Vista del panel">
        {VISTAS.map(([clave, nombre]) => (
          <button
            key={clave}
            type="button"
            className="vista"
            aria-pressed={vista === clave}
            onClick={() => setVista(clave)}
          >
            {nombre}
          </button>
        ))}
      </div>

      {esAdmin && (
        <div className="tablero__dependencia">
          <label htmlFor="filtro-dependencia">Dependencia</label>
          <select
            id="filtro-dependencia"
            className="control"
            value={dependencia}
            onChange={(e) => {
              setDependencia(e.target.value)
              setSeleccionado(null)
            }}
          >
            <option value="todas">Todas ({reportes.lista.length})</option>
            {dependencias.map(([nombre, total]) => (
              <option key={nombre} value={nombre}>{nombre} ({total})</option>
            ))}
          </select>
        </div>
      )}
      </div>

      {vista === 'indicadores' ? (
        reportes.estado === 'listo'
          ? (
            <>
              <Indicadores reportes={deLaDependencia} porDependencia={esAdmin && dependencia === 'todas'} />
              {esAdmin && <FotosHuerfanas />}
            </>
          )
          : <p className="tablero__vacio" role="status">Cargando reportes…</p>
      ) : (
      <>
      <div className="filtros" role="group" aria-label="Filtrar por estado">
        {FILTROS.map((f) => (
          <button
            key={f}
            type="button"
            className="filtro"
            aria-pressed={filtro === f}
            onClick={() => setFiltro(f)}
          >
            <span className="filtro__numero">{conteo[f] ?? 0}</span>
            <span className="filtro__nombre">{f === 'todos' ? 'Todos' : ESTADOS[f].nombre}</span>
          </button>
        ))}
      </div>

      <div className={`tablero${actual ? ' tablero--con-detalle' : ''}`}>
        {vista === 'mapa' ? (
          <div className="tablero__lista">
            <MapaReportes reportes={visibles} seleccionado={seleccionado} alSeleccionar={setSeleccionado} />
          </div>
        ) : (
        <section className="tablero__lista" aria-label="Lista de reportes">
          <label htmlFor="buscar" className="solo-lectores">Buscar reportes</label>
          <input
            id="buscar"
            type="search"
            className="control"
            placeholder="Buscar por folio, colonia o texto…"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />

          {reportes.estado === 'cargando' && <p className="tablero__vacio" role="status">Cargando reportes…</p>}
          {reportes.estado === 'error' && (
            <div className="alerta">
              <strong>No se pudieron cargar los reportes.</strong> Revisa tu conexión y pulsa «Actualizar».
            </div>
          )}
          {reportes.estado === 'listo' && visibles.length === 0 && (
            <p className="tablero__vacio">
              {reportes.lista.length > 0
                ? 'Ningún reporte coincide con el filtro.'
                : esAdmin ? 'Todavía no hay reportes.' : 'Tu dependencia todavía no tiene reportes.'}
            </p>
          )}

          <ul className="reportes" role="list">
            {visibles.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  className="reporte-fila"
                  aria-current={r.id === seleccionado || undefined}
                  onClick={() => setSeleccionado(r.id)}
                >
                  <span className={`reporte-fila__estado estado-punto estado-punto--${r.estado}`}>{ESTADOS[r.estado].nombre}</span>
                  <span className="reporte-fila__folio">{r.folio}</span>
                  <span className="reporte-fila__categoria">{r.categoria}</span>
                  <span className="reporte-fila__lugar">
                    {r.localidad ?? 'Sin colonia'}
                    {esAdmin && dependencia === 'todas' && r.dependencia && (
                      <span className="reporte-fila__dependencia">{r.dependencia}</span>
                    )}
                  </span>
                  <time className="reporte-fila__fecha" dateTime={r.creado_en}>{formatearFecha(r.creado_en)}</time>
                </button>
              </li>
            ))}
          </ul>
        </section>
        )}

        {actual && (
          <DetalleReporte
            key={actual.id}
            reporte={actual}
            alCerrar={() => setSeleccionado(null)}
            alCambiar={recargar}
            mostrarDependencia={esAdmin}
            esAdmin={esAdmin}
          />
        )}
      </div>
      </>
      )}
    </div>
  )
}
