# ReportaTEC

Aplicación web para que los habitantes de San Pedro de las Colonias, Coahuila, y sus ejidos reporten problemas de servicios públicos (basura, quemas, aguas negras, alumbrado y otros) con foto y ubicación. Cada reporte se canaliza a la dependencia municipal que lo atiende y el ciudadano sigue su avance con un folio.

**Equipo:** Los NavaScripts · Gestión de Proyectos de Software

**En línea:** https://reportatec.pages.dev

| Parte | Tecnología |
|---|---|
| Interfaz | React 19 + Vite 8 + React Router 7 |
| Base de datos, cuentas y fotos | Supabase (PostgreSQL + PostGIS + Auth + Storage) |
| Mapa del panel | MapLibre GL + OpenStreetMap |
| Animación de la portada | three.js (se carga aparte, solo en la portada) |
| Publicación | Cloudflare Pages |

Todo funciona en capas gratuitas.

---

## Qué hace hoy

**Para el ciudadano (sin crear cuenta)**

- **Hacer un reporte** (`/reportar`) en cuatro pasos: tipo de problema, hasta 3 fotos, lugar y descripción. Un índice de avance marca cada paso completo (en celular es una barra fija arriba).
- **Fotos ligeras:** se comprimen en el celular antes de enviarse, para gastar menos datos.
- **Ubicación** con el GPS del celular o buscando la colonia o ejido en un catálogo de casi 400 lugares reales del municipio. Se puede escribir sin acentos y, si el lugar no está, escribirlo a mano.
- **Envío seguro ante mala señal:** si se cae la conexión, el reporte se reintenta solo y no se duplica.
- **Folio** al terminar (ej. `RT-2612-K7Q3M8P`), que queda guardado en el celular.
- **Mi folio** (`/folio`): muestra quién atiende el reporte, en qué paso va y las notas de la dependencia. No muestra la descripción, las fotos ni las coordenadas.
- **Autorización para Facebook** (opcional): una casilla para permitir que una foto del reporte se publique en la página de ReportaTEC.

**Para los funcionarios** (`/panel`, con cuenta)

- Lista de reportes de su dependencia, con filtros por estado y búsqueda por folio, colonia o texto.
- Detalle de cada reporte con fotos, ubicación en el mapa e historial.
- Cambio de estado con nota para el ciudadano (obligatoria si el reporte no procede).
- **Mapa** con los reportes que tienen GPS, coloreados por estado.
- **Indicadores:** total, porcentaje resuelto, tiempo promedio de atención, reportes atrasados (más de 7 días abiertos) y gráficas por tipo de problema y por colonia.
- **Administrador:** una cuenta marcada como administradora ve y atiende los reportes de todas las dependencias, con filtro por dependencia y una gráfica por dependencia. En «Indicadores» puede borrar las fotos que se subieron sin quedar en ningún reporte.
- **Publicar en Facebook** (solo administrador): en el detalle de un reporte autorizado, revisa la foto y la publica en la página con tipo, colonia, estado y folio.
- La sesión del panel se cierra sola tras 30 minutos sin uso.

**Páginas de información:** cómo funciona con preguntas frecuentes (`/como-funciona`), aviso de privacidad (`/privacidad`) y términos de uso (`/terminos`), enlazadas en el pie y junto al botón de enviar.

**Protecciones**

- Reglas RLS en todas las tablas: sin sesión no se puede leer ningún reporte.
- Límite de envíos por conexión (5 por hora y 15 por día), con la IP que pone Cloudflare, que el visitante no puede falsificar.
- Tope de fotos sin reporte (30 por hora y 100 por día) para que nadie llene el almacenamiento.
- Folios de 7 caracteres y límite de 20 consultas fallidas por hora, para que no se puedan adivinar.
- Las fotos se redibujan en el celular: no viajan los metadatos de la cámara (modelo, fecha, ubicación).
- Cabeceras de seguridad en `public/_headers`: política de contenido (CSP), el sitio no se puede meter en un iframe y el panel no aparece en buscadores.
- Las fuentes se sirven desde el propio sitio, sin pedirlas a Google.

---

## Correr el proyecto en tu computadora

