# Bía — reglas para trabajar en este repositorio

Estas reglas valen para cualquier persona o agente (Claude Code, Codex, Cursor, Gemini) que cambie el proyecto. `CLAUDE.md` importa este archivo.

Bía es una PWA local-first (HTML, CSS y JS puro, sin build) empaquetada para Android con Capacitor para registrar entrenos, creatina, peso corporal y comidas, con una asistente de voz llamada también Bía. **Objetivo: publicarla en Google Play Store.** Cada decisión se mide contra calidad de producto, privacidad y usuarios que no son el autor.

## Documentos fuente de verdad

| Archivo | Qué describe | Cuándo se actualiza |
| --- | --- | --- |
| `SISTEMA.md` | Pantallas, datos, reglas de negocio, la asistente, publicación. | Cambia una pantalla, ruta, tabla, campo, clave de `meta`, regla de negocio, herramienta de Bía o forma de publicar. |
| `DESIGN.md` | Sistema visual: tokens, tipografía, componentes, reglas y deuda. | Cambia un token, componente, modo, acento, icono, fuente o aspecto visual. |
| `PRODUCT.md` | Público, propósito y principios de producto. | Cambia el público, posicionamiento o un principio. |
| `README.md` | Cómo correrla y publicarla, en corto. | Cambia instalación, pruebas o publicación. |
| `docs/politica-privacidad.md` | Qué datos se guardan, qué sale del teléfono, permisos y borrado. | Cambia persistencia, datos enviados a IA (contexto, fotos, voz), permisos o proveedores. |
| `docs/evidencia-anatomia.md` | Respaldo científico (EMG/RM/biomecánica) de los 90 ejercicios. | Cambia una ficha anatómica, énfasis, estabilizador o evidencia científica. |

**La documentación se actualiza en el mismo commit que el código.** Haz lectura dirigida de `SISTEMA.md` (lógica) y `DESIGN.md` (interfaz): busca por encabezado o sección solo la parte afectada; evita cargar los ~106 KB completos salvo en cambios transversales.

## Comandos e ignorar

- **Pruebas rápidas:** `npm test` (suite pura completa) o `node --test tests/<archivo>.test.js` (prueba puntual).
- **Capacitor / Android:** `npm run cap:sync` regenera `www/` y sincroniza `android/` (solo tareas nativas o de empaquetado).
- **Ignorar por defecto en búsquedas y lecturas:** `www/` (copia generada, nunca editar a mano), `android/`, `.gradle/`, `build/`, `node_modules/` y `.agents/skills/impeccable/scripts/`, salvo cuando la tarea sea explícitamente nativa/Capacitor o ejecute `impeccable`.

## Skills del proyecto (cargar bajo demanda)

- `bia-anatomy`: catálogo `BASE`, fichas musculares, zonas SVG y hoja de anatomía.
- `bia-motion`: transiciones, micro-interacciones, 60 fps y `prefers-reduced-motion`.
- `bia-release`: checklist de cierre, caché (`ASSETS`, `VERSION`, `deploy.yml`) y push a `main`.
- `bia-play-store`: Play Console, privacidad, permisos Android y empaquetado.
- `impeccable`: **solo** para rediseños, pantallas nuevas o auditorías visuales explícitas (no para ajustes CSS menores ni copy).

## Arquitectura

```
index.html → js/main.js → js/router.js (hash → vista)
  js/views/*      pantallas (dibujan y escuchan)
  js/utils/*      piezas de UI (DOM + servicios) y utilidades puras (dates, clock, units, events, text-match)
  js/voice/*      adaptador de voz/WebRTC/WS (usa services/bia/; los servicios nunca lo importan)
  js/services/*   reglas de negocio, cálculos y llamadas a la IA (services/bia/*: asistente)
  js/db.js        ÚNICO módulo que conoce IndexedDB
  js/store.js     ajustes en memoria y su persistencia
  landing/        landing pública independiente (index.html, landing.css, bia-preview.css, landing.js; no entra a www/ ni sw.js)
```

Dependencias en un solo sentido: **vistas → interfaz y voz → servicios → db** (utilidades puras desde cualquier capa). Validadas por `tests/rules.test.js`:

- Una vista no importa `db.js` ni otra vista (compartido → `js/utils/`; subpartes de una pantalla → `js/views/<pantalla>/`).
- Un servicio no toca el DOM ni llama vistas; notifica a la interfaz con `emit(EVENTS.X, detalle)` (`js/utils/events.js`) y lanza `Error` con mensaje para el atleta.
- Claves y proveedor de IA se leen con `getAgentConfig()` (`js/services/bia/config.js`); solo servicios del dominio o voz llaman a la IA.

## Patrones

