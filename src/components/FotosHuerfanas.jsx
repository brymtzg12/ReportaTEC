import { useEffect, useState } from 'react'
import { formatearPeso } from '../lib/comprimirImagen'
import { borrarFotos, cargarFotosHuerfanas } from '../lib/panel'

/**
 * Herramienta del administrador: fotos que se subieron pero no quedaron en ningún reporte
 * (envíos que no se terminaron o subidas de alguien que abusa). Ocupan espacio y se pueden borrar.
 */
export default function FotosHuerfanas() {
  const [estado, setEstado] = useState({ fase: 'cargando', fotos: [], mensaje: '' })

  async function cargar() {
    try {
      const fotos = await cargarFotosHuerfanas()
      setEstado({ fase: 'listo', fotos, mensaje: '' })
    } catch (error) {
      console.error('Error al buscar fotos huérfanas', error)
      setEstado({ fase: 'error', fotos: [], mensaje: 'No se pudo revisar el almacenamiento. ¿Ya se corrió la migración 0008?' })
    }
  }

  useEffect(() => { cargar() }, [])

  async function borrar() {
    const total = estado.fotos.length
    if (!window.confirm(`Se borrarán ${total} ${total === 1 ? 'foto' : 'fotos'} sin reporte. No se puede deshacer.`)) return
    setEstado((e) => ({ ...e, fase: 'borrando' }))
    try {
      await borrarFotos(estado.fotos.map((f) => f.ruta))
      const fotos = await cargarFotosHuerfanas()
      setEstado({ fase: 'listo', fotos, mensaje: `Se borraron ${total - fotos.length} fotos.` })
    } catch (error) {
      console.error('Error al borrar fotos huérfanas', error)
      setEstado((e) => ({ ...e, fase: 'listo', mensaje: 'No se pudieron borrar. Inténtalo de nuevo.' }))
    }
  }

  const peso = estado.fotos.reduce((suma, f) => suma + Number(f.peso ?? 0), 0)

  return (
    <section className="mantenimiento" aria-labelledby="titulo-mantenimiento">
      <h2 id="titulo-mantenimiento" className="mantenimiento__titulo">Fotos sin reporte</h2>
      {estado.fase === 'cargando' && <p className="tablero__vacio" role="status">Revisando el almacenamiento…</p>}
      {estado.fase === 'error' && <p className="tablero__vacio">{estado.mensaje}</p>}
      {(estado.fase === 'listo' || estado.fase === 'borrando') && (
        <>
          <p className="mantenimiento__texto">
            {estado.fotos.length === 0
              ? 'No hay fotos sueltas. Todas las fotos guardadas pertenecen a un reporte.'
              : `${estado.fotos.length} ${estado.fotos.length === 1 ? 'foto' : 'fotos'} (${formatearPeso(peso)}) se subieron hace más de una hora y no quedaron en ningún reporte.`}
          </p>
          {estado.fotos.length > 0 && (
            <button type="button" className="boton boton--secundario boton--chico" onClick={borrar} disabled={estado.fase === 'borrando'}>
              {estado.fase === 'borrando' ? 'Borrando…' : 'Borrar fotos sin reporte'}
            </button>
          )}
          {estado.mensaje && <p className="mantenimiento__texto" role="status">{estado.mensaje}</p>}
        </>
      )}
    </section>
  )
}
