# Bía — sistema

Documento vivo del producto. Describe cómo está armado, dónde vive cada dato y qué no se puede romper. Cuando cambie el comportamiento, el esquema, una pantalla o la forma de publicar, este archivo se actualiza en el mismo cambio.

Última revisión: 30 de diciembre de 2026. Base de datos versión 3. Caché de la app `v260`.

## Qué es

Bía es una aplicación web progresiva para registrar entrenos, peso corporal, creatina y comidas en el teléfono. Los datos del atleta viven en el navegador, no en un servidor propio. Lo único que sale del teléfono son las llamadas a IA, y solo si el atleta pegó su clave: Bía (voz y texto en directo) y el análisis de comidas por foto o por texto. Proveedores: Gemini u OpenAI.

## Rumbo

El objetivo es publicar Bía en **Google Play Store**. Toda decisión de arquitectura, datos, permisos y privacidad se toma pensando en pasar la revisión de Play y en atletas que no son el autor: nada de datos personales sembrados en el código, claves y permisos explicados, y datos que se pueden exportar y borrar.

Se usa con una mano, en vertical, con fondo negro y amarillo eléctrico. El nombre público de la app instalada es «Bía», el mismo de la asistente.

**Nombre.** Hasta la `v184` la app se llamó Brother Fit y la asistente Fit. Se cambió a un solo nombre, Bía, por riesgo de marca (Brother es una marca registrada) y para tener una identidad propia. Los identificadores internos **no** cambian, porque cambiarlos borra datos o rompe respaldos: la base `brother-fit`, el respaldo `app: "brother-ft"` y su nombre de archivo, el prefijo de caché `brother-ft-`, las claves `brother_fit_*` de `localStorage`/`sessionStorage`, y nombres de código como `FitAgent`, `fit-chat.js` o `meta.fitChat`.

- Repositorio: https://github.com/danieth-dev/Brother-Fit.git
- Teléfono: https://danieth-dev.github.io/Brother-Fit/
- Local: desde la carpeta del proyecto, `python -m http.server 8000` y abrir `http://127.0.0.1:8000`. No se abre como archivo suelto: los módulos y el service worker lo exigen.

No hay paso de compilación. El navegador carga HTML, CSS y módulos de JavaScript tal cual están en el repositorio.

## Cómo se actualiza este archivo

Se toca en el mismo cambio que modifica el sistema. No es un diario de cada ajuste visual. Sí se reescribe cuando cambia alguna de estas cosas:

- una pantalla, su ruta o lo que el atleta puede hacer ahí
- una tabla, un campo, un índice o `DB_VERSION`
- una regla de negocio (descanso, semilla de ejercicios, 1RM, creatina, Bía)
- la forma de publicar, la caché o el modelo de voz
- una decisión que, si se olvida, borra datos o duplica historial

## Arquitectura

Las reglas completas de capas, patrones y calidad están en `AGENTS.md`; el sistema visual, en `DESIGN.md`. Las vistas dibujan y escuchan. Los servicios deciden y calculan. `js/db.js` es el único módulo que abre IndexedDB. Las vistas no leen ni escriben tablas por su cuenta. Las claves y el proveedor de IA se leen y escriben con `getAgentConfig()` / `setAgentConfig()` de `js/services/bia/config.js`, y `js/services/meals.js` las reutiliza para el análisis de comidas.

```
index.html
  └─ js/main.js          abre la base, siembra ejercicios, carga ajustes, arranca el router
       ├─ js/db.js       IndexedDB brother-fit
       ├─ js/store.js    ajustes en memoria
       ├─ js/router.js   hash → vista
       └─ js/utils/picker.js   listas propias, fuera de #app
            └─ js/views/*       llaman a js/services/* y a js/voice/
                 ├─ js/voice/fit-agent.js   voz en directo; usa services/bia/
                 │    └─ gemini-live.js · openai-realtime.js · pcm-player.js
                 └─ js/services/*   llaman a db (la asistente vive en services/bia/)
```

Al navegar, el router crea un `<section class="view">` nuevo y tira el anterior. Los listeners y temporizadores de esa pantalla mueren con ella. Si el atleta cambia de ruta mientras una vista todavía está cargando, el resultado viejo se descarta.

La pantalla de entreno se vuelve a dibujar sola al añadir o borrar una serie, sin pasar por el router. El observador de `watchPickers` vuelve a enganchar los `<select>` después de cada reemplazo del HTML.

```mermaid
flowchart TD
  telefono[Telefono]
  pages[GitHub Pages]
  sw[Service worker red primero]
  app[Vistas]
  srv[Servicios]
  idb[(IndexedDB brother-fit)]
  live[Gemini Live u OpenAI Realtime]
  vision[Gemini u OpenAI vision y texto]

  telefono --> pages
  pages --> sw
  sw --> app
  app --> srv
  srv --> idb
  srv -->|turnos y herramientas de Bía| live
  live -->|audio y transcripcion| srv
  srv -->|foto comprimida o descripcion| vision
  vision -->|alimentos y macros en JSON| srv
```

## Arranque

1. Se bloquea el tirón de recarga de Chrome solo cuando el documento está arriba y ninguna lista interna puede seguir subiendo.
2. Se abre IndexedDB. Si falla, la app avisa y no sigue. Suele pasar en navegación privada.
3. Se recupera la pregunta de esfuerzo pendiente (`loadPending()`).
4. `ensureSeed()` añade los ejercicios del catálogo que todavía no existen. Un nombre ya guardado no se toca y su historial sigue en el mismo id.
5. Datos de prueba: con `?fixtures`, `?test` o `?seed` en la URL, o en `localhost` con la base sin entrenos ni tomas, se restaura `fixtures/latest-backup.json` (carpeta fuera de git). Si el atleta usó «Borrar todo», `localStorage.brother_fit_cleared` evita que vuelvan a cargarse solos.
6. Se leen los ajustes y se aplican modo (oscuro/claro/sistema) y color de acento.
7. Se observan `#app` para sustituir `<select>`, fechas y horas por hojas propias y para activar el arrastre de los `.seg`.
8. El router pinta la ruta del hash.
9. Se pide almacenamiento persistente para que el navegador no borre los datos por falta de espacio.
10. Se inicializa el puente nativo opcional (`initNativeBridge()` en `js/utils/native.js`), que en Android/Capacitor conecta notificaciones locales de descanso y agua y el botón «Atrás». En web se registra `sw.js` (en app nativa Capacitor se omite porque los archivos ya van embebidos en el `.aab`) y se reanudan los recordatorios de agua (también al volver a primer plano). Cuando un service worker nuevo toma el control en web, la página se recarga sola.

## Pantallas

La barra es una isla fija abajo con Inicio, Entreno y Progreso. Historial, creatina, comidas y ajustes cuelgan de Inicio. Aspecto cuelga de Ajustes. Bía cuelga de Entreno y, mientras está abierto, la isla se oculta (`body.in-agent-view`). Una pulsación larga en cualquier vínculo o botón **nunca** debe abrir el menú del navegador (copiar vínculo, compartir, abrir en Brave): `main.js` cancela `contextmenu` y `dragstart` en captura (salvo campos de texto), marca `draggable=false` en los `<a>` también tras cada repintado, y `base.css` aplica `-webkit-touch-callout: none` a botones, filas, disco, chips y `[data-action]`. Regla de agente: `.cursor/rules/no-browser-link-menu.mdc`.

Los `<select>` de ejercicio, grupo muscular y descanso no usan el menú del sistema. Un botón abre una hoja inferior con la misma paleta. El `<select>` real sigue en el formulario: al elegir, se escribe su valor y se dispara `change`, así que las vistas no saben que la lista es propia. La hoja vive en `document.body`, fuera de `#app`, y se cierra al elegir, al cambiar de ruta o si el control desaparece.

El día del peso corporal y el de una toma de creatina usan la misma hoja, con el mes en curso y el día elegido en amarillo. El `input type="date"` sigue en el formulario y recibe la fecha. El calendario del teléfono no se abre.

