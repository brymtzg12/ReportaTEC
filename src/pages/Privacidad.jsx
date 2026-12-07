import { Link } from 'react-router-dom'
import { ACTUALIZADO, CORREO_CONTACTO, RESPONSABLE } from '../lib/legal'

/** Enlace al correo de contacto, o una indicación si todavía no se configura. */
export function Contacto() {
  return CORREO_CONTACTO
    ? <a href={`mailto:${CORREO_CONTACTO}`}>{CORREO_CONTACTO}</a>
    : <span>el correo de contacto del proyecto</span>
}

export default function Privacidad() {
  return (
    <div className="pagina contenedor">
      <header className="pagina__cabecera">
        <h1>Aviso de privacidad</h1>
        <p>Qué datos guarda ReportaTEC, para qué los usa y cómo puedes pedir que se borren.</p>
      </header>

      <article className="legal">
        <p className="legal__fecha">Última actualización: {ACTUALIZADO}</p>

        <section>
          <h2>Quién es responsable</h2>
          <p>
            ReportaTEC es un proyecto del equipo {RESPONSABLE} para reportar problemas de servicios públicos en San Pedro de
            las Colonias, Coahuila. Somos responsables del uso de los datos que se reciben por este sitio, conforme a la
            Ley Federal de Protección de Datos Personales en Posesión de los Particulares.
          </p>
        </section>

        <section>
          <h2>Qué datos recibimos</h2>
          <p>Para hacer un reporte <strong>no pedimos tu nombre, teléfono ni correo</strong>. El reporte guarda:</p>
          <ul>
            <li>El tipo de problema y la descripción que escribes.</li>
            <li>De una a tres fotos. Antes de enviarse se redibujan en tu celular, así que no llevan los datos ocultos de la cámara (modelo del celular, fecha o ubicación).</li>
            <li>La ubicación: la de tu GPS, si la compartes, o la colonia o ejido que elijas, y la referencia que escribas.</li>
            <li>Una huella de tu conexión: un código que se calcula a partir de tu dirección IP y que no permite saber cuál era. Sirve solo para limitar envíos abusivos y se borra a las 24 horas.</li>
          </ul>
          <p>
            Las fotos pueden mostrar a personas, casas o placas de autos. Te pedimos que fotografíes solo el problema.
          </p>
          <p>
            Del personal del Ayuntamiento que usa el panel se guarda su correo, su nombre, su dependencia y los cambios
            que hace a cada reporte.
          </p>
        </section>

        <section>
          <h2>Para qué los usamos</h2>
          <ul>
            <li>Turnar tu reporte a la dependencia que atiende ese problema en tu zona.</li>
            <li>Que esa dependencia lo revise, lo atienda y te deje notas.</li>
            <li>Que consultes el avance con tu folio.</li>
            <li>Calcular estadísticas de atención (cuántos reportes hay por colonia o por tipo, y cuánto tardan), sin datos que identifiquen a nadie.</li>
            <li>Evitar abusos, como envíos masivos o intentos de adivinar folios.</li>
          </ul>
          <p>No usamos tus datos para publicidad ni los vendemos.</p>
        </section>

        <section>
          <h2>Quién más los ve</h2>
          <p>
            Solo la dependencia municipal que atiende tu reporte y el administrador del sistema ven la descripción, las
            fotos y la ubicación exacta. Cualquier persona que tenga tu folio puede ver el estado, el tipo de problema,
            la dependencia, la colonia y las notas, pero no la descripción, las fotos ni el punto exacto.
          </p>
          <p>
            <strong>Publicación en Facebook (solo si la autorizas).</strong> Al enviar tu reporte puedes marcar una
            casilla para autorizar que una de tus fotos se publique en la página de Facebook de ReportaTEC, junto con el
            tipo de problema, la colonia o ejido, el estado y el folio. Antes de publicarla, el administrador revisa que
            la foto no muestre rostros, placas ni nada ofensivo. Nunca se publican tu descripción, tu referencia ni el
            punto exacto. Si no marcas la casilla, nada de tu reporte se publica.
          </p>
          <p>
            Los datos se guardan en Supabase (base de datos y fotos) y el sitio se publica con Cloudflare. Estos
            proveedores solo los almacenan y transmiten por cuenta nuestra. Lo que se publica en Facebook queda
            también sujeto a las reglas de Meta.
          </p>
        </section>

        <section>
          <h2>Cuánto tiempo se guardan</h2>
          <p>
            Los reportes se conservan mientras están abiertos y hasta un año después de cerrarse. Después se borran las
            fotos y la descripción, y solo quedan los datos de estadística (tipo, colonia, fechas y estado).
          </p>
        </section>

        <section>
          <h2>Tus derechos</h2>
          <p>
            Puedes pedir ver, corregir o borrar los datos de tu reporte, u oponerte a su uso (derechos ARCO). Como no
            pedimos tu nombre, la forma de identificar tu reporte es el folio: escribe a <Contacto /> con tu folio y lo
            que quieres que hagamos. También puedes pedir que quitemos de Facebook la publicación de tu reporte. Te respondemos en un máximo de
            20 días hábiles.
          </p>
        </section>

        <section>
          <h2>Cookies y almacenamiento en tu celular</h2>
          <p>
            ReportaTEC no usa cookies de publicidad ni de rastreo, ni herramientas de estadística de visitas. Solo guarda
            en tu navegador:
          </p>
          <ul>
            <li>Los últimos folios que enviaste desde ese celular, para que los encuentres en <Link to="/folio">Mi folio</Link>. Se borran si limpias los datos del navegador.</li>
            <li>En el panel de funcionarios, la sesión iniciada. Se cierra sola tras 30 minutos sin uso.</li>
          </ul>
          <p>Ambos son necesarios para que el sitio funcione, por eso no te pedimos aceptarlos.</p>
        </section>

        <section>
          <h2>Cambios a este aviso</h2>
          <p>
            Si cambia lo que hacemos con los datos, actualizaremos esta página y la fecha de arriba. También puedes
            leer los <Link to="/terminos">términos de uso</Link>.
          </p>
        </section>
      </article>
    </div>
  )
}