- **Vista:** `export async function render(el, params)`, `delegate(el, { accion })` sobre `data-action` y `esc()` en todo texto dinámico.
- **Hojas y paneles:** en `document.body` fuera de `#app`, se cierran al cambiar de ruta y usan `sheet-drag.js`. Confirmaciones con `confirm-sheet.js`. Paneles compartidos reciben `{ onChange }`, nunca llaman al `render` de otra vista.
- **Controles:** `<select>`, fechas y horas usan `picker.js`, `calendar.js` y `time-sheet.js` manteniendo el control real en el formulario.
- **Datos:** pesos en kg en BD (`units.js` convierte a lb solo en pantalla); fechas `YYYY-MM-DD` (`dates.js`); hora desde `clock.js` (`now()`).
- **Base de datos:** escrituras multi-tabla en una sola transacción `db.mutate()`. Tabla o índice nuevo = subir `DB_VERSION` y añadir `if (old < N)` en `migrate()`; nunca por otra razón.
- **Avisos:** `toast(msg, { tone })`, mensajes en español y sin jerga. Excepciones vigentes en `SISTEMA.md` → «Deuda técnica» (no añadir nuevas).

## Calidad de código y estilo

- Funciones cortas con un solo trabajo (archivos > ~600 líneas = señal para dividir); datos, campos y textos en español; sin código muerto, `console.log`, constantes mágicas ni datos personales del autor; sin claves/URLs privadas ni dependencias/build nuevos sin acuerdo.
- **Anatomía y catálogo:** en todo texto visible o respuesta/prompt de Bía usar siempre nombres anatómicos reales (nunca jerga como «pecho alto» o «espalda media»; porciones van como énfasis solo con respaldo científico) y equipo explícito en el nombre cuando varíe (`con barra`, `con mancuernas`, `en polea`, `en máquina`, `sin peso`). Reglas completas en `bia-anatomy`.
- **Estilo (`DESIGN.md`, validado por `tests/rules.test.js`):** todo color, radio, tipografía y sombra sale de `css/tokens.css` (sin hex, `rgba()` del acento ni colores en JS); sin `style="…"` salvo variables CSS (`--pct`); mostrar/ocultar con `hidden`, no `style.display`; sin `!important` nuevos; Fit Display solo en títulos, métricas héroe, etiquetas de sección y `.btn-primary` con `font-synthesis: none` y pesos reales; `tabular-nums`; objetivos táctiles ≥ 44 px; reutilizar `css/components/` (archivos nuevos en `index.html` y `ASSETS` de `sw.js`).

## Publicación, nativo y migración

- **Publicar:** seguir la skill `bia-release`. Archivo nuevo → `ASSETS` de `sw.js` (y `.github/workflows/deploy.yml` si es de raíz); subir `VERSION` en `sw.js`, `SISTEMA.md` y `DESIGN.md`; push a `main` publica en GitHub Pages.
- **Nativo y arquitectura:** Capacitor ya está integrado en Android (`@capacitor/core`, `@capacitor/android`, `@capacitor/app`, `@capacitor/local-notifications`). **Avisar al usuario antes de actuar** si un cambio requiere: (1) añadir nuevos plugins o permisos nativos de Android, o (2) migrar a build/framework (`Vite` + `Svelte 5`/`Preact`, conservando `services/`, `db.js`, `voice/` y `tokens.css`) cuando `innerHTML` y la sincronización manual del DOM empiecen a frenar una vista.

## Lo que no se rompe

- No vaciar IndexedDB ni pedir borrar datos del sitio para probar.
- No renombrar identificadores internos: base `brother-fit`, respaldo `brother-ft`, prefijo de caché `brother-ft-`, claves `brother_fit_*`.
- No duplicar ejercicios existentes: el historial pertenece al `id`.
- La pulsación larga nunca abre el menú del navegador (`.cursor/rules/no-browser-link-menu.mdc`).
- Las fotos de comida nunca se guardan.
- No añadir trailers `Co-authored-by` ni atribución de IA en los mensajes de commit (aplicado por `.githooks/commit-msg`).

## Probar y verificar

Servidor local: `python -m http.server 8123` en la raíz (`http://localhost:8123`; con base vacía carga `fixtures/`).

- **Lógica pura y reglas (siempre):** `npm test` (o `node --test tests/<archivo>.test.js` durante el desarrollo). Toda regla nueva o fix en función pura lleva prueba en `tests/`. **Un error se corrige una sola vez:** si un fallo es detectable leyendo archivos, añadir regla en `tests/rules.test.js` (y documentar excepciones en `SISTEMA.md` → «Deuda técnica»).
- **IndexedDB en navegador (condicional):** abrir `http://localhost:8123/rpe-test.html` **solo** si el cambio toca `js/db.js`, migraciones, servicios con IndexedDB, respaldo, esfuerzo o herramientas de Bía que persisten datos.
- **Revisión visual (condicional):** comprobar en navegador a 360 y 390 px (oscuro/claro y acentos, con captura) en cada pantalla afectada **solo** en pantallas nuevas, cambios de layout o componentes compartidos, cambios de tokens/temas o a petición explícita. Para ajustes CSS menores o copy, basta validar tokens y `npm test`.
- **Landing (`landing/`):** `npm test` no cubre la landing. Antes de hacer `git push` de cambios en `landing/`, verificar en `http://localhost:8123/landing/` (sin bucles de `ResizeObserver` ni solapamiento con Dynamic Island).
