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
- **Folio** al terminar (ej. `RT-2612-K7Q3M`), que queda guardado en el celular.
- **Mi folio** (`/folio`): muestra quién atiende el reporte, en qué paso va y las notas de la dependencia. No muestra la descripción, las fotos ni las coordenadas.

**Para los funcionarios** (`/panel`, con cuenta)

- Lista de reportes de su dependencia, con filtros por estado y búsqueda por folio, colonia o texto.
- Detalle de cada reporte con fotos, ubicación en el mapa e historial.
- Cambio de estado con nota para el ciudadano (obligatoria si el reporte no procede).
- **Mapa** con los reportes que tienen GPS, coloreados por estado.
- **Indicadores:** total, porcentaje resuelto, tiempo promedio de atención, reportes atrasados (más de 7 días abiertos) y gráficas por tipo de problema y por colonia.
- **Administrador:** una cuenta marcada como administradora ve y atiende los reportes de todas las dependencias, con filtro por dependencia y una gráfica por dependencia.

**Protecciones:** reglas RLS en todas las tablas, límite de envíos por conexión (5 por hora y 15 por día) para evitar abuso y validación de datos en la base.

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
3. En **Project Settings → API** copia la *Project URL* y la clave *anon public* a tu `.env`:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```
4. Reinicia `npm run dev`. El aviso de «modo sin conexión» debe desaparecer.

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

El archivo `public/_redirects` hace que las rutas (`/reportar`, `/folio`, `/panel`) funcionen al recargar la página.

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
  pages/          Inicio, Reportar, Folio, Panel y página 404
  components/     Formulario (fotos, ubicación, buscador de colonias), detalle,
                  mapa e indicadores del panel, escena 3D de la portada, iconos
  lib/            Supabase, catálogos, envío de reportes, folios, panel,
                  compresión de fotos, escena 3D y lista de colonias de respaldo
  styles/         tokens.css (colores, tipografía, espacios) y app.css
public/
  fondos/         Foto de la portada (versión de escritorio y de celular)
supabase/
  migrations/     Tablas, seguridad y funciones (0001 a 0007)
  seed.sql        Datos de arranque
```

## Diseño

- **Paleta «Lila nocturno»:** violeta profundo, lila y un toque menta, con modo claro y oscuro automático. Los contrastes cumplen AA.
- **Tipografías:** Bricolage Grotesque (títulos), Onest (texto) e IBM Plex Mono (folios).
- **Portada:** foto de la catedral con una animación 3D ligera de los reportes en la ciudad. La animación no se carga en equipos con poca memoria ni con el ahorro de datos activo, y se detiene si la persona pidió reducir el movimiento.
- **Páginas internas:** estilo de trámite, con hojas limpias y sin efectos, pensado para leerse rápido en un celular de gama media.
- **Colores de estado** iguales en el folio, el panel y el mapa: naranja = recibido, azul = en atención, verde = resuelto, gris = no procede.

Foto de la portada: *Catedral Patronal de San Pedro de las Colonias*, de Emmanuel Hernández López, [CC BY-SA 4.0](https://commons.wikimedia.org/wiki/File:Catedral_Patronal_de_San_Pedro_de_las_Colonias.jpg), recortada y con tinte. Es provisional: se cambiará por una foto propia.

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
