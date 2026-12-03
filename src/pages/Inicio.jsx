import { Link } from 'react-router-dom'
import Escena3D from '../components/Escena3D'
import {
  IconoAgua, IconoBasura, IconoCamara, IconoFlecha, IconoFoco, IconoOtro, IconoPalomita, IconoQuema, IconoUbicacion,
} from '../components/Iconos'

const PASOS = [
  { Icono: IconoCamara, titulo: 'Toma una foto', texto: 'Hasta tres fotos. La app las hace más ligeras para que se envíen aunque tengas poca señal.' },
  { Icono: IconoUbicacion, titulo: 'Marca dónde está', texto: 'Usa la ubicación de tu celular o busca tu colonia o ejido en la lista.' },
  { Icono: IconoPalomita, titulo: 'Guarda tu folio', texto: 'Con el folio ves si tu reporte ya se asignó, si está en proceso o si ya se resolvió.' },
]

const TEMAS = [
  { Icono: IconoBasura, nombre: 'Basura tirada' },
  { Icono: IconoQuema, nombre: 'Quema de basura' },
  { Icono: IconoAgua, nombre: 'Aguas negras' },
  { Icono: IconoFoco, nombre: 'Alumbrado' },
  { Icono: IconoOtro, nombre: 'Otros servicios' },
]

/** Tarjeta flotante que muestra cómo se ve el seguimiento de un reporte. */
function TarjetaMuestra() {
  return (
    <div className="muestra" role="img" aria-label="Ejemplo de seguimiento de un reporte: en proceso, atendido por Servicios Públicos">
      <div className="muestra__tarjeta" data-inclinable>
        <div className="muestra__fila">
          <span className="muestra__etiqueta">Folio</span>
          <span className="muestra__estado">En proceso</span>
        </div>
        <p className="muestra__folio">RT-2612-K7Q3M</p>
        <p className="muestra__dato">Basura tirada · Barrio Nuevo</p>
        <ol className="muestra__ruta">
          <li className="hecho">Recibido</li>
          <li className="hecho">Asignado</li>
          <li className="actual">En proceso</li>
          <li>Resuelto</li>
        </ol>
        <p className="muestra__pie">Servicios Públicos Municipales</p>
      </div>
      <div className="muestra__chip muestra__chip--a">Llegó a la dependencia</div>
      <div className="muestra__chip muestra__chip--b">Sin crear cuenta</div>
    </div>
  )
}

export default function Inicio() {
  return (
    <>
      <section className="portada" aria-labelledby="titulo-portada">
        <div className="portada__fondo" aria-hidden="true">
          <picture>
            <source media="(max-width: 48rem)" srcSet="/fondos/inicio-movil.webp" />
            <img src="/fondos/inicio.webp" alt="" fetchPriority="high" decoding="async" />
          </picture>
          <div className="portada__tinte" />
          <Escena3D className="portada__escena" />
          <div className="portada__desvanecido" />
        </div>

        <div className="contenedor portada__rejilla">
          <div className="portada__texto entrada">
            <p className="portada__insignia"><span aria-hidden="true" />San Pedro de las Colonias y sus ejidos</p>
            <h1 id="titulo-portada">
              ¿Viste un problema en tu calle? <em>Repórtalo</em> en dos minutos.
            </h1>
            <p className="portada__bajada">
              Basura, quemas, aguas negras o una lámpara fundida. Toma una foto, marca dónde está
              y tu reporte llega a la dependencia que lo atiende.
            </p>
            <div className="portada__acciones">
              <Link to="/reportar" className="boton boton--grande">
                Hacer un reporte <IconoFlecha />
              </Link>
              <Link to="/folio" className="boton boton--vidrio boton--grande">
                Consultar mi folio
              </Link>
            </div>
          </div>
          <TarjetaMuestra />
        </div>

        <p className="portada__credito">
          Foto: Catedral de San Pedro, Emmanuel Hernández López,{' '}
          <a href="https://commons.wikimedia.org/wiki/File:Catedral_Patronal_de_San_Pedro_de_las_Colonias.jpg" target="_blank" rel="noreferrer">
            CC BY-SA 4.0
          </a>{' '}
          (recortada y con tinte)
        </p>
      </section>

      <section className="seccion contenedor" aria-labelledby="como-funciona">
        <p className="etiqueta">Cómo funciona</p>
        <h2 id="como-funciona" className="seccion__titulo">Tres pasos y listo</h2>
        <ol className="pasos" role="list">
          {PASOS.map(({ Icono, titulo, texto }, i) => (
            <li key={titulo} className="paso" data-inclinable>
              <span className="paso__icono" aria-hidden="true"><Icono /></span>
              <span className="paso__numero" aria-hidden="true">0{i + 1}</span>
              <h3>{titulo}</h3>
              <p>{texto}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="seccion contenedor" aria-labelledby="que-reportar">
        <p className="etiqueta">Qué puedes reportar</p>
        <h2 id="que-reportar" className="seccion__titulo">Servicios públicos de tu colonia o ejido</h2>
        <ul className="temas" role="list">
          {TEMAS.map(({ Icono, nombre }) => (
            <li key={nombre} className="tema">
              <Icono aria-hidden="true" />
              {nombre}
            </li>
          ))}
        </ul>
        <div className="llamado" data-inclinable>
          <div>
            <h2 className="llamado__titulo">Tu reporte llega a quien lo atiende</h2>
            <p>Se canaliza solo a la dependencia correcta según el problema y la zona.</p>
          </div>
          <Link to="/reportar" className="boton boton--grande">Empezar reporte <IconoFlecha /></Link>
        </div>
        <p className="nota nota--espacio">
          ReportaTEC no atiende emergencias. Si hay peligro para alguna persona, llama al <strong>911</strong>.
        </p>
      </section>
    </>
  )
}