| Ruta | Pantalla | Qué hace |
| --- | --- | --- |
| `#/` | Inicio | Creatina de hoy, la semana en siete días (amarillo si hubo entreno), tarjeta de entreno (empezar o continuar), anillo de calorías del día con enlace a Comidas (botón «Registrar comida» manual sin clave IA, o «Escanear comida» con clave) y últimos entrenos. Cada entreno abre `#/history/:id`. |
| `#/onboarding` | Bienvenida | Solo en instalaciones nuevas y vacías (`!onboardingDone` y 0 entrenos/tomas/pesos): flujo guiado minimalista en 5 pasos saltable («Saltar») con bienvenida local-first + acceso a importación («¿Vienes de otra app?» para CSV de Strong/Hevy/FitNotes/Bía o respaldo JSON) y hoja de privacidad/condiciones (+16 años y aviso no médico), nombre requerido, objetivo nutricional, unidad (`kg`/`lb`) + peso con stepper y meta en vivo, estatura en cm con stepper, y elección de creatina (sí/no) + módulo `Comidas` (todo guardado en `athleteProfile` para Bía). |
| `#/workout` | Entreno | Una sesión abierta. Si no hay ninguna, permite iniciar un entreno vacío, repetir uno anterior o activar una plantilla científica con rotación `A → B → C` (Full Body, Torso/Pierna, Empuje/Tirón/Pierna o En casa). Peso, reps, tipo de serie y esfuerzo; encima del peso, la sesión anterior completa, para repetirla o pasarla. Si ya la pasaste, lo dice y parte del último peso. Las series de hoy van en un pliegue. La lista de ejercicios pone primero los de hoy, se recorta por nombre o por grupo muscular y ofrece **dictado puntual por voz** (botón micrófono junto a Ejercicio y dentro del buscador, sin clave IA): evalúa hasta 5 hipótesis fonéticas con `js/services/voice-exercise.js`, aplica directo con botón «Cambiar» si el ganador es único o abre el selector filtrado con candidatos si hay duda. Descanso, alta de ejercicio y corrección desde esa lista. |
| `#/history` y `#/history/:id` | Historial | Lista por semanas con filtro por grupo muscular, y detalle. En el detalle se edita una serie (peso, reps, tipo, esfuerzo) y se enlaza al progreso del ejercicio. Borrar un entreno borra también sus series. |
| `#/progress` y `#/progress/:id` | Progreso | Tres pestañas. Ejercicio: tarjeta limpia con acceso a anatomía, lo habitual (y hoy, si hay entreno), récords, gráfica con rango (`3M · 6M · 1A · Todo`) y variación sobre el tramo visible (`1RM estimado` —ajustado por RIR si existe, sin mezclar curvas— y `Peso máx.`; en peso corporal/tiempo: `Mejor serie`, `Total sesión` y `Peso añadido` si lo hay) e historial de las últimas 25 sesiones. Semanal: series efectivas (RIR 0–3) por grupo muscular (directas + indirectas ×0,5) y adherencia de las últimas 6 semanas. Peso: registro, gráfica y lista. |
| `#/meals` | Comidas | Anillo de calorías y barras de proteína, carbos y grasa del día frente a la meta; objetivo (ganar, mantener, definir) que recalcula la meta con el último peso corporal; lista de comidas del día con su tipo y proteína (tocar una la edita); sin clave IA prioriza «Añadir comida» manual (con catálogo local) y deja «Foto con IA» secundaria; con clave IA prioriza «Escanear comida». |
| `#/creatine` | Creatina | Chip rápido de hoy en cabecera (registrar/quitar), tarjeta unificada de saturación muscular y métricas (racha, 7 y 30 días), calendario mensual interactivo como registro de tomas (tocar un día añade o quita con detalle de dosis/hora, resumen del mes y total, más ficha «Añadir toma pasada») y guía científica. El disco principal vive en Inicio (`#/`). |
| `#/agent` | Bía | Voz en directo y caja de texto, con botón de cámara para escanear comida. Sin clave, muestra una pantalla desplazable con botón volver y «Seguir sin IA» que aclara que la IA es opcional con clave propia (BYOK) y no sustituye consejo médico. Panel «Recuerdos»: perfil (nombre, peso, estatura, creatina), rutina semanal, notas y entrenos. Panel «Conexión y clave»: proveedor (Gemini u OpenAI), claves y estado. La charla se guarda en el teléfono; Nuevo chat la borra tras confirmar. |
| `#/settings` | Ajustes | Siete grupos: Preferencias (Aspecto, descanso, pantalla encendida al entrenar, recordatorios de agua), Módulos (ocultar Creatina, Comidas o Asistente Bía sin borrar datos), Asistente Bía (Recuerdos, Conexión opcional y «Conectar al iniciar entreno», visible si el módulo está activo), Datos y respaldo (JSON + CSV), Aplicación (instalar, solo visible en navegador y oculto en app instalada/nativa), Privacidad y soporte (política pública y correo de soporte) y Zona de riesgo (borrar todo), más pie con eslogan y aviso no médico. |
| `#/appearance` | Aspecto e inicio | Modo de pantalla (oscuro, claro o sistema), color de acento (amarillo, azul o rosado) y vista del disco de creatina en Inicio (completo o compacto al tomar). |

Si el ejercicio tiene grupo muscular, el nombre lo lleva debajo, en letra pequeña y con un punto de color. También queda bajo el campo ya elegido y junto al nombre en las series registradas. El grupo `Otro` no se muestra: no nombra un músculo. Cuando el grupo se queda corto, la misma línea sigue con el músculo en minúscula, por ejemplo «PIERNAS · cuádriceps y glúteo mayor». Esa línea usa siempre el nombre anatómico completo (`ANATOMY` en `services/anatomy.js`, fuente única de `principales`, `enfasis` y `secundarios`): pectoral mayor, pectoral menor (solo como estabilizador escapular), deltoides, trapecio, tríceps braquial, bíceps braquial, dorsal ancho, isquiotibiales, glúteo mayor, erector de la columna. «Pecho alto», «medio» o «bajo» y «espalda media» no son músculos, y una porción o cabeza tampoco: un ejercicio solo desplaza el énfasis hacia ella, nunca la aísla. En la línea compacta se escribe corto para no truncarse («pectoral mayor · clavicular», «pectoral mayor · esternocostal», «deltoides · lateral», «tríceps braquial · cabeza larga», «cuádriceps · recto femoral»). Referencias científicas completas y registro vivo por bloque muscular (RM, ecografía, EMG, regla de estabilizadores y mitos descartados): `docs/evidencia-anatomia.md` (base: *Terminologia Anatomica*, Lauver et al. 2016, Chaves et al. 2020, Kubo et al. 2019, Plotkin et al. 2023, Kinoshita et al. 2023, Maeo et al. 2021 y 2023, entre otros). Nunca se mezcla mecánica de máquinas («aislamiento», «tensión constante») con anatomía. Bía recibe la ficha anatómica estructurada y sigue la misma regla al hablar. En Entreno, la línea bajo el ejercicio muestra «● Grupo · ¿Qué trabajas aquí? ›» —y en Progreso, el pie «¿Qué trabajas aquí? ›» de la tarjeta— para abrir la hoja con el mapa anatómico en SVG (`js/utils/anatomy-sheet.js`), que abre con el resumen compacto de «¿Qué estás trabajando?» y «También trabajan», sigue con la figura grande con sombreado 2.5D, contorno con luz de borde sutil y cabeza escultórica clásica (frontal y perfil definidos), selector `Frontal | Perfil | Posterior` de 44 px en la base de la tarjeta para el pulgar (con gesto horizontal con margen de seguridad para girar manteniendo el encuadre y el zoom actual del atleta), encuadre inicial unificado por eje vertical sobre los músculos activos, zoom vectorial nativo por `viewBox` dentro de `requestAnimationFrame` (pellizcar, doble toque para alternar vista completa o rueda), toque en cualquier músculo dibujado (incluidos antebrazos, tibial anterior y gemelos) para ver su nombre y rol, leyenda filtrada a la vista activa, y cierra debajo del mapa con «¿Para qué sirve?» claro y preciso en los 90 ejercicios del catálogo (gimnasio, máquinas, poleas y casa/calistenia), y niveles visuales para énfasis, motor principal, «También trabajan» y músculos profundos. En las series ya registradas sigue solo el grupo.

Un ejercicio es del atleta cuando su nombre no está en el catálogo. En la lista, esa fila lleva un lápiz justo antes del círculo y fuera de la cápsula amarilla. El nombre sigue eligiendo. El lápiz abre la ficha «Editar ejercicio» (nombre y grupo). Eliminar está en esa ficha, no en la fila: si hay series, la confirmación dice cuántas y se borran con el ejercicio en la misma operación. El catálogo no lleva lápiz. La ficha vive en `document.body`, como las otras hojas.

## Datos

Base `brother-fit`, versión 3 (la 3 añadió `meals`). Para una tabla o un índice nuevo se sube `DB_VERSION` y se añade un bloque `if (old < N)` en `migrate()`. No se sube la versión por un cambio de pantalla.

| Tabla | Qué guarda |
| --- | --- |
| `exercises` | `{ id, nombre, grupo, corporal?, medida? }`. El nombre es único. No hay campo de dueño: es del atleta si el nombre no está en el catálogo. `corporal: true` marca un ejercicio propio de peso corporal (campo «Carga» del editor); los del catálogo (Flexiones, Dominadas, Fondos, Plancha) lo son por su nombre (`isBodyweight()`), sin guardar nada. `medida: 'tiempo'` marca uno propio que se mide en segundos (campo «Se mide en» del editor); Plancha lo es por su nombre (`isTimed()`). |
| `workouts` | `{ id, fecha, startedAt, finishedAt, duracion, notas }`. `fecha` es índice. |
| `sets` | `{ id, workoutId, exerciseId, peso, reps, segundos?, tipo?, rpe?, ts }`. Una serie por tiempo guarda `segundos` y `reps: 0`. `tipo` es `trabajo` o `calentamiento`. Índices por entreno y por ejercicio. Una serie vieja sin `tipo` sigue contando en el volumen y en el 1RM estimado, y no pide esfuerzo. |
| `supplements` | `{ id, tipo, fecha, hora, cantidad, ts }`. Hoy `tipo` es `creatina`. |
| `bodyMetrics` | `{ id, fecha, peso, ts }`. |
| `agentMemory` | `{ id, contenido, ts }`. Recuerdos de Bía, no las series. |
| `meals` | `{ id, fecha, ts, hora, tipo, nombre, kcal, proteina, carbos, grasa, items, origen }`. `fecha` es índice. `tipo` es Desayuno, Almuerzo, Merienda o Cena. `items` son los alimentos: `{ nombre, gramos, kcal, proteina, carbos, grasa, kcal100, p100, c100, g100 }`. `origen` es `foto`, `manual` o `voz` (Bía). Nunca se guarda la imagen. |
| `meta` | Pares `{ key, value }`. Ver la tabla siguiente. |

Claves de `meta`:

