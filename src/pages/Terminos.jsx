import { Link } from 'react-router-dom'
import { ACTUALIZADO } from '../lib/legal'
import { Contacto } from './Privacidad'

export default function Terminos() {
  return (
    <div className="pagina contenedor">
      <header className="pagina__cabecera">
        <h1>Términos de uso</h1>
        <p>Las reglas para usar ReportaTEC. Al enviar un reporte las aceptas.</p>
      </header>

      <article className="legal">
        <p className="legal__fecha">Última actualización: {ACTUALIZADO}</p>

        <section>
          <h2>Qué es ReportaTEC</h2>
          <p>
            Es un sitio gratuito para avisar de problemas de servicios públicos en San Pedro de las Colonias y sus
            ejidos: basura, quemas, aguas negras, alumbrado y otros. Cada reporte se turna a la dependencia municipal que
            lo atiende, y con el folio puedes ver su avance.
          </p>
        </section>

        <section>
          <h2>No es un servicio de emergencias</h2>
          <p>
            Si hay peligro para alguien (un incendio, un cable caído, una fuga grave), <strong>llama al 911</strong>.
            Los reportes los revisa personal del Ayuntamiento y no hay un tiempo garantizado de atención.
          </p>
        </section>

        <section>
          <h2>Qué se vale y qué no</h2>
          <ul>
            <li>Reporta problemas reales que hayas visto, con fotos tuyas del lugar.</li>
            <li>Fotografía el problema, no a las personas. Evita que salgan rostros o placas de autos.</li>
            <li>No escribas insultos, amenazas, datos personales de otras personas ni contenido que no tenga que ver con el reporte.</li>
            <li>No envíes reportes falsos, repetidos a propósito ni de forma automatizada.</li>
          </ul>
          <p>
            Los reportes que no cumplan se marcan como «No procede». Si detectamos abuso, podemos frenar los envíos
            desde esa conexión.
          </p>
        </section>

        <section>
          <h2>Qué pasa con tu reporte</h2>
          <p>
            La dependencia decide cómo y cuándo atenderlo y puede marcarlo como «No procede», con una nota que explica
            la razón. Las fotos que envías se usan para atender el reporte.
          </p>
          <p>
            Si marcas la casilla de autorización al enviarlo, aceptas que una de tus fotos se publique en la página de
            Facebook de ReportaTEC con el tipo de problema, la colonia, el estado y el folio. Publicarla es decisión del
            administrador, que la revisa antes. Si no la marcas, no se publica nada. Puedes pedir que se quite en
            cualquier momento escribiendo a <Contacto />.
          </p>
        </section>

        <section>
          <h2>Responsabilidad</h2>
          <p>
            Hacemos lo posible para que el sitio funcione y los reportes lleguen, pero puede haber fallas de conexión o
            interrupciones. ReportaTEC no sustituye los trámites oficiales del Ayuntamiento.
          </p>
        </section>

        <section>
          <h2>Dudas</h2>
          <p>
            Escribe a <Contacto />. Para saber qué datos guardamos, lee el{' '}
            <Link to="/privacidad">aviso de privacidad</Link>.
          </p>
        </section>
      </article>
    </div>
  )
}
