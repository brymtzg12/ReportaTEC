
import { createClient } from 'npm:@supabase/supabase-js@2'

const VERSION_GRAPH = 'v27.0'
const SITIO = 'https://reportatec.pages.dev'
const ORIGENES = new Set([SITIO, 'http://localhost:5173', 'http://localhost:4173'])

const ESTADOS: Record<string, string> = {
  recibido: 'Recibido',
  asignado: 'Asignado',
  en_proceso: 'En proceso',
  resuelto: 'Resuelto',
  rechazado: 'No procede',
}

function cabeceras(req: Request) {
  const origen = req.headers.get('Origin') ?? ''
  return {
    'Access-Control-Allow-Origin': ORIGENES.has(origen) ? origen : SITIO,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  }
}

function responder(req: Request, cuerpo: unknown, estado = 200) {
  return Response.json(cuerpo, { status: estado, headers: cabeceras(req) })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cabeceras(req) })
  if (req.method !== 'POST') return responder(req, { error: 'Método no permitido.' }, 405)

  const autorizacion = req.headers.get('Authorization')
  if (!autorizacion) return responder(req, { error: 'Inicia sesión en el panel.' }, 401)

  const paginaId = Deno.env.get('FB_PAGE_ID')
  const paginaToken = Deno.env.get('FB_PAGE_TOKEN')
  if (!paginaId || !paginaToken) {
    return responder(req, { error: 'Falta configurar la página de Facebook en Supabase (FB_PAGE_ID y FB_PAGE_TOKEN).' }, 500)
  }

  let reporteId = ''
  try {
    reporteId = String((await req.json())?.reporte_id ?? '')
  } catch {
    // cuerpo inválido: se rechaza abajo
  }
  if (!/^[0-9a-f-]{36}$/i.test(reporteId)) return responder(req, { error: 'Reporte inválido.' }, 400)

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY') ?? '',
    { global: { headers: { Authorization: autorizacion } } },
  )

  // La base valida administrador, autorización del ciudadano, que no esté publicado ni rechazado.
  const { data: datos, error: errorDatos } = await supabase.rpc('preparar_publicacion', { p_reporte: reporteId })
  if (errorDatos) {
    const estado = errorDatos.code === '42501' ? 403 : 409
    return responder(req, { error: errorDatos.message }, estado)
  }
  if (!datos?.foto) return responder(req, { error: 'El reporte no tiene fotos.' }, 409)

  const { data: enlace, error: errorEnlace } = await supabase.storage
    .from('fotos-reportes')
    .createSignedUrl(datos.foto, 600)
  if (errorEnlace || !enlace?.signedUrl) {
    return responder(req, { error: 'No se pudo preparar la foto.' }, 500)
  }

  const lugar = datos.localidad ? ` en ${datos.localidad}` : ''
  const pie = [
    `Reporte ${datos.folio}`,
    `${datos.categoria}${lugar}`,
    `Estado: ${ESTADOS[datos.estado] ?? datos.estado}`,
    '',
    `Sigue su avance con el folio en ${SITIO}/folio`,
  ].join('\n')

  const formulario = new URLSearchParams({
    url: enlace.signedUrl,
    caption: pie,
    alt_text_custom: `Foto del reporte ${datos.folio}: ${datos.categoria}${lugar}`,
    access_token: paginaToken,
  })

  const respuesta = await fetch(`https://graph.facebook.com/${VERSION_GRAPH}/${paginaId}/photos`, {
    method: 'POST',
    body: formulario,
  })
  const resultado = await respuesta.json().catch(() => ({}))

  if (!respuesta.ok || resultado?.error) {
    const codigo = resultado?.error?.code
    const mensaje =
      codigo === 190 ? 'El token de la página de Facebook venció o no es válido. Hay que generar uno nuevo.'
      : codigo === 200 || codigo === 10 ? 'La app de Facebook no tiene permiso para publicar en la página.'
      : codigo === 324 ? 'Facebook no pudo leer la foto.'
      : 'Facebook rechazó la publicación. Inténtalo más tarde.'
    console.error('Error de Facebook', JSON.stringify(resultado?.error ?? resultado))
    return responder(req, { error: mensaje }, 502)
  }

  const postId = String(resultado.post_id ?? resultado.id ?? '')
  const { error: errorRegistro } = await supabase.rpc('registrar_publicacion', {
    p_reporte: reporteId,
    p_post_id: postId,
  })
  if (errorRegistro) {
    // Ya está en Facebook aunque no se haya guardado: se avisa para no publicarlo otra vez.
    return responder(req, { post_id: postId, aviso: 'Se publicó, pero no se pudo guardar en el sistema.' }, 200)
  }

  return responder(req, { post_id: postId })
})