| Clave | Valor |
| --- | --- |
| `settings` | `{ descanso, descansoMode, unidad, pantallaEncendida, aguaRecordatorios, modCreatina, modComidas, modBia, biaAutoConectar, tema, modo, creatinaCompacta, metaKcal, metaProteina, metaCarbos, metaGrasa, metaObjetivo }`. `unidad` es `kg` o `lb` (preferencia de pantalla). `pantallaEncendida` mantiene la pantalla activa durante un entreno con Screen Wake Lock (`js/utils/wake-lock.js`). `modCreatina`, `modComidas` y `modBia` (`true` por defecto) ocultan sus tarjetas, accesos y rutas (redirigiendo a `#/` con aviso) sin borrar ningún dato guardado. `biaAutoConectar` (`true` por defecto) conecta Bía en silencio (micrófono apagado) al iniciar o retomar un entreno si hay clave IA configurada y la desconecta al terminar o descartar. `tema` es `amarillo`, `azul` o `rosado`; `modo` es `oscuro`, `claro` o `sistema`. `metaObjetivo` es `ganar`, `mantener` o `definir`. La toma de creatina es siempre 5 g (`DOSE_G`). |
| `waterReminders` | Plan del día: `{ fecha, items: [{ id, at, body, done }] }`. Avisos locales de agua tras la creatina. |
| `activeWorkoutId` | Id de la sesión abierta. Se borra al terminar o si esa sesión ya está cerrada. |
| `activePlan` | Plan de rotación activo opcional: `{ templateId, nextIndex }` (`js/services/templates.js`). Al terminar una sesión iniciada desde la plantilla, `finishWorkout()` avanza `nextIndex` en la misma transacción. |
| `activeRest` | `{ restEnd, lastReps, start, rir, tipo }` del descanso en curso; `rir` y `tipo` explican un descanso alargado por esfuerzo; `start` sirve para dibujar cuánto queda en la hoja del descanso y falta en los guardados antes de la `v203`. Si ya venció, se borra al leerlo. |
| `pendingRpe` | Pregunta abierta: `{ setId, mark, attempts, until }`. Se suelta al anotar, al vencer, al crear otra serie, al terminar o descartar, al borrar esa serie, al pasarla a calentamiento o al usar los botones. |
| `rpeSeq` | Entero de la próxima marca. No vuelve a cero al cerrar la pregunta. Solo puede bajar si se importa un respaldo o se borra todo, porque esas dos acciones recargan la página y cortan la sesión de Bía. |
| `seeded` | Marca de que el catálogo ya se intentó. La semilla ya no depende de esta marca para volver a correr. |
| `lastBackup` | Marca de tiempo del último respaldo compartido o descargado. |
| `backupNudgeDay` | Día ISO en que ya se mostró el aviso «Asegura tus PRs». Como máximo una vez al día. |
| `voiceProvider` | `gemini` (de fábrica) u `openai`. Elige el proveedor de Bía y el primero que se intenta al analizar comidas. |
| `geminiApiKey` | Clave de Gemini. Solo en este teléfono. No va al repositorio ni al respaldo, y un respaldo importado no la pisa. |
| `openaiApiKey` | Clave de OpenAI. Mismo trato que la de Gemini. |
| `openaiModel` | Modelo de OpenAI Realtime. De fábrica `gpt-4o-mini-realtime-preview`. |
| `athleteProfile` | `{ nombre, peso, estatura, creatina }` en texto libre, editable en Recuerdos. De fábrica está vacío salvo la creatina (`5 g al día`); la pantalla muestra «Sin definir» y Bía recibe «sin dato» y no lo inventa. |
| `weeklyRoutine` | `[{ dia, grupo, dot? }]`. Rutina semanal que Bía conoce. De fábrica son los siete días sin grupo; un día vacío es «Descanso» y se puede volver a vaciar. Si ningún día tiene grupo, Bía recibe «sin definir» y no supone qué toca. |
| `aiReports` | `[{ ts, reason, note, text }]`, como mucho 50. Respuestas de Bía que el atleta reportó. `reason` es `ofensiva`, `peligrosa`, `incorrecta` u `otra`. |
| `fitChat` | `{ messages: [{ role, text, ts }], updatedAt }`. Charla visible de Bía. Tope 60 mensajes. No son recuerdos. Se borra solo con Nuevo chat. |

Ajustes de fábrica: descanso manual de 90 s, modo automático, unidad `kg`, recordatorios de agua activos. La creatina del botón es 5 g fijos.

Tras registrar la creatina de hoy, si los recordatorios están activos y el teléfono concede notificaciones, se programan hasta dos avisos locales (aprox. 45 min y 3 h después), sin sonar de noche. Deshacer o borrar la última toma del día cancela el plan. No hay push desde un servidor.

Los pesos de series y peso corporal se guardan siempre en **kg**. En Entreno y en Progreso un segmento `kg | lb` junto al campo Peso cambia `settings.unidad`, convierte el valor del input abierto y muestra historial/PR/volumen en esa unidad (`js/utils/units.js`). Lo ya guardado se interpreta como kg.

Los controles segmentados (`.seg`: tipo de serie, kg/lb, métricas, tipo en historial) se pueden pulsar o arrastrar: la pastilla amarilla se mueve con el dedo y al soltar encaja en la opción más cercana (`js/utils/seg-swipe.js`). Si el `.seg` tiene varias filas (métricas en Progreso), el gesto es libre en 2D. En Progreso, cambiar kg/lb o la métrica del gráfico actualiza números y charts sin remount del `.seg` (si no, parpadea la pastilla). El segmento de unidad no va dentro del `<label>` del input de peso, para no liar el gesto.

El respaldo es un JSON `{ app: "brother-ft", schema: 1, exportedAt, data }`. Al asegurar PRs se intenta `navigator.share` con el archivo; si el teléfono no puede, se descarga como antes. Cancelar la hoja de compartir no actualiza `lastBackup`. Las claves de IA (`geminiApiKey`, `openaiApiKey`) no salen en el respaldo; al importar, se descartan las que traiga el archivo y se conservan las del teléfono. Importar reemplaza todas las tablas en una sola transacción: si falla, no queda a medias. Una fila dañada (sin clave válida) aborta la transacción y avisa «El respaldo tiene datos dañados. No se cambió nada.»; hasta la `v195` esa fila dejaba las tablas vacías. Las reglas sin base (leer el archivo, mezclar claves, cuándo avisar) son funciones puras de `services/backup.js` con pruebas en `tests/logic-backup.test.js`. Además, en Datos y respaldo se pueden exportar todos los entrenamientos en CSV (`bia-entrenos-YYYY-MM-DD.csv`, UTF-8 con BOM para Excel/Sheets) e importar historial de forma **aditiva** (sin borrar datos actuales y con vista previa previa a confirmar) desde archivos CSV de **Strong**, **Hevy**, **FitNotes** o **Bía CSV** (`js/services/csv-transfer.js`, pruebas en `tests/logic-csv.test.js`), traduciendo nombres estándar al catálogo y convirtiendo libras a kg automáticamente. Borrar todo es restaurar un volcado vacío.

Aviso de respaldo (`js/utils/backup-nudge.js`): al abrir Inicio o al terminar un entreno, si hay al menos un entreno cerrado y nunca respaldó, o el último respaldo tiene ≥7 días, o hay ≥5 entrenos cerrados desde entonces. Copy: «Asegura tus PRs». No más de una vez al día (`backupNudgeDay`).

Toasts (`#toast`): píldora flotante adaptativa centrada sobre la isla (`--surface-elevated`, borde neutro `--line-strong`, desenfoque 12 px) con icono por tono (`ok` verde, `warn` acento, `danger` rojo con borde `--red`) y toque sonoro/háptico breve (`Web Audio` suave + micro-vibración; omitible con `sound: false`). Tocarla la cierra al instante; los avisos cortos duran 2,6 s y los largos o con botón de acción, 4,2–4,8 s.

## Entrenamiento

Una sesión empieza con `startWorkout()`. Si ya hay una abierta, se reutiliza. Al terminar se escribe `finishedAt` y `duracion`, y se suelta `activeWorkoutId`.

Cada serie dispara el descanso y lo guarda en `meta.activeRest`. Recargar el teléfono no lo borra. En modo automático, el de una serie de trabajo sale de las **repeticiones que podía hacer** con ese peso: las hechas más las que le sobraban (`possibleReps()`; «4 o más» cuenta como 4). Eso dice lo pesada que fue la carga; las repeticiones solas no: 10 kg × 5 con 4 de sobra son unas 9 posibles, no una serie de fuerza. Sin esfuerzo anotado se usan las hechas. La tabla es `REST_ZONES` en `services/session-plan.js` y Ajustes dibuja la misma:

| Reps posibles | Descanso |
| --- | --- |
| 1–5 | 3:00 |
| 6–8 | 2:00 |
| 9–12 | 1:30 |
| 13 o más | 1:30 |

Nunca baja de 1:30: con un minuto o menos el rendimiento de la serie siguiente cae. Hasta la `v210` la fila de 13 o más era 1:00.

Los **calentamientos** no buscan cansar y descansan poco, según sus repeticiones (`WARMUP_ZONES`): 1:00 hasta 10 y 1:30 con 11 o más, porque un calentamiento largo, como 3 × 20 flexiones, cansa algo más. Si cuesta de verdad, ya es una serie de trabajo y conviene anotarla así.

**Ajuste por esfuerzo** (`effortBonus()`, `RIR_BONUS`): a una serie de trabajo al fallo (0 en «¿Cuántas más podrías haber hecho?») se le suman 30 s, y a una con 1 en reserva, 15 s. Con 2 o más, sin esfuerzo o en calentamiento no cambia. El porqué: una serie al fallo cansa más y tarda más en recuperarse, y descansar algo más ayuda a repetir el rendimiento. Los estudios dan rangos, no una cifra exacta, así que el ajuste es moderado. La hoja del descanso explica el cálculo (`restLabel()`): «Hipertrofia · 1:30 · podías unas 9 reps», «Hipertrofia · 1:30 + 30 s por llegar al fallo» o «Calentamiento · 1:00». Bía usa la misma regla. Si el esfuerzo le llega después de anotar, con el descanso ya corriendo (`anotar_rpe`), lo alarga con `shiftActiveRest()`.

En modo manual se usan los segundos de Ajustes (`descanso`, 90 por defecto), sin ajuste.

