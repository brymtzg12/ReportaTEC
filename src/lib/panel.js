import { useEffect, useState } from 'react'
import { supabase } from './supabase'

/** Sesión de Supabase Auth. `cargando` es true mientras se revisa si ya había una sesión abierta. */
export function useSesion() {
  const [estado, setEstado] = useState({ cargando: Boolean(supabase), sesion: null })

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setEstado({ cargando: false, sesion: data.session }))
    const { data } = supabase.auth.onAuthStateChange((_evento, sesion) => setEstado({ cargando: false, sesion }))
    return () => data.subscription.unsubscribe()
  }, [])

  return estado
}

export async function iniciarSesion(correo, contrasena) {
  const { error } = await supabase.auth.signInWithPassword({ email: correo.trim(), password: contrasena })
  if (error) throw error
}

export const cerrarSesion = () => supabase.auth.signOut()

/** Datos del funcionario con sesión abierta, o null si la cuenta no está dada de alta como funcionario. */
export async function cargarFuncionario(id) {
  const { data, error } = await supabase
    .from('funcionarios')
    // '*' en vez de nombrar es_admin: así el panel sigue funcionando si aún no se corre la migración 0007
    .select('*, dependencias(nombre)')
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  if (!data || !data.activo) return null
  return {
    id: data.id,
    nombre: data.nombre,
    dependencia: data.dependencias?.nombre ?? '',
    esAdmin: data.es_admin === true,
  }
}

/** Reportes de la dependencia del funcionario (las reglas RLS filtran el resto). */
export async function cargarReportes() {
  const { data, error } = await supabase
    .from('reportes_panel')
    .select('*')
    .order('creado_en', { ascending: false })
    .limit(500)
  if (error) throw error
  // Si el ciudadano escribió una colonia que no está en el catálogo, se muestra marcada.
  return data.map((r) => ({
    ...r,
    localidad: r.localidad ?? (r.localidad_texto ? `${r.localidad_texto} (no está en el catálogo)` : null),
  }))
}

export async function cargarHistorial(reporteId) {
  const { data, error } = await supabase
    .from('historial_estados')
    .select('id, estado_anterior, estado_nuevo, nota, creado_en')
    .eq('reporte_id', reporteId)
    .order('creado_en', { ascending: false })
  if (error) throw error
  return data
}

/** Fecha en que se resolvió cada reporte de la dependencia: { reporteId: fecha ISO }. */
export async function cargarResoluciones() {
  const { data, error } = await supabase
    .from('historial_estados')
    .select('reporte_id, creado_en')
    .eq('estado_nuevo', 'resuelto')
    .order('creado_en')
  if (error) throw error
  // Si un reporte se reabrió y se volvió a resolver, cuenta la última vez.
  return Object.fromEntries(data.map((h) => [h.reporte_id, h.creado_en]))
}

/** Enlaces temporales (1 hora) para ver las fotos del bucket privado. */
export async function enlacesFotos(rutas) {
  if (!rutas?.length) return []
  const { data, error } = await supabase.storage.from('fotos-reportes').createSignedUrls(rutas, 3600)
  if (error) throw error
  return data.map((f) => f.signedUrl).filter(Boolean)
}

export async function cambiarEstado(reporteId, estado, nota) {
  const { error } = await supabase.rpc('cambiar_estado', {
    p_reporte_id: reporteId,
    p_estado: estado,
    p_nota: nota?.trim() || null,
  })
  if (error) throw error
}

/** Mismas reglas que transicion_valida() en la base de datos. */
export const SIGUIENTES = {
  recibido: ['asignado', 'en_proceso', 'rechazado'],
  asignado: ['en_proceso', 'rechazado'],
  en_proceso: ['resuelto', 'rechazado'],
  resuelto: ['en_proceso'],
  rechazado: [],
}

/** Texto del botón para pasar a cada estado. */
export function accionPara(de, a) {
  if (a === 'asignado') return 'Asignar a personal'
  if (a === 'en_proceso') return de === 'resuelto' ? 'Reabrir' : 'Iniciar atención'
  if (a === 'resuelto') return 'Marcar como resuelto'
  return 'No procede'
}
