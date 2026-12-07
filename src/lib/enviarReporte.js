import { supabase } from './supabase'

const BUCKET = 'fotos-reportes'
const ESPERAS_MS = [1000, 3000, 6000] // pausas entre reintentos automáticos

/** Identificador único del envío. Si el celular reintenta con el mismo, no se duplica el reporte. */
export function nuevaClaveEnvio() {
  if (crypto.randomUUID) return crypto.randomUUID()
  // Respaldo para navegadores viejos o páginas sin https
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

/** Error que no se arregla reintentando (datos inválidos, permisos). */
class ErrorDefinitivo extends Error {}

function esDefinitivo(error) {
  if (error instanceof ErrorDefinitivo) return true
  if (error?.code === '22023' || error?.code === '42501') return true // validación o permisos en la base
  const estado = Number(error?.status ?? error?.statusCode)
  return estado >= 400 && estado < 500 && estado !== 408 && estado !== 429
}

const esperar = (ms) => new Promise((r) => setTimeout(r, ms))

async function conReintentos(tarea) {
  for (let intento = 0; ; intento++) {
    try {
      return await tarea()
    } catch (error) {
      if (esDefinitivo(error) || intento >= ESPERAS_MS.length) throw error
      await esperar(ESPERAS_MS[intento])
    }
  }
}

async function subirFoto(ruta, archivo) {
  const { error } = await supabase.storage.from(BUCKET).upload(ruta, archivo, {
    contentType: 'image/jpeg',
    upsert: false,
  })
  if (!error) return
  // Ya se había subido en un intento anterior: está bien, se sigue.
  if (error.statusCode === '409' || error.code === 'KeyAlreadyExists' || error.code === 'ResourceAlreadyExists' || /already exists/i.test(error.message)) return
  throw error
}

/**
 * Sube las fotos y crea el reporte. Regresa el folio.
 * `alAvanzar(texto)` recibe mensajes de progreso para mostrarlos en el botón.
 */
export async function enviarReporte(datos, alAvanzar = () => {}) {
  if (!supabase) throw new ErrorDefinitivo('Falta configurar la conexión con la base de datos.')

  const { claveEnvio, categoriaId, descripcion, fotos, localidadId, localidadOtra, gps, referencia, autorizaPublicar } = datos
  const rutas = fotos.map((_, i) => `${claveEnvio}/${i + 1}.jpg`)

  for (let i = 0; i < fotos.length; i++) {
    alAvanzar(`Subiendo foto ${i + 1} de ${fotos.length}…`)
    await conReintentos(() => subirFoto(rutas[i], fotos[i]))
  }

  alAvanzar('Guardando reporte…')
  return conReintentos(async () => {
    const { data, error } = await supabase.rpc('crear_reporte', {
      p_clave_envio: claveEnvio,
      p_categoria_id: Number(categoriaId),
      p_descripcion: descripcion,
      p_fotos: rutas,
      p_localidad_id: localidadId ? Number(localidadId) : null,
      p_lat: gps?.lat ?? null,
      p_lng: gps?.lng ?? null,
      p_precision_m: gps?.precision != null ? Math.round(gps.precision) : null,
      p_referencia: referencia || null,
      p_localidad_texto: localidadOtra || null,
      p_autoriza_publicar: !!autorizaPublicar,
    })
    if (error) throw error
    return data
  })
}

/** Convierte un error del envío en un mensaje para el ciudadano. */
export function mensajeDeError(error) {
  if (!navigator.onLine) return 'No hay conexión a internet. Tu reporte se enviará solo cuando regrese la señal.'
  if (error?.code === '22023' && error.message) return error.message // mensajes de validación de crear_reporte
  if (error instanceof ErrorDefinitivo) return error.message
  return 'No se pudo enviar el reporte. Revisa tu señal e inténtalo de nuevo; no se va a duplicar.'
}