El descanso se ve en una cápsula sobre la isla de navegación, encima de Entreno, en todas las pantallas menos la de Bía, donde la isla se oculta (`js/utils/rest-pill.js`). Lee `meta.activeRest` al arrancar y escucha `EVENTS.REST_CHANGED`, que emiten `saveActiveRest`, `clearActiveRest`, `shiftActiveRest` y `skipRestClock`; así también aparece cuando Bía anota una serie. Fuera de Entreno, tocarla vuelve a Entreno. En Entreno abre la hoja del descanso (`js/utils/rest-sheet.js`): «−15 s», «+30 s» (`shiftActiveRest`; acortar hasta cero es saltar), la acción de la rutina y «Saltar descanso». Qué pasa al acabar lo sigue decidiendo Entreno (`views/workout/rest.js`): apaga el micrófono y pasa al siguiente ejercicio de la rutina o Bía avisa de la siguiente serie.

Una sesión repetida desde Historial guarda la rutina (`routineExercises`, los ejercicios de la sesión de origen en orden). Mientras un ejercicio de la rutina todavía no tiene series hoy, la barra de rutina ofrece «¿Máquina ocupada? Sustituir solo hoy», que abre la lista pre-filtrada al mismo grupo y reemplaza ese hueco solo para la sesión actual (`replaceRoutineExercise` + `routineSwaps`), conservando el objetivo de series sin alterar el historial. Al igualar las series de la vez anterior en un ejercicio, la cápsula del descanso ofrece «Siguiente · ejercicio» y, al acabar, pasa solo. «Terminar sesión» aparece en la cápsula solo cuando el atleta está en el **último** ejercicio de la rutina y **todos** sus ejercicios tienen hoy al menos sus series de la sesión de origen (`routineComplete()`); terminar el último con otros a medias, añadir series a otro de la rutina o un ejercicio fuera de ella solo dice «Completaste las series de …» y deja «Saltar». Un entreno nuevo, que no repite otro, no tiene rutina: nunca ofrece «Siguiente» ni «Terminar sesión». Debajo de la sesión anterior, «Igualaste» o «Superaste» según las series de hoy; antes de completarla, si todas las series de trabajo de la última vez (≥2) tuvieron RIR ≥ 2, `progressionCue()` (`js/services/progression.js`) sugiere subir carga o repeticiones hoy. Mientras hay un entreno abierto y `settings.pantallaEncendida` está activo, `js/utils/wake-lock.js` mantiene la pantalla encendida (mejora progresiva con Screen Wake Lock API).

El 1RM estimado es Epley: si hay una repetición, el peso; si hay más, `peso * (1 + reps / 30)`. El volumen de una serie es peso por repeticiones; el volumen de la sesión en Historial incluye el calentamiento. El PR de un ejercicio es el mayor peso, las mayores reps y el mayor 1RM de Epley **de sus series de trabajo**: un calentamiento (60 kg × 20) no da la marca ni el 1RM (`prFromSets()`, con prueba). Esa curva no cambia el día que empieza el esfuerzo.

Una serie de trabajo pregunta «¿Cuántas repeticiones más podrías haber hecho?» con cinco botones: 0, 1, 2, 3 y «4 o más». Debajo, «0 es no salía otra». No se copia de la serie anterior. Se guarda `rpe = 10 - rir`, y un 4 o cualquier entero mayor queda en 4, así que el RPE es 6. Ese 6 es un piso, no un punto medio, y no cuenta como serie efectiva. En calentamiento los botones siguen en su sitio, atenuados: «Los calentamientos no llevan esfuerzo». Si había un número elegido, se borra y no vuelve solo al pasar otra vez a trabajo.

En la pantalla, una serie de trabajo **no se guarda** sin elegir el esfuerzo (0–4). El aviso es «Elige el esfuerzo (0–4).» y no se crea la fila. El calentamiento sí se guarda sin RIR. Bía por voz puede seguir anotando sin `rir` y abrir la pregunta pendiente: el pendiente significa solo que Bía preguntó en voz alta y espera respuesta. Un doble toque en «Registrar» no crea dos series: mientras se guarda, el segundo toque no hace nada. Dos series iguales anotadas seguidas, por rápido que sea, son dos series. El candado de 8 segundos con la misma serie es solo de Bía, que a veces repite la llamada; en una serie por tiempo compara los segundos. En series ya hechas (p. ej. importadas o de Bía sin respuesta), «Falta esfuerzo» sigue abriendo los cinco botones. Esos botones sí pisan un esfuerzo ya guardado. Bía no lo pisa.

Bía, si no lo oyó al anotar, abre una pregunta con marca y hace la misma pregunta que la pantalla. El plazo se escribe en ese momento: fin del descanso más un minuto si hay reloj, o cinco minutos si no hay. Saltar el descanso es el único caso que lo reescribe, a un minuto desde ahora, en la misma operación que apaga el reloj. La respuesta entra con `anotar_rpe` y la marca vigente. Una marca vieja no anota y no gasta intento. Un número inválido gasta un intento; al segundo, la serie se queda sin esfuerzo. «No sé» la suelta sin gastar ese intento. Si no hay pregunta, el plazo venció o la serie ya no está, Bía no vuelve a preguntar.

En la semana, al lado del volumen, hay tres cuentas al mismo nivel y solo sobre series de trabajo. Sin esfuerzo: tienen tipo y no tienen RPE. Fáciles: RPE menor que 7. Efectivas: RPE de 7 o más. Las tres suman las series de trabajo. Cada efectiva cuenta una vez, en el grupo de su ejercicio: eso es lo que el documento llama directa, y no parte una serie en varios músculos. Una serie vieja sin tipo no entra en ninguna. Si ahora se le pone tipo, el RPE que ya tenía cae en fácil o en efectiva según el umbral.

El 1RM ajustado es otra métrica, `peso * (1 + (reps + (10 - rpe)) / 30)`. Solo usa series de trabajo cuyo RPE es un entero de 6 a 10. El RPE de una serie sin tipo, o uno fuera de ese rango (un 3, un 12, un 8.5 de cuando el campo era libre), no entra en este cálculo ni se lee como repeticiones de reserva. Si las repeticiones efectivas pasan de 12, ese punto no es fiable.

`rpe-test.html` corre estos casos contra la base `brother-fit-rpe-test` y un reloj que se puede adelantar. No registra el service worker y no abre `brother-fit`.

El catálogo inicial (`BASE` en `js/services/seed.js`) trae **90 ejercicios** de gimnasio (barras, mancuernas, máquinas, poleas) y casa/calistenia, cada uno con ficha anatómica (`js/services/anatomy-catalog.js`) y sinónimos populares (`js/services/exercise-aliases.js`), repartidos en 7 grupos: Pecho (16), Espalda (17), Piernas (22), Hombros (12), Bíceps (8), Tríceps (8) y Core (7). Regla de nombrado: todo ejercicio que pueda hacerse con distintos equipos lleva el equipo explícito (`con barra`, `con mancuernas`, `en polea`, `en máquina`, `sin peso`) para separar historiales, cargas y progreso sin ambigüedades.

Grupos que el atleta puede elegir al crear uno: Pecho, Espalda, Piernas, Hombros, Bíceps, Tríceps, Core, Cardio, Otro.

La semilla corre en cada arranque. Si el nombre ya existe, se ignora solo el error «Ese ejercicio ya existe.» La comparación distingue mayúsculas. Un nombre distinto crea otro ejercicio y el historial se queda en el id viejo. No se renombra ni se fusiona desde aquí.

Corregir un ejercicio del atleta cambia el nombre y el grupo del mismo id: el historial sigue ahí. No se puede usar un nombre del catálogo ni uno que ya exista. Eliminarlo borra también sus series. Un entreno que se queda sin series sigue en el historial, vacío.

## Creatina

Cada toma es una fila de `supplements` con `tipo: "creatina"`. Registrar hoy es un toque desde el disco de Inicio (`#/`) o desde el chip de cabecera de `#/creatine`. Quitar la toma de hoy (desde Inicio, el chip o el día de hoy en el calendario) pide confirmación fuerte («Sí, quitar hoy») con el detalle de dosis y hora porque rompe racha y cancela el agua; quitar una toma pasada desde el calendario muestra su fecha, dosis y hora y pide confirmación suave. `#/creatine` agrupa la saturación muscular (fase, porcentaje, días efectivos de 28 y barra) junto a la tira de racha, 7 y 30 días en una sola tarjeta, seguida del calendario mensual interactivo como único registro visual de tomas (cambia de mes con las flechas o deslizando horizontalmente sobre el calendario con tope en el mes actual, resumen del mes y total, tocar un día vacío añade 5 g, tocar uno tomado confirma para quitarlo, más el pliegue «Añadir toma pasada» para dosis personalizadas o fechas antiguas) y la guía científica. Un día solo cuenta una toma; la ficha retroactiva no deja añadir otra si ese día ya tiene. La saturación es un modelo simple, no un análisis de laboratorio: 28 días con toma en la ventana de 28 días cuentan como saturación (`<7` días efectivos = inicio, `7–13` = cargando, `14–27` = saturando, `28` = mantenimiento), un día saltado no vacía el depósito, y por encima de eso la fase pasa a mantenimiento. La racha no se rompe el mismo día si todavía no se tomó: cuenta desde ayer.

La ciencia que la pantalla explica, y que no hay que contradecir en los textos: sin carga, 3–5 g al día saturan en unas cuatro semanas; con carga, unos 20 g al día durante 5–7 días y luego mantenimiento. La forma de referencia es el monohidrato.

## Comidas

Cada comida es una fila de `meals` con sus alimentos. La foto se comprime en el teléfono (JPEG de 800 px como máximo, unos 50 KB), se manda a la IA y se descarta: no se guarda en ninguna tabla.