Necesitas [Node.js](https://nodejs.org) 20 o más reciente.

```bash
npm install
npm run dev
```

Abre http://localhost:5173. Sin el archivo `.env` la app funciona en **modo sin conexión**: el formulario usa las categorías y colonias de respaldo y no guarda nada.

Para conectarla a la base de datos, copia `.env.example` como `.env` y pon las claves de Supabase (siguiente sección).

## Configurar Supabase (una sola vez)

1. Crea un proyecto en [supabase.com](https://supabase.com) (plan gratuito, región `us-east` o la más cercana).
2. Entra a **SQL Editor** y ejecuta, en este orden, el contenido de:
   1. `supabase/migrations/0001_esquema.sql`: tablas
   2. `supabase/migrations/0002_seguridad.sql`: reglas RLS, bucket de fotos y `crear_reporte()`
   3. `supabase/seed.sql`: dependencias, categorías y zonas de arranque
   4. `supabase/migrations/0003_canalizacion.sql`: canalización automática, folio y cambio de estado
   5. `supabase/migrations/0004_panel.sql`: vista del panel
   6. `supabase/migrations/0005_proteccion.sql`: límite de envíos y validaciones
   7. `supabase/migrations/0006_localidades.sql`: colonias y ejidos reales del municipio
   8. `supabase/migrations/0007_administrador.sql`: rol de administrador
   9. `supabase/migrations/0008_endurecimiento.sql`: límites contra abuso, folios más largos y limpieza de fotos
   10. `supabase/migrations/0009_publicacion.sql`: autorización del ciudadano y publicación en Facebook
3. En **Authentication → Sign In / Providers** apaga **Allow new users to sign up**. Las cuentas del panel solo las crea el administrador (siguiente sección); si el registro queda abierto, cualquiera puede crear cuentas con la clave pública.
4. En **Project Settings → API** copia la *Project URL* y la clave *anon public* a tu `.env`:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```
5. Reinicia `npm run dev`. El aviso de «modo sin conexión» debe desaparecer.

La clave *anon* es pública por diseño. Lo que protege los datos son las reglas RLS. **Nunca** pongas la clave *service_role* en el `.env` ni en el código.

## Dar de alta un funcionario

1. En Supabase → **Authentication → Users → Add user → Create new user**, escribe el correo y la contraseña y marca **Auto Confirm User**.
2. En **SQL Editor** liga esa cuenta con su dependencia:
   ```sql
   insert into public.funcionarios (id, nombre, dependencia_id)
   select u.id, 'Nombre del funcionario', d.id
   from auth.users u, public.dependencias d
   where u.email = 'correo@ejemplo.com'
     and d.nombre = 'Ecología y Medio Ambiente';
   ```
3. Con ese correo y contraseña entra en `/panel`. Solo verá los reportes de su dependencia.

Para que una cuenta sea **administradora** (ve todas las dependencias):

```sql
update public.funcionarios set es_admin = true
where id = (select id from auth.users where email = 'correo@ejemplo.com');
```

## Publicar en Cloudflare Pages

1. En Cloudflare → **Workers & Pages → Create → Pages → Connect to Git**, elige este repositorio.
2. Configuración de compilación:
   - Framework preset: **Vite**
   - Build command: `npm run build`
   - Build output directory: `dist`
3. En **Environment variables** agrega `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
4. Rama de producción: por ahora es `dev`. Cuando `dev` se una a `main`, se cambia a `main` en **Settings → Builds & deployments**.

El archivo `public/_redirects` hace que las rutas (`/reportar`, `/folio`, `/panel`) funcionen al recargar la página. `public/_headers` agrega las cabeceras de seguridad: si se usa un servicio nuevo (otra API, analítica u otro mapa), hay que agregar su dominio a la línea `Content-Security-Policy` o el navegador lo bloqueará. Si cambia el proyecto de Supabase, también hay que cambiar ahí su dirección.

## Publicación en Facebook

El ciudadano puede autorizar, con una casilla al enviar, que una de sus fotos se publique. El administrador la revisa en el panel (detalle del reporte → **Facebook**) y la publica con un botón. Se publica la primera foto con el tipo de problema, la colonia, el estado y el folio; nunca la descripción, la referencia ni el GPS.

La publicación la hace la Edge Function `supabase/functions/publicar-facebook`, con la sesión del administrador (no usa la clave *service_role*). El token de Facebook vive solo como secreto en Supabase.

1. Crea la página de Facebook de ReportaTEC (tú como administrador).
2. En [developers.facebook.com](https://developers.facebook.com) crea una app tipo **Business**. Mientras esté en modo desarrollo, sus administradores pueden publicar en sus propias páginas sin la revisión de Meta.
3. En **Graph API Explorer**, con esa app:
   1. Genera un token de usuario con los permisos `pages_show_list`, `pages_read_engagement` y `pages_manage_posts`.
   2. Cámbialo por uno de larga duración (**Access Token Debugger → Extend Access Token**).
   3. Con ese token pide `me/accounts` y copia el `id` y el `access_token` de la página. Ese token de página no vence.
4. En Supabase → **Edge Functions → Secrets** agrega `FB_PAGE_ID` y `FB_PAGE_TOKEN`.
5. Despliega la función: en **Edge Functions → Deploy a new function → Via Editor**, llámala `publicar-facebook` y pega el contenido de `index.ts`; o con la CLI: `npx supabase functions deploy publicar-facebook`.

Si Facebook responde que el token venció, repite el paso 3 y actualiza `FB_PAGE_TOKEN`.

## Datos que hay que mantener al día

- El correo de contacto está en `CORREO_CONTACTO` (`src/lib/legal.js`). Aparece en el aviso de privacidad y en los términos para que la gente pida ver o borrar sus datos; si cambia, cámbialo ahí.
- El aviso de privacidad promete borrar fotos y descripción **un año después de cerrar** cada reporte. Si se cambia ese plazo, hay que cambiarlo también en `src/pages/Privacidad.jsx`.

## Ramas y forma de trabajo

| Rama | Para qué |
|---|---|
| `main` | Versión final. Solo recibe cambios desde `dev` por pull request. |
| `dev` | Lo que se está probando. Cloudflare la publica sola. |
| `feature/nombre-corto` | Una rama por tarea, sale de `dev` (ej. `feature/folio-envio`). |
| `fix/nombre-corto` | Una rama por corrección de error. |

En GitHub → **Settings → Branches** agrega una regla para `main` que pida pull request antes de unir cambios.

## Estructura

```
src/
  pages/          Inicio, Reportar, Folio, Panel, Cómo funciona, Privacidad,
                  Términos y página 404 (cada una se descarga al visitarla)
  components/     Formulario (fotos, ubicación, buscador de colonias), detalle,
                  mapa e indicadores del panel, escena 3D de la portada, iconos
  lib/            Supabase, catálogos, envío de reportes, folios, panel,
                  compresión de fotos, escena 3D y lista de colonias de respaldo
  styles/         tokens.css (colores, tipografía, espacios) y app.css
public/
  fondos/         Foto de la portada (versión de escritorio y de celular)
  iconos/         Íconos para instalar la app en el celular
  compartir.jpg   Imagen que aparece al compartir la liga (WhatsApp, Facebook)
  _headers        Cabeceras de seguridad de Cloudflare
supabase/
  migrations/     Tablas, seguridad y funciones (0001 a 0009)
  functions/      Edge Function que publica en Facebook
  seed.sql        Datos de arranque
```

## Diseño

- **Paleta «Lila nocturno»:** violeta profundo, lila y un toque menta, con modo claro y oscuro automático. Los contrastes cumplen AA.
- **Tipografías:** Bricolage Grotesque (títulos), Onest (texto) e IBM Plex Mono (folios).
- **Portada:** foto de la catedral con una animación 3D ligera de los reportes en la ciudad. La animación no se carga en equipos con poca memoria ni con el ahorro de datos activo, y se detiene si la persona pidió reducir el movimiento.
- **Páginas internas:** estilo de trámite, con hojas limpias y sin efectos, pensado para leerse rápido en un celular de gama media.
- **Colores de estado** iguales en el folio, el panel y el mapa: naranja = recibido, azul = en atención, verde = resuelto, gris = no procede.

Foto de la portada: *Catedral Patronal de San Pedro de las Colonias*, de Emmanuel Hernández López, [CC BY-SA 4.0](https://commons.wikimedia.org/wiki/File:Catedral_Patronal_de_San_Pedro_de_las_Colonias.jpg), recortada y con tinte. Es provisional: se cambiará por una foto propia. `public/compartir.jpg` también usa esa foto, así que hay que rehacerla cuando se cambie.

## Modelo de datos

| Tabla | Qué guarda |
|---|---|
| `dependencias` | Áreas del municipio que atienden reportes |
| `categorias` | Tipos de problema y la dependencia que los atiende |
| `zonas` | Agrupación de colonias y ejidos |
| `localidades` | Colonias, ejidos y comunidades, con zona, código postal y centro |
| `reglas_canalizacion` | Excepciones: en cierta zona, una categoría la atiende otra dependencia |
| `reportes` | Cada reporte: folio, categoría, descripción, ubicación, estado y dependencia |
| `fotos_reporte` | Hasta 3 fotos por reporte (rutas en el bucket privado `fotos-reportes`) |
| `historial_estados` | Cada cambio de estado, con fecha, funcionario y nota |
| `funcionarios` | Cuentas del panel, ligadas a una dependencia; `es_admin` marca a los administradores |

Estados de un reporte: `recibido → asignado → en_proceso → resuelto` (o `rechazado`, que se muestra como «No procede»).

El ciudadano no lee ni escribe tablas directamente: crea su reporte con la función `crear_reporte()`, que valida los datos, aplica el límite de envíos, evita duplicados al reintentar (con `clave_envio`) y regresa el folio.

Al guardarse, cada reporte se **canaliza solo**: si llegó por GPS se le asigna la colonia o ejido más cercano (a menos de 5 km), y con su zona y su categoría se elige la dependencia (primero `reglas_canalizacion`; si no hay regla, la dependencia de la categoría). El ciudadano consulta su avance con `consultar_folio()`. Los funcionarios cambian el estado con `cambiar_estado()`, que solo permite los pasos válidos y guarda una nota en el historial.

Un funcionario solo ve y cambia los reportes de su dependencia; un administrador, los de todas.

### De dónde salen las colonias y ejidos

El catálogo de `0006_localidades.sql` se armó con datos públicos: localidades del INEGI, el catálogo de códigos postales de SEPOMEX, el DENUE del INEGI (para ubicar el centro de cada colonia) y OpenStreetMap. Si un ciudadano escribe un lugar que no está en la lista, se guarda como texto y aparece marcado en el panel.
