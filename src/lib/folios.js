import { supabase } from './supabase'

const CLAVE_LOCAL = 'reportatec:folios'
const MAX_GUARDADOS = 10

/**
 * Folio con el formato RT-AAMM-XXXXXXX (sin 0, 1, I ni O en la parte final).
 * Los folios de antes de la migración 0008 tienen 5 caracteres al final y siguen siendo válidos.
 */
export const FORMATO_FOLIO = /^RT-\d{4}-(?:[2-9A-HJ-NP-Z]{7}|[2-9A-HJ-NP-Z]{5})$/

/** Limpia lo que escribe el ciudadano: mayúsculas, sin espacios y con guiones. */
export function normalizarFolio(texto) {
  const limpio = texto.toUpperCase().replace(/[^A-Z0-9]/g, '')
  const m = limpio.match(/^(?:RT)?(\d{4})([A-Z0-9]{7}|[A-Z0-9]{5})$/)
  return m ? `RT-${m[1]}-${m[2]}` : texto.trim().toUpperCase()
}

export const ESTADOS = {
  recibido: { nombre: 'Recibido', detalle: 'Tu reporte llegó y se turnó a la dependencia.' },
  asignado: { nombre: 'Asignado', detalle: 'Ya hay personal a cargo de atenderlo.' },
  en_proceso: { nombre: 'En proceso', detalle: 'Están trabajando en el problema.' },
  resuelto: { nombre: 'Resuelto', detalle: 'La dependencia marcó el problema como atendido.' },
  rechazado: { nombre: 'No procede', detalle: 'La dependencia no pudo atenderlo; revisa la nota.' },
}

/** Consulta el estado y el historial de un folio. Regresa null si no existe. */
export async function consultarFolio(folio) {
  if (!supabase) throw new Error('sin-conexion')
  const { data, error } = await supabase.rpc('consultar_folio', { p_folio: folio })
  if (error) throw error
  return data
}

/** Folios que se enviaron desde este celular, del más reciente al más viejo. */
export function foliosGuardados() {
  try {
    const lista = JSON.parse(localStorage.getItem(CLAVE_LOCAL) ?? '[]')
    return Array.isArray(lista) ? lista : []
  } catch {
    return []
  }
}

export function guardarFolio(folio, categoria) {
  try {
    const lista = foliosGuardados().filter((f) => f.folio !== folio)
    lista.unshift({ folio, categoria, fecha: new Date().toISOString() })
    localStorage.setItem(CLAVE_LOCAL, JSON.stringify(lista.slice(0, MAX_GUARDADOS)))
  } catch {
    // Sin espacio o en modo privado: no pasa nada, el folio se muestra en pantalla.
  }
}

const formatoFecha = new Intl.DateTimeFormat('es-MX', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'America/Monterrey',
})
export const formatearFecha = (iso) => formatoFecha.format(new Date(iso))