El análisis vive en `js/services/meal-ai.js`. Se usa el proveedor elegido en Bía (`voiceProvider`). Si falla, se prueba el otro si tiene clave; con una descripción escrita, si ninguno responde, la lee el catálogo local (`food-catalog.js`). Sin ninguna clave, la foto no se puede analizar: la pantalla avisa «Configura tu clave en Bía › Conexión» y deja añadir los alimentos a mano. Una clave de Gemini inválida corta la búsqueda de modelos. Si un texto no se reconoce, no se inventa nada: la lista queda vacía y un aviso pide añadir los alimentos a mano. Con Gemini, la app pregunta a la cuenta qué modelos con `generateContent` tiene y prueba hasta cinco por orden de preferencia (Flash primero); si esa consulta falla, usa una lista fija. Con OpenAI usa `gpt-4o-mini`. La respuesta es JSON con alimentos y macros. Si la foto no es comida, el error `NOT_FOOD` se muestra tal cual y no se prueba otro proveedor.

El atleta puede añadir una aclaración antes de analizar (por ejemplo «air fryer, sin aceite») o describir el plato por texto o voz (`analyzeMealText`). En la hoja de resultado (`js/utils/meal-scanner.js`) cada alimento se ajusta con − / + en pasos de 5, 10 o 20 g según su tamaño, y kcal y macros se recalculan con los valores por 100 g que guarda el alimento. Faltantes se añaden desde el catálogo local (`COMMON_FOODS`, unos 30 alimentos con porción típica) o por nombre y gramos. El tipo de comida sale de la hora si no se elige: Desayuno hasta 11:30, Almuerzo hasta 16:00, Merienda hasta 19:30, luego Cena.

Las metas de fábrica son una referencia general: 2000 kcal, 120 g de proteína, 235 g de carbos y 65 g de grasa, con objetivo «mantener». Al elegir un objetivo se recalculan con el último peso corporal (acotado entre 35 y 180 kg). Sin peso registrado no se calcula nada: un aviso pide registrarlo en Progreso y las metas se pueden escribir a mano.

| Objetivo | kcal por kg | Proteína por kg | Grasa por kg |
| --- | --- | --- | --- |
| Ganar | 43 | 2,05 g | 1,35 g |
| Mantener | 36 | 1,9 g | 1,2 g |
| Definir | 30 | 2,2 g | 1,0 g |

Los carbos son el resto de las kcal, con un piso de 100, 80 o 60 g según el objetivo.

## Progreso y peso corporal

Progreso agrupa las series de trabajo de un ejercicio por día (`progressFromSets()`, sin calentamientos, como lo habitual y el peso corporal) y muestra `1RM estimado` (usa el ajustado por RIR si el tramo tiene sesiones con esfuerzo, o Epley si no; nunca se mezclan en la misma curva) y `Peso máx.`. Un día solo de calentamiento no es una sesión. La variación porcentual de la gráfica compara el inicio y el final del rango elegido (`3M`, `6M`, `1A` o `Todo`). La gráfica es un SVG propio (`js/utils/chart.js`). Los números del eje van en el color del texto, no en el negro por defecto del SVG.

Con un entreno en curso, `#/progress` sin id abre el ejercicio que está abierto en Entreno (`state.activeExercise`) y la tarjeta lo marca «En Entreno ahora». Elegir otro en la lista lleva a `#/progress/:id` y se respeta. Tras recargar el teléfono Entreno aún no ha elegido ejercicio, así que Progreso abre el último entrenado, como sin entreno.

**Lo habitual** (`js/services/habitual.js`, consultado con `habitualForExercise()`): de cada sesión terminada se toma la mejor serie de trabajo (más peso; a igual peso, más reps; los calentamientos no cuentan) y se usa la mediana de las últimas 4. Un día malo o muy bueno no la mueve. Con menos de 3 sesiones terminadas no hay habitual (`MIN_SESSIONS`) y no sale nada. La franja bajo el ejercicio muestra «Tu habitual», salvo que todavía no haya series de hoy y coincida con el récord (de peso, o de repeticiones si es sin peso), que ya está en la tarjeta de al lado; con series de hoy en el entreno abierto, «Hoy» al lado. Solo si hoy queda más de un 10 % por debajo (`DROP_THRESHOLD`) añade «Hoy vas por debajo de tu habitual. Un día flojo no borra tu progreso.». En ejercicios sin peso se comparan las repeticiones. En la gráfica de «Peso máx.» una línea punteada marca lo habitual y, con series de hoy, el último punto va hueco porque la sesión sigue.

El peso corporal es independiente del entreno. Se guarda por fecha y se dibuja con la misma gráfica.

**Ejercicios por tiempo** (`js/services/timed.js`, puras con pruebas). Plancha y los propios con «Se mide en: Tiempo». La serie guarda `segundos` y `reps: 0`; el peso sigue siendo el añadido.

- Entreno conserva su diseño: la tarjeta «Repeticiones» pasa a «Tiempo» (se escribe «45» o «1:30», con −5 s / +5 s) y debajo aparece «Cronometrar», que cuenta hacia arriba y escribe el tiempo al detenerlo (`views/workout/stopwatch.js`; sigue si Entreno se repinta y se para al cambiar de ejercicio). Mientras corre, «Guardar» dice «Detén el cronómetro». En peso corporal sin sesión anterior, el peso empieza en 0.
- El esfuerzo usa los mismos 5 botones y la misma escala 0–4, leída en segundos: «¿Cuánto más podrías haber aguantado?» con 0 · 5 s · 10 s · 15 s · 20 s+. Así el ajuste de descanso y los avisos funcionan igual.
- Descanso: 1:30 («Isométrico») más el ajuste por esfuerzo; calentamiento, 1:00 (`TIMED_REST`, `TIMED_WARMUP`). `meta.activeRest` guarda `timed`.
- Progreso y lo habitual leen los segundos como la medida (`asMeasured()`): récords «Mejor serie» y «Mejor sesión» (más «Peso añadido» si hay peso extra), gráfica en `Mejor serie`, `Total sesión` y `Peso añadido`, historial de las últimas 25 sesiones («0:45 máx.»). Historial dice «Peso corporal × 0:45» y su editor edita segundos en pasos de 5.
- Bía anota «plancha 45 segundos» con `registrar_serie` y `segundos`, y pregunta «¿Cuánto más podrías haber aguantado?» en pasos de 5 s.

**Ejercicios de peso corporal** (`js/services/bodyweight.js`, puras con pruebas; `bodyweightProgress()` en `services/bodyweight-progress.js`). En la serie, `peso` sigue siendo el peso **añadido**: 0 kg es solo el cuerpo y 10 kg es lastre. No cambia nada de la base. Lo que cambia es cómo se dice:

- Entreno conserva su diseño; solo cambia el texto. «A superar: peso corporal × 8» (o «peso corporal + 10 kg × 8»), «Peso corporal» o «+10 kg» en las tarjetas de la vez anterior y en las series de hoy. Historial dice «Peso corporal × 10» o «Peso corporal + 10 kg × 6». Bía y los resúmenes dicen «peso corporal» (`loadWords()`), nunca «0 kg».
- Progreso mide en repeticiones, que son exactas: récords «Más reps en una serie», «Más reps en una sesión» (o «Peso añadido máx.» si hubo lastre) y «Carga estimada»; comparativa en reps máx., reps totales y series (más peso añadido y carga si los hay); gráfica en Reps máx., Reps totales, Añadido (si hubo lastre) y Carga est. (si se puede estimar); historial en reps. Las series de calentamiento no cuentan.
- **Carga estimada** = peso corporal de esa fecha (o el último anterior) × fracción + lastre. Solo en Dominadas y Fondos, donde sube el cuerpo entero (fracción 1). En flexiones depende de la postura y no se estima. Sin peso corporal registrado no aparece. Siempre dice «estimada».
- Lo habitual compara repeticiones (o segundos). Con más peso añadido que de costumbre, menos repeticiones no cuentan como bajada (`carriesMore()`): la franja dice «Hoy cargas más que de costumbre. Menos repeticiones con peso añadido no es bajar.».

## Bía, la asistente

La app y la asistente se llaman igual: **Bía**. Es un solo nombre y un solo personaje. Antes la asistente se llamaba Fit y la app Brother Fit; si el atleta la llama Fit, responde igual sin corregirlo, pero si preguntan su nombre dice Bía.

Bía tiene dos proveedores, que se eligen en «Conexión y clave» (`voiceProvider`):

- **Gemini** (de fábrica): canal en directo por WebSocket, modelo `models/gemini-3.8-live`, voz Aoede, audio de respuesta a 24 kHz PCM16. No se envía `thinkingConfig`. En pantalla solo entra `outputTranscription.text`. El texto de `part.text` es razonamiento interno y no se muestra. Lo que dice el atleta se transcribe en el teléfono con `SpeechRecognition` del navegador y se manda como texto.
- **OpenAI Realtime**: WebRTC, modelo `openaiModel` (de fábrica `gpt-4o-mini-realtime-preview`), voz Coral, transcripción con `whisper-1`.

También se puede escribir a Bía. El botón de cámara abre el escáner de comidas desde la charla.

Herramientas que el modelo puede llamar:

