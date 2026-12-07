import { Link } from 'react-router-dom'

const PREGUNTAS = [
  ['¿Necesito crear una cuenta?', 'No. Solo llenas el reporte y recibes un folio. No pedimos tu nombre, teléfono ni correo.'],
  ['¿Quién recibe mi reporte?', 'La dependencia del municipio que atiende ese tipo de problema en tu zona. Por ejemplo, la basura va a Servicios Públicos y las quemas a Ecología.'],
  ['¿Cuánto tardan en atenderlo?', 'Depende del problema y de la dependencia. Con tu folio ves cuándo lo reciben, cuándo empiezan a atenderlo y cuándo queda resuelto.'],
  ['¿Qué pasa si no tengo señal?', 'El reporte se queda en la pantalla y se envía solo cuando regresa la señal. No se duplica aunque se reintente.'],
  ['¿Qué significa «No procede»?', 'Que la dependencia no lo puede atender, por ejemplo porque es un terreno privado o le toca a otra autoridad. Siempre deja una nota con la razón.'],
  ['Perdí mi folio, ¿cómo lo recupero?', 'Si lo enviaste desde el mismo celular, aparece en «Mi folio», en la lista de enviados. Si borraste los datos del navegador, ya no se puede recuperar.'],
  ['¿Alguien más puede ver mi reporte?', 'Quien tenga tu folio ve el estado y las notas, pero no tus fotos, tu descripción ni la ubicación exacta.'],
  ['¿Mi reporte sale en Facebook?', 'Solo si marcas la casilla de autorización al enviarlo. En ese caso, el administrador revisa la foto y puede publicarla en la página de ReportaTEC con el tipo de problema, la colonia y el folio. Tu descripción y la ubicación exacta nunca se publican.'],
]

export default function ComoFunciona() {
  return (
    <div className="pagina contenedor">
      <header className="pagina__cabecera">
        <h1>Cómo funciona</h1>
        <p>Del reporte a la solución, en tres momentos.</p>
      </header>

      <article className="legal">
        <ol className="legal__pasos">
          <li>
            <strong>Reportas.</strong> Eliges el tipo de problema, tomas hasta tres fotos, marcas dónde está y lo
            describes. Al enviarlo recibes un folio.
          </li>
          <li>
            <strong>Se turna.</strong> El reporte llega en ese momento a la dependencia que atiende ese problema en tu
            colonia o ejido.
          </li>
          <li>
            <strong>Das seguimiento.</strong> En <Link to="/folio">Mi folio</Link> ves si ya lo asignaron, si están
            trabajando en él o si quedó resuelto, con las notas de la dependencia.
          </li>
        </ol>

        <section>
          <h2>Preguntas frecuentes</h2>
          <div className="preguntas">
            {PREGUNTAS.map(([pregunta, respuesta]) => (
              <details key={pregunta} className="pregunta">
                <summary>{pregunta}</summary>
                <p>{respuesta}</p>
              </details>
            ))}
          </div>
        </section>

        <p>
          <Link to="/reportar" className="boton">Hacer un reporte</Link>
        </p>
      </article>
    </div>
  )
}