| Herramienta | Efecto |
| --- | --- |
| `usar_ejercicio` | Deja Entreno en el ejercicio nombrado, sin anotar una serie. Si no está, o hay varios, no cambia el de la pantalla. |
| `registrar_serie` | Anota la serie en la sesión abierta. Si el atleta nombra el ejercicio, la app lo busca en su lista y Entreno pasa a ese. Si no lo nombra, usa el de la pantalla. Si no está, o hay varios, no anota en otro. Reps de 1 a 100. Peso de 0 a 600; si no viene, usa el de la serie anterior de ese ejercicio. Peso corporal es 0 kg añadidos, no el de la báscula. `tipo` es trabajo si no dicen calentamiento. `rir` responde a cuántas repeticiones más podría haber hecho. Si faltan o no son un entero de 0 para arriba, guarda la serie y abre la pregunta. |
| `anotar_rpe` | No crea filas. Recibe la marca y el `rir`, u `omitir` si el atleta no sabe. La serie la elige `pendingRpe`, no el modelo. |
| `consultar_creatina` | Lee el registro real. Devuelve si hoy está tomada, los gramos, la racha (hoy sin toma no la corta), días en 7 y en 30, fase y porcentaje, la última toma y los días fallados de los seis anteriores. No anota ni borra. Bía la llama solo si preguntan, y contesta con una frase. |
| `registrar_creatina` | Marca la toma de hoy (5 g por defecto) o la deshace. Escribe en `supplements`. |
| `registrar_peso_corporal` | Anota el peso de la báscula en `bodyMetrics` (unidad activa, fecha opcional) y actualiza el perfil. Nunca va a recuerdos. |
| `gestionar_entrenamiento` | `iniciar` abre la sesión de hoy; `finalizar` la cierra y devuelve el resumen. |
| `consultar_entrenamientos` | Lee sesiones reales: hoy, ayer, anteayer, un grupo muscular o la más reciente. |
| `consultar_progreso_ejercicio` | PR de peso, reps y 1RM estimado, última sesión y tendencia de un ejercicio. |
| `consultar_comidas` | Diario de hoy, ayer, la semana (con promedios) o una fecha; lo consumido y lo que falta para la meta. |
| `registrar_comida` | Guarda una comida (`origen: 'voz'`) con plato, tipo, kcal y macros estimados. |
| `corregir_comida` | Cambia o borra una comida de hoy; sin id, la última. |
| `guardar_recuerdo` | Guarda una nota cualitativa en `agentMemory` (molestias, técnica, metas, horarios). No guarda series, peso corporal, creatina ni comidas: para eso están sus herramientas. |
| `listar_recuerdos` | Devuelve lo guardado. |
| `borrar_recuerdo` | Borra uno por id. |

Además de los recuerdos, el contexto de Bía incluye el perfil, la rutina semanal, los entrenos recientes, el peso corporal y las comidas del día.

El nombre lo resuelve la app: ignora mayúsculas y acentos, y acepta el singular si solo hay un ejercicio. Si el atleta añade el grupo muscular al final («aperturas de pecho», «copa de tríceps»), la app reconoce el ejercicio base siempre que lo sobrante sea únicamente un músculo; si empatan varios, Bía pregunta cuál. Nombrarlo, aunque todavía no haya serie, deja Entreno en ese ejercicio. Un acierto al anotar también lo cambia, aunque el atleta esté en Bía. Cero aciertos o varios no escriben nada y no crean el ejercicio. El peso, si no lo dice, sale de la última serie de ese ejercicio. Bía no pregunta el peso antes de la serie ni dice «lastre». Una segunda llamada igual, de Bía o de la pantalla, sobre la misma serie y el mismo ejercicio dentro de 8 segundos, no escribe otra fila ni abre otra marca. La pantalla lo dice en un aviso. Su criterio de fondo son cuatro pilares: dormir bien, comer bien, hacer ejercicio y no estresarse. Solo los usa si el atleta saca el tema o propone algo que los rompe. No los recita ni los pone por delante de anotar la serie. Durante el descanso Bía no habla por su cuenta, ni de creatina. Al cerrar una sesión con series, si hoy sigue sin toma, lo dice una sola vez junto al resumen. El micrófono se abre de uno en uno: un silencio no dispara dos aperturas, y si el teléfono lo rechaza varias veces seguidas, Bía lo suelta en vez de dejarlo en bucle. Si la pregunta está abierta y el atleta dice 0, cero o ninguna, la app lo anota y ese turno no se lo manda a Bía, para que no lea una nota interna. Pregunta el esfuerzo con las mismas palabras que la pantalla. No sugiere pesos ni cambia el descanso. Los turnos van en español, cortos, sin markdown y sin el razonamiento en inglés. El resumen de la sesión incluye el esfuerzo de cada serie.

**Reportar una respuesta.** La política de Play para IA generativa pide que el atleta pueda marcar una respuesta ofensiva o dañina sin salir de la app. Tocar una burbuja de Bía muestra «Reportar respuesta»; la hoja pide un motivo y un comentario opcional (`js/utils/report-sheet.js`). El reporte se guarda en `meta.aiReports` y la burbuja queda con borde discontinuo. Si `APP_INFO.supportEmail` (`js/app-info.js`) tiene un correo, se abre el correo del teléfono con el reporte ya escrito; si está vacío, solo se guarda.

Las claves se escriben en «Conexión y clave» y quedan en `meta.geminiApiKey` y `meta.openaiApiKey`. Sin la clave del proveedor activo no hay sesión. Si el módulo Bía y `biaAutoConectar` están activos y existe clave, iniciar o retomar un entreno (y volver a la app tras cambiar de ventana durante una sesión abierta) conecta Bía en silencio con el micrófono apagado (`ensureWorkoutAgent()` en `js/voice/fit-agent.js`) para que hable al terminar cada descanso desde cualquier pestaña; el icono del robot en Entreno enciende la punta de su antena en `--primary` (`.head-link.is-bia-online`) mientras está en línea, y al terminar o descartar el entreno Bía se desconecta automáticamente (esperando a acabar su frase si está hablando). La charla visible vive en `meta.fitChat`. Al cambiar de pestaña, si la sesión sigue abierta, solo se redibuja. Si se cortó, al reconectar se inyecta el historial una vez como contexto y Bía no lo repite. Nuevo chat (icono +) pide confirmación, borra solo esa charla y abre sesión limpia. Los recuerdos no se tocan.

## Interfaz

Tokens en `css/tokens.css`. Fondo `#0a0a0a`, texto `#ffffff`, amarillo `#ffe600`. Hay modo claro (`data-modo="claro"`, fondo `#edf0f5`) y acentos azul y rosado (`data-tema`); `meta[name="theme-color"]` sigue al modo efectivo (`#07080a` o `#edf0f5`). El anillo y las barras de Comidas usan verde (`#10B981`), fuera de la paleta de acento. La tipografía de títulos, métricas héroe, etiquetas y botones primarios usa la familia local **Fit Display** (`FitDisplay-*.woff2`, pesos reales con `font-synthesis: none`); el cuerpo, listas y chat usan la fuente de interfaz del sistema (`--font`), y el cronómetro de sesión la monoespaciada (`--font-mono`).

La isla de navegación sustituye una barra de borde a borde. El `viewport` permite pellizco para accesibilidad (WCAG 1.4.4) y los controles usan `touch-action: manipulation` para evitar zoom accidental por doble toque. `html` y `body` no encadenan el scroll; las listas de la hoja y la de recuerdos de Bía sí se desplazan, con `overscroll-behavior: contain`.

## Publicación

Cada push a `main` dispara `.github/workflows/deploy.yml`. En GitHub, Settings → Pages tiene como fuente **GitHub Actions**: ese workflow es lo único que publica. Si se vuelve a «Deploy from a branch», GitHub publica además el repositorio entero sin pasar por las pruebas. Primero corre las pruebas de `tests/` con Node; si fallan, no se publica. Después copia solo la app a `_site/` (`index.html`, `manifest.webmanifest`, `sw.js`, `.nojekyll`, `css/`, `js/`, `fonts/`, `icons/`) y publica eso en GitHub Pages. No se publican los documentos, `rpe-test.html` ni las carpetas de agentes. Un archivo nuevo en la raíz se añade a esa lista; uno dentro de esas carpetas ya va incluido (y siempre se añade a `ASSETS` de `sw.js`).

Para Play Store se usa **Capacitor** sobre la PWA actual (`capacitor.config.json`, `appId: "com.danieth.bia"`, cuenta personal Danieth). `scripts/prepare-web.mjs` copia solo los archivos de la app web (idéntico a `deploy.yml`) a `www/` (ignorado en git) y `npm run cap:sync` los sincroniza en `android/` junto a los plugins `@capacitor/local-notifications`, `@capacitor/app` y los puentes nativos propios `RestAlarmPlugin` (alarma de descanso compatible con «No molestar») y `OneShotSpeechPlugin` (dictado puntual de una sola frase con hasta 5 hipótesis para elegir ejercicios por voz sin clave IA). `js/utils/native.js` y `js/utils/voice-input.js` usan `window.Capacitor?.Plugins` sin paso de compilación ni bundler, manteniendo intacta la PWA pura en GitHub Pages. La voz en directo de Bía usa audio PCM16 continuo a 16 kHz (`js/voice/pcm-recorder.js` + `inputAudioTranscription` en Gemini Live, y WebRTC en OpenAI Realtime), sin `SpeechRecognizer` ni pitidos del sistema.

`sw.js` va a la red primero y solo usa la copia local si no hay conexión. Al publicar se sube `VERSION`. Ese cambio de nombre de caché hace que el teléfono suelte la anterior. Para verlo: esperar a que Pages termine, cerrar la app desde las recientes y abrirla de nuevo. No se borran los datos del sitio para forzar la actualización: ahí están los entrenos.

## Qué no se rompe

- No se vacía IndexedDB ni se pide al atleta que borre los datos del sitio para probar un cambio.
- No se sube `DB_VERSION` si no cambia el esquema.
- No se duplica un ejercicio que ya existe con el mismo nombre. El historial pertenece al id, no al texto.
- Los pesos en base están en kg; la unidad de pantalla convierte al mostrar y al escribir.
- No se mezclan el 1RM estimado y el ajustado en la misma curva.
- No se marca «falta esfuerzo» en una serie vieja que no tiene tipo.
- No se muestra `part.text` de Bía ni se manda configuración de pensamiento.
- No se deja que el bloqueo del tirón de recarga cancele el dedo que sube una lista.
- La capa de vistas no abre IndexedDB. El acceso pasa por `js/db.js`.
- No se guarda la foto de una comida: solo los números y los alimentos.
- Las claves de IA no se escriben en el código ni en el repositorio.
- Un archivo nuevo de la app se añade a `ASSETS` en `sw.js`, y cada publicación sube `VERSION`.
- Este archivo se actualiza cuando cambia lo que está escrito arriba.

## Deuda técnica

Medida el 15 de noviembre de 2026 contra las reglas de `AGENTS.md`. No se añade deuda nueva; al tocar una de estas zonas, se corrige y se borra la fila. La deuda visual está en `DESIGN.md` → «Deuda conocida».

**Capas**

Las vistas no abren IndexedDB, ningún servicio toca el DOM y ninguna utilidad pura depende de `store.js`, vistas o servicios; `tests/rules.test.js` lo comprueba en cada `npm test` sin excepciones.

Resuelto en la `v249`: `weightUnit()` pasó a `js/store.js` y `js/utils/units.js` quedó 100 % pura (sin importar `store.js`); se eliminó la única excepción de capas que admitía `tests/rules.test.js`. Además se extrajo el catálogo/CRUD de ejercicios a `js/services/exercises.js`, la geometría SVG del mapa a `js/utils/anatomy-svg.js`, la pestaña de peso corporal a `js/views/progress/body-tab.js` y el cierre/descarte de Entreno a `js/views/workout/finish.js`: ningún módulo JS supera ya el umbral de ~600 líneas.

Resuelto en la `v216`: `units.js` ya no importa `dom.js` (`fmtNum` vive en `units.js` y `dom.js` lo reexporta) y el conmutador kg / lb (`unitSegHtml`) pasó a `utils/components.js`. La línea «grupo · músculos» sale solo de `muscleLineHtml()` en `components.js`: Entreno, la lista de ejercicios y Progreso la comparten (antes Progreso tenía su copia y no recibió el arreglo de una sola línea).

Resuelto en la `v188`: `js/services/agent.js` (1 660 líneas) se partió en `js/services/bia/` (configuración, memoria, texto, declaraciones de herramientas, herramientas, contexto e instrucciones) y la sesión de voz `FitAgent` pasó a `js/voice/fit-agent.js`, fuera de los servicios. En la `v200` `views/agent.js` (718 líneas) se partió en la pantalla (319) y `js/views/agent/`, y `utils/agent-panels.js` (673) en `memories-panel.js`, `connection-panel.js` y la hoja común `agent-sheet.js`; las tarjetas de herramientas son una tabla y los modelos de OpenAI viven en `bia/config.js`. De paso: «Registrar serie 1» abre Entreno con ese ejercicio (antes escribía un campo que nadie leía), se borró un oyente de «change-key» que nunca se activaba y el recuerdo deshecho se apaga con una clase, no con estilo en el JS. En la `v199` `services/meals.js` (740 líneas) se partió en diario (`meals.js`), cálculos (`nutrition.js`), catálogo con lector local (`food-catalog.js`) e IA (`meal-ai.js`), con pruebas; el lector local se comparó con el viejo y da lo mismo. De paso: «anteayer» ya no se lee como «ayer», una clave de Gemini inválida deja de probar los otros modelos y la descripción escrita también usa el proveedor de respaldo antes del catálogo local. En la `v198` `workout.js` (854 líneas) se partió en la pantalla (488) y `js/views/workout/` (estado, plantillas y reloj); las reglas sin DOM pasaron a `services/session-plan.js` con pruebas. De paso: al acabar el descanso de una rutina ya se pasa de verdad al siguiente ejercicio (antes el repintado volvía al anterior), el aviso de ejercicio creado ya no se acumula con cada repintado y se quitaron los emojis. En la `v197` `picker.js` (849 líneas) se partió en hoja, buscador (`picker-find.js`) y alta de ejercicio (`picker-creator.js`); la regla del grupo muscular pasó a `services/muscle-groups.js` y la búsqueda sin tildes a `utils/text-match.js`, las dos con pruebas; su arrastre propio se borró y usa `sheet-drag.js` (mismos umbrales que las demás hojas). En la `v195` `fit-agent.js` (777 líneas) se partió en un archivo por proveedor (`gemini-live.js`, `openai-realtime.js`) y la cola de audio (`pcm-player.js`); de paso, las respuestas de Bía con OpenAI ya se escriben en el chat (antes solo se oían). Las importaciones dinámicas de `meals.js` desaparecieron: ya no hay ciclo entre comidas y la asistente.

Resuelto en la `v187`: «Borrar todo» pasa por `clearAllData()` del servicio de respaldo; compartir o descargar el respaldo vive en `js/utils/backup-export.js`; los paneles Recuerdos y Conexión salieron de la vista de Bía a `js/utils/agent-panels.js` (Ajustes ya no importa otra vista); el servicio de Bía avisa a Entreno con `js/utils/events.js` en vez de `document`; la compresión de fotos vive en `js/utils/image.js`. De paso se corrigió que guardar la conexión desde Ajustes dibujaba el chat de Bía dentro de Ajustes.

**Tamaño y responsabilidades**

Sin archivos JS por encima de ~600 líneas tras la división de `workouts.js`, `anatomy-sheet.js`, `progress.js` y `workout.js` en la `v249`.

**Antes de Play Store**

Resuelto en la `v189`: perfil, rutina y metas de fábrica ya no traen datos del autor; el plato de demostración desapareció; las claves de IA no viajan en el respaldo; el deploy publica solo la app.

Resuelto en la `v241`: política de privacidad definitiva para el modelo sin servidor (4A, edad mínima 16 años, Danieth / Venezuela) en `docs/politica-privacidad.md` y publicada como `privacidad.html`; `APP_INFO` configurado (`danieth.contact@gmail.com` y `https://danieth-dev.github.io/Brother-Fit/privacidad.html`) y enlazado en Ajustes.

Resuelto en la `v250` (Fase 1 Play Store): `APP_INFO` incluye `appId: "com.danieth.bia"` y el eslogan oficial; la pantalla de clave de Bía (`key-setup.js`) tiene botón volver, scroll propio, «Seguir sin IA», aclaración BYOK opcional y aviso no médico; Inicio y Comidas priorizan el registro manual cuando no hay clave de IA; Ajustes oculta «Instalar» en modo app instalada/nativa y muestra pie de marca + aviso no médico; `docs/politica-privacidad.md` y `privacidad.html` incluyen exportación/importación CSV.

Resuelto en la `v251`–`v252` (Fase 2 Play Store): proyecto Android nativo con Capacitor (`com.danieth.bia`, `capacitor.config.json`, `scripts/prepare-web.mjs`, `android/`), puente nativo `js/utils/native.js` y plugin `RestAlarm` (`CATEGORY_ALARM` + `USAGE_ALARM` + `VISIBILITY_PUBLIC` + ícono `ic_stat_bia`) para que el descanso suene y vibre con pantalla bloqueada o en otra app incluso con «No molestar» activo (en primer plano omite banner duplicado y no pisa la voz de Bía si está conectada), recordatorios de agua nativos, botón «Atrás» cerrando hojas abiertas, permisos de `AndroidManifest.xml` alineados con privacidad (sin `USE_EXACT_ALARM`), fondo WebView OLED `#0A0A0A` e íconos adaptativos + splash propios. Para `v1.1` queda planeado un *Foreground Service* opcional para mantener viva la voz de Bía IA en segundo plano/bolsillo.

Pendiente (Fase 3 — Lanzamiento Play Console):

- **Compilación y prueba en Android real:** instalar/configurar Android SDK (o Android Studio), compilar `.aab` firmado con Play App Signing y verificar en dispositivo/emulador (modo avión, descanso con pantalla bloqueada, botón Atrás, voz y cámara).
- **Play Console y Prueba Cerrada:** cuenta personal exige prueba cerrada con mínimo 12 testers durante 14 días; completar Data Safety, Apps de salud, clasificación 16+, capturas, gráfico destacado (`1024×500`) y ficha honesta.
- **Modelo de la IA a futuro:** la v1 sale sin servidor (clave BYOK opcional, 4A). Si más adelante se ofrece IA incluida con suscripción (4B), habrá que crear backend, cobro vía Play Billing y actualizar la política de privacidad.
- Pruebas: la lógica pura y reglas de código tienen 135 pruebas en `tests/` (Node, corren en CI antes de publicar) y la de base de datos, 37 en `rpe-test.html` (navegador, a mano), incluidas la ida y vuelta del respaldo, el archivo dañado y borrar todo. Faltan pruebas automatizadas de interfaz.

## Mapa de archivos

| Ruta | Papel |
| --- | --- |
| `docs/politica-privacidad.md` | Política de privacidad vigente y anexo para el formulario de seguridad de los datos de Play. |
| `privacidad.html` | Página pública de la política de privacidad (publicada en GitHub Pages y cacheada en `sw.js`). |
| `AGENTS.md` | Reglas de arquitectura, patrones, calidad y documentación para personas y agentes. `CLAUDE.md` lo importa. |
| `DESIGN.md` | Sistema visual: tokens, tipografía, componentes, reglas y deuda de diseño. |
| `PRODUCT.md` | Público, propósito y principios de producto. |
| `index.html` | Cascarón, isla y arranque del módulo. |
| `manifest.webmanifest` | Instalación como app. |
| `sw.js` | Caché y versión publicada. |
| `css/tokens.css` | Color, tipo y fuente. |
| `css/base.css` | Página, foco, scroll. |
| `css/components/01-…14-…css` | Componentes por familia y pantalla; `index.html` los carga en orden y ese orden es la cascada. Detalle en `DESIGN.md` → Componentes. |
| `js/main.js` | Arranque. |
| `js/db.js` | IndexedDB. |
| `js/store.js` | Ajustes en memoria. |
| `js/router.js` | Rutas. |
| `js/services/exercises.js` | Catálogo, normalización, búsqueda por nombre y CRUD de ejercicios. |
| `js/services/workouts.js` | Sesiones, series, descanso, planes con rotación, PR y 1RM ajustado (reexporta el catálogo de `exercises.js`). |
| `js/services/effort.js` | Tipo de serie, pregunta de esfuerzo y marcas. |
| `js/services/seed.js` | Catálogo base de 90 ejercicios (gimnasio y casa) que no pisa lo ya creado. |
| `js/services/anatomy-catalog.js` | Fichas anatómicas de los 90 ejercicios del catálogo (`ANATOMY`). |
| `js/services/exercise-aliases.js` | Sinónimos populares de gimnasio y casa para el buscador y la voz de Bía. |
| `js/services/body.js` | Peso corporal. |
| `js/services/creatine.js` | Tomas y saturación. |
| `js/services/backup.js` | Exportar e importar. |
| `js/services/bia/config.js` | Proveedor de IA, claves y modelo (`getAgentConfig`, `setAgentConfig`). |
| `js/services/bia/memory.js` | Recuerdos, perfil y rutina semanal. |
| `js/services/bia/text.js` | Qué se muestra de lo que dice Bía y qué cuenta como turno del atleta. |
| `js/services/bia/tool-declarations.js` | Herramientas que el modelo puede pedir (solo datos). |
| `js/services/bia/tools.js` | `executeToolCall`: ejecuta cada herramienta contra los datos reales. |
| `js/services/bia/context.js` | Entrenos recientes, historial consultado y peso corporal para el contexto. |
| `js/services/bia/prompt.js` | `buildSystemInstruction`: personaje, reglas y contexto. |
| `js/voice/fit-agent.js` | Sesión de voz en el navegador (`FitAgent`, `getActiveAgent`): estado de la charla, micrófono (`SpeechRecognition`), avisos del entreno y herramientas. Elige el proveedor. |
| `js/voice/gemini-live.js` | Conexión con Gemini Live por WebSocket (voz Aoede): traduce su protocolo a los eventos de `FitAgent`. |
| `js/voice/openai-realtime.js` | Conexión con OpenAI Realtime por WebRTC (voz Coral): sesión temporal, canal de datos y herramientas. |
| `js/voice/pcm-player.js` | Cola de audio PCM16 a 24 kHz para las respuestas de Gemini. |
| `js/services/meals.js` | Diario de comidas: guardar, leer, resumir el día y lo que Bía consulta de las comidas. |
| `js/services/nutrition.js` | Cálculos puros: metas por objetivo, alimentos por 100 g, totales, porcentajes y nombre del plato. |
| `js/services/food-catalog.js` | Catálogo local de alimentos y lector de descripciones sin IA (`parseMealTextLocally`). |
| `js/services/meal-ai.js` | Análisis de comidas por foto o texto con Gemini u OpenAI: prompt, modelos, proveedor de respaldo y lectura de la respuesta. |
| `js/services/fit-chat.js` | Charla visible de Bía en `meta.fitChat`. |
| `js/services/water-reminders.js` | Recordatorios locales de agua tras la creatina. |
| `js/services/weekly-volume.js` | Series efectivas semanales (RIR 0–3) por grupo muscular (directas e indirectas ×0,5) y adherencia de 6 semanas. |
| `js/views/*.js` | Una pantalla por archivo: home, workout, history, progress, creatine, meals, agent, settings, appearance. |
| `js/views/agent/` | Partes de la pantalla Bía: alta de la clave (`key-setup.js`), plantilla (`chat-markup.js`), lista de mensajes y reportes (`messages.js`) y tarjetas de herramientas (`chat-cards.js`). |
| `js/views/workout/` | Partes de la pantalla Entreno que solo usa `workout.js`: estado entre repintados (`session.js`), plantillas (`markup.js`), reloj de la sesión y fin del descanso (`rest.js`), cronómetro por tiempo (`stopwatch.js`) y cierre/descarte (`finish.js`). |
| `js/services/timed.js` | Ejercicios por tiempo: cuáles son, leer y escribir «0:45», el esfuerzo en segundos y la serie leída como medida. Puras, con pruebas. |
| `js/services/bodyweight.js` | Ejercicios de peso corporal: cuáles son, carga estimada, peso corporal de una fecha, resumen de sesión en reps y la carga en palabras. Puras, con pruebas. |
| `js/services/bodyweight-progress.js` | Progreso de un ejercicio de peso corporal: sesiones en reps y carga estimada con el peso corporal de cada fecha. |
| `js/views/progress/` | Partes de Progreso que solo usa `progress.js`: chip de tendencia (`trend.js`), franja «Tu habitual» (`habitual-strip.js`), progreso de peso corporal (`bodyweight.js`), pestaña de peso corporal (`body-tab.js`) y vista semanal (`weekly.js`). |
| `js/services/habitual.js` | «Lo habitual» de un ejercicio: mejor serie de trabajo por sesión, mediana de las últimas 4 y el aviso de bajada de más de un 10 %. Puras, con pruebas. |
| `js/services/session-plan.js` | Reglas puras del entreno en curso: descanso automático, título de una sesión, orden de la lista y siguiente paso de la rutina. |
| `js/utils/meal-scanner.js` | Hoja de foto → resultado, edición de gramos y guardado de una comida. |
| `js/utils/picker.js` | Hoja de las listas: la arma, la abre, la cierra y la llena. Cierra arrastrando con `sheet-drag.js`, como las demás hojas. |
| `js/utils/picker-find.js` | Buscador de la hoja de ejercicios: grupos, búsqueda sin tildes, orden por coincidencia y fila «Crear …». |
| `js/utils/picker-creator.js` | Alta de ejercicio dentro de la hoja. |
| `js/utils/text-match.js` | Búsqueda sin tildes y resaltado (pura). |
| `js/services/muscle-groups.js` | `inferMuscleGroup`: adivina el grupo de un ejercicio nuevo por su nombre. |
| `js/utils/sheet-drag.js` | Arrastrar hacia abajo para cerrar las hojas. |
| `js/utils/seg-swipe.js` | Controles `.seg` que se pulsan o arrastran. |
| `js/utils/units.js` | Conversión kg / lb. |
| `js/utils/dom.js`, `dates.js`, `icons.js`, `components.js` | Eventos, avisos, fechas, iconos SVG y piezas de interfaz compartidas. |
| `js/app-info.js` | Datos públicos del editor: correo de soporte y URL de la política de privacidad. |
| `js/services/bia/reports.js` | Reportes de respuestas de Bía (`meta.aiReports`) y el correo para enviarlos. |
| `js/utils/report-sheet.js` | Hoja para reportar una respuesta: motivo y comentario. |
| `js/utils/backup-nudge.js` | Aviso «Asegura tus PRs». |
| `js/utils/backup-export.js` | Compartir o descargar el respaldo y marcar `lastBackup`. |
| `js/utils/memories-panel.js` | Panel Recuerdos de Bía (perfil, rutina, notas con «Deshacer»); se abre desde Bía y desde Ajustes. |
| `js/utils/connection-panel.js` | Panel Conexión y clave (proveedor, modelo, claves, desconectar); se abre desde Bía, Ajustes y Recuerdos. |
| `js/utils/agent-sheet.js` | Hoja común de los paneles de Bía: abrir, cerrar, fondo y arrastre. |
| `js/utils/events.js` | Avisos entre capas (`EVENTS.EXERCISE_SELECTED`, `EVENTS.SET_LOGGED`) sin tocar el DOM. |
| `js/utils/image.js` | Comprimir la foto de una comida antes de analizarla. |
| `js/utils/exercise-editor.js` | Ficha para corregir o eliminar un ejercicio del atleta. |
| `js/utils/calendar.js` | Hoja del día. |
| `js/utils/time-sheet.js` | Hoja de la hora. Los minutos van de 5 en 5. |
| `js/utils/confirm-sheet.js` | Hoja de confirmación antes de borrar o acciones fuertes. |
| `js/utils/rest-pill.js` | Cápsula del descanso sobre la isla: cuenta atrás, barra y la acción de la rutina que le pasa Entreno (`setRestControls`). |
| `js/utils/rest-sheet.js` | Hoja del descanso: −15 s, +30 s, la acción de la rutina y «Saltar descanso». |
| `js/utils/chart.js` | Gráfica SVG; opcionalmente una línea de referencia (`ref`) y el último punto hueco (`openLast`). |
| `js/utils/anatomy-svg.js` | Geometría SVG (siluetas y zonas de vistas frontal, perfil y posterior) y etiquetas del mapa anatómico. |
| `js/utils/anatomy-sheet.js` | Hoja inferior del mapa anatómico: interacción, encuadre unificado, zoom y giro. |
| `js/utils/native.js` | Puente opcional para Capacitor (Android): notificaciones locales de descanso/agua y botón «Atrás». En web no hace nada. |
| `js/utils/clock.js` | Reloj único. Las pruebas pueden adelantarlo. |
| `js/utils/set-line.js` | Botones de esfuerzo en la serie ya hecha. |
| `capacitor.config.json` | Configuración de Capacitor (`com.danieth.bia`, `webDir: "www"`, `androidScheme: "https"`). |
| `scripts/prepare-web.mjs` | Copia solo los archivos de la app web a `www/` antes de `cap sync`. |
| `android/` | Proyecto Android nativo de Capacitor (permisos, `MainActivity`, íconos adaptativos y splash OLED). |
| `rpe-test.html` | Casos del esfuerzo, las herramientas de Bía y el respaldo sobre una base temporal. |
| `tests/*.test.js` | Pruebas de lógica pura con `node:test`. `npm test`. |
| `tests/rules.test.js` | Reglas de `AGENTS.md` comprobadas leyendo el código: capas, estilo, publicación y piezas únicas. |
| `package.json` | Pruebas con Node (`npm test`) y scripts de empaquetado Android con Capacitor (`cap:web`, `cap:sync`, `cap:open`). No se publica en GitHub Pages. |
| `fonts/FitDisplay-*.woff2` | Familia Fit Display (Display, Condensed y Upright). Licencia en `fonts/OFL.txt`. |
