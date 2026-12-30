---
name: Bía
description: Sistema visual de Bía. Negro OLED y amarillo eléctrico, una sola mano, números grandes, cero ruido.
colors:
  bg: "#0A0A0A"
  surface: "#1E1E1E"
  surface-2: "#262626"
  surface-elevated: "#2F2F2F"
  line: "#2A2A2A"
  line-strong: "#3D3D3D"
  line-accent: "rgba(255, 230, 0, 0.28)"
  text: "#FFFFFF"
  muted: "#A1A1A1"
  text-dim: "#71717A"
  primary: "#FFE600"
  primary-hover: "#F5DC00"
  primary-active: "#D6C000"
  primary-ink: "#07080A"
  yellow-dim: "rgba(255, 230, 0, 0.12)"
  green: "#10B981"
  green-ink: "#022C22"
  red: "#F43F5E"
  blue: "#38BDF8"
  orange: "#FB923C"
  purple: "#C084FC"
typography:
  display:
    fontFamily: '"Fit Display", ui-rounded, "SF Pro Rounded", system-ui, sans-serif'
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  headline:
    fontFamily: '"Fit Display", ui-rounded, "SF Pro Rounded", system-ui, sans-serif'
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.015em"
  body:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
  label:
    fontFamily: '"Fit Display Condensed", "Fit Display", system-ui, sans-serif'
    fontSize: "0.75rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.08em"
  button:
    fontFamily: '"Fit Display Upright", "Fit Display", system-ui, sans-serif'
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0"
  numeric:
    fontFamily: '"Fit Display", ui-rounded, "SF Pro Rounded", system-ui, sans-serif'
    fontSize: "2.75rem"
    fontWeight: 900
    lineHeight: 1
    letterSpacing: "-0.02em"
rounded:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  base: "16px"
  lg: "20px"
  xl: "24px"
  2xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-ink}"
    rounded: "{rounded.md}"
    padding: "0 22px"
    height: "52px"
  button-secondary:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "0 22px"
    height: "52px"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    rounded: "{rounded.md}"
    height: "52px"
  button-danger:
    backgroundColor: "transparent"
    textColor: "{colors.red}"
    rounded: "{rounded.md}"
    height: "52px"
  field:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.text}"
    rounded: "{rounded.sm}"
    padding: "0 14px"
    height: "48px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.xl}"
    padding: "20px"
  row:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.xl}"
    padding: "18px 20px"
  sheet:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.xl} {rounded.xl} 0 0"
    padding: "8px 16px 16px"
  tabbar-island:
    backgroundColor: "{colors.surface-elevated}"
    rounded: "28px"
    padding: "6px"
  toast:
    backgroundColor: "{colors.surface-elevated}"
    textColor: "{colors.text}"
    rounded: "{rounded.full}"
    padding: "10px 16px 10px 12px"
---

# Bía — sistema visual

Este documento es la fuente de verdad del diseño de Bía. Lo leen las personas y los agentes (la skill `impeccable` lo carga junto con `PRODUCT.md`) antes de tocar cualquier pantalla. Si el CSS y este archivo no coinciden, uno de los dos está mal: se corrige en el mismo cambio.

Fuente de los valores: `css/tokens.css` (tokens), `css/base.css` (página, tipografía base e iconos) y `css/components/01-controles.css` a `css/components/14-comidas.css` (componentes, cargados en ese orden desde `index.html`). El frontmatter de arriba usa el formato de `DESIGN.md` que entiende la skill; los valores son los del **modo oscuro con acento amarillo**, que es el de fábrica.

Última revisión: 30 de diciembre de 2026 (caché `v257`).

## 1. Idea

Bía se usa en el gimnasio, entre series, con una mano sudada y poco tiempo. El diseño responde a eso:

- **Negro OLED y un solo color de acción.** El fondo casi negro ahorra batería y no deslumbra bajo luces de sala. El amarillo eléctrico marca lo único que hay que tocar.
- **Los números mandan.** Peso, reps, descanso y racha se leen a un brazo de distancia: grandes, en cifras tabulares, sin decoración alrededor.
- **Plano y técnico.** Inspiración: discos calibrados, maquinaria negra mate, marcas de precisión. Sin degradados de color, sin brillos, sin emojis.
- **Táctil antes que bonito.** Ningún control interactivo baja de 44 px; los principales tienen 48–52 px.

Modo de la skill: **Operate**. La app es una herramienta; la marca vive en los detalles precisos, no en la decoración.

## 2. Color

Todo color sale de un token de `css/tokens.css`. Un componente nunca escribe un hex ni un `rgba()` del acento: usa `var(--primary)`, `var(--yellow-dim)`, `var(--line-accent)`, etc. Así los modos y acentos funcionan sin tocar el componente.

### Modo oscuro (de fábrica)

| Token | Valor | Uso |
| --- | --- | --- |
| `--bg` | `#0a0a0a` | Lienzo de la página. |
| `--surface` | `#1e1e1e` | Tarjetas, filas, hojas, segmentos. |
| `--surface-2` | `#262626` | Campos, botón secundario, chips. |
| `--surface-elevated` | `#2f2f2f` | Isla de navegación, avisos, hover de botón. |
| `--line` | `#2a2a2a` | Bordes y divisores. |
| `--line-strong` | `#3d3d3d` | Bordes en hover, borde de la isla y de las hojas, barrita de arrastre. |
| `--line-accent` | acento al 28 % | Bordes que deben teñirse con el acento. |
| `--text` | `#ffffff` | Texto principal. |
| `--muted` | `#a1a1a1` | Etiquetas, fechas, texto secundario. |
| `--text-dim` | `#71717a` | Placeholders, estados inactivos. |
| `--primary` / `--yellow` | `#ffe600` | La acción principal, la pestaña activa, la pastilla del segmento, el foco. |
| `--primary-hover` / `--primary-active` | `#f5dc00` / `#d6c000` | Respuesta al tocar. |
| `--primary-ink` / `--yellow-ink` | `#07080a` | Texto e iconos **sobre** el acento. |
| `--yellow-dim` | acento al 12 % | Chips de aviso, halos de foco. |
| `--primary-glow` | `0 0 24px` acento al 22 % | Reservado en tokens (los avisos usan sombra neutra `--shadow-lg`). |
| `--accent-faint` | acento al 6 % (`color-mix`) | Fondos muy suaves: hover de botones discontinuos, tarjeta objetivo. |
| `--line-accent-strong` | acento al 45 % (`color-mix`) | Borde del primario y bordes de aviso marcados. |
| `--focus-ring` | `0 0 0 3px` acento al 22 % | Halo de foco de campos y botones de hoja. |

Los tres últimos se calculan desde `--primary` en `:root`, así que siguen solos al modo claro y a los acentos sin redefinirse. Para un tinte nuevo del acento se usa uno de estos tokens o se añade otro con `color-mix(in srgb, var(--primary) N%, transparent)`; nunca un `rgba()` con el color escrito.

`--swatch-amarillo`, `--swatch-azul` y `--swatch-rosado` son los colores fijos de las muestras en Aspecto: enseñan cada opción, no el acento activo, y no deben usarse en otro sitio.

### Colores de estado

| Token | Valor | Uso |
| --- | --- | --- |
| `--green` / `--green-dim` / `--green-ink` | `#10b981` | Hecho: creatina tomada, serie efectiva, calorías de Comidas. |
| `--red` / `--red-dim` / `--red-ink` | `#f43f5e` | Borrar, zona de riesgo, aviso de error. |
| `--blue`, `--orange`, `--purple` (+ `-dim`) | `#38bdf8`, `#fb923c`, `#c084fc` | Acentos secundarios de datos. |
| `--white` | `#f8fafc` | Punto de grupo muscular sin grupo. |
| `--macro-proteina`, `--macro-carbos`, `--macro-grasa` | `#4db8ff`, `#ff9f43`, `#b38cff` | Barras y puntos de macros en Comidas. Iguales en los dos modos. |

### Tokens de componente

Colores que no son del acento ni de estado, pero que se repiten o necesitan versión clara. Están en `css/tokens.css` como todos los demás; un componente no escribe el valor.

| Token | Oscuro / claro | Uso |
| --- | --- | --- |
| `--on-color` | `#ffffff` en los dos | Texto sobre un fondo de color fijo: botón rojo, foto de comida, micrófono en vivo. |
| `--swatch-ink` | `#07080a` en los dos | Marca de elegido sobre las muestras de acento de Aspecto. |
| `--seg-on` | `#3a3a3a` / `#ffffff` | Pastilla de la opción elegida en segmentos neutros (pestañas de Progreso, métricas, tipo de serie del editor). El texto encima es `--text`. |
| `--editor-bg` | `#232323` / `#f1f5f9` | Editor de serie abierto dentro de Entreno («Series de hoy») y Detalle de entreno. |
| `--warn-bg`, `--warn-text` | `#3a2f12` y `#ffb020` / `#fef3c7` y `#b45309` | Aviso «Estimado» de una comida analizada. |
| `--plate-bg`, `--plate-groove` | Degradado oscuro / degradado claro | Disco de creatina de Inicio. |
| `--meal-scene-bg`, `--meal-plate`, `--meal-rice`, `--meal-rice-edge`, `--meal-protein`, `--meal-veg` | Iguales en los dos | Plato de ejemplo de la hoja de comida, antes de la foto. |
| `--preview-dark-*`, `--preview-light-*` (`bg`, `ink`, `card`, `line`) | Fijos | Miniaturas de Aspecto: enseñan cada modo, no el activo. |

Quedan `rgba()` negros y blancos para sombras y velos (37 usos). Están permitidos: no son del acento y no cambian con el modo.

### Modo claro (`html[data-modo="claro"]`)

Fondo `#edf0f5`, superficies blancas, texto `#090b0f`, bordes `#cbd5e1`. El amarillo no se lee sobre blanco, así que el acento pasa a **ámbar `#b45309`** con texto blanco encima. Las sombras pasan a pizarra suave. `modo: "sistema"` sigue a `prefers-color-scheme`. `meta[name="theme-color"]` se sincroniza con el modo efectivo (`#07080a` o `#edf0f5`) desde `js/store.js`.

### Acentos (`html[data-tema]`)

Solo cambian los tokens de acento (`--primary*`, `--yellow*`, `--line-accent`, `--primary-glow`):

| Acento | Oscuro | Claro |
| --- | --- | --- |
| Amarillo (sin atributo) | `#ffe600`, tinta negra | `#b45309`, tinta blanca |
| Azul (`azul`) | `#5ec4ff`, tinta negra | `#0369a1`, tinta blanca |
| Rosado (`rosado`) | `#ff7ad1`, tinta negra | `#be185d`, tinta blanca |

Regla de contraste: sobre el acento siempre va `--primary-ink`. Nunca texto blanco sobre amarillo, azul claro o rosado claro.

### Grupos musculares

Cada grupo tiene un color fijo, igual en los dos modos, para el punto (`.dot`, `.muscle-dot`) junto al nombre del ejercicio:

| Grupo | Color |
| --- | --- |
| Pecho | `#ff6b7a` |
| Espalda | `#2ec4b6` |
| Piernas | `#ffd166` |
| Hombros | `#7ed957` |
| Bíceps (y Brazos) | `#4d8dff` |
| Tríceps | `#ff9f43` |
| Core | `#b38cff` |
| Cardio | `#00c49f` |
| Otro | `#a8a8a8` (y no se muestra el nombre del grupo) |

Son los tokens `--muscle-pecho`, `--muscle-espalda`, `--muscle-piernas`, `--muscle-hombros`, `--muscle-brazos` (Bíceps y Brazos), `--muscle-triceps`, `--muscle-core`, `--muscle-cardio` y `--muscle-otro`. La rutina semanal en Recuerdos reutiliza `.muscle-dot[data-g]` con estos mismos tokens (sin hex guardados; los días de descanso o sin grupo usan `--line-strong`).

## 3. Tipografía

Cinco roles claros basados en **Fit Display** (familia derivada de Fugaz One en WOFF2 locales, licencia OFL) + fuentes nativas para lectura rápida:

| Voz | Familia | Dónde |
| --- | --- | --- |
| **Display** | `--font-display`: Fit Display (`300` Light, `400` Regular, `600` SemiBold, `700` Bold, `900` Black en `fonts/FitDisplay-*.woff2`) | Títulos (`h1`, `Serie N`, `.cal-head-title`, confirmaciones en Bold 700; `h2`/tarjetas/hojas en SemiBold 600; `h3`/`.section-title` en Regular 400), métricas héroe y récords en Black 900 (estadísticas, creatina, peso corporal, habitual, calorías, gráficas, récords y resumen) y unidades héroe en Light 300. |
| **Condensada** | `--font-cond`: Fit Display Condensed (`700` Bold en `fonts/FitDisplayCondensed-Bold.woff2`) | Todas las etiquetas de sección, campo, día de semana, badges y divisores en mayúsculas (`--fs-xs`/`--fs-2xs`, `letter-spacing: 0.06–0.12em`). |
| **Vertical (CTA y cifras)** | `--font-upright`: Fit Display Upright (`700` Bold en `fonts/FitDisplayUpright-Bold.woff2`) | Acción primaria (`.btn-primary`, `.btn-start-hero`) y cifras interactivas/verticales (`.big-num-input`, `.ref-card-reps`, botones RIR, cuenta atrás del descanso, días del calendario, historial y steppers numéricos). |
| **Interfaz** | `--font`: fuente del sistema | Cuerpo, listas, inputs, botones secundarios/compactos, selector de unidad, notas anatómicas, chat de Bía y cifras densas. |
| **Reloj** | `--font-mono`: monoespaciada del sistema | Cronómetro de sesión en vivo (`.elapsed`, `.home-timer`), campos técnicos. |

Reglas de Fit Display: cada variante lleva siempre `font-synthesis: none` y su peso real cargado (`300/400/600/700/900`); nunca se pide `font-weight: 800` ni `font-style: italic` sintético sobre una fuente ya inclinada. Los titulares usan `font-size-adjust: from-font` y `text-wrap: balance` para evitar saltos al cargar. Solo se precargan en `sw.js` los 7 `.woff2` efectivamente usados (~78 KB en total) y `FitDisplay-Bold.woff2` lleva `<link rel="preload">` en `index.html`.

Todo valor que cambia (peso, reps, tiempo, kcal, racha) lleva `font-variant-numeric: tabular-nums` (clase `.num`) para que no baile.

### Escala

| Token | Valor | Uso |
| --- | --- | --- |
| `--fs-2xs` | 11 px | Etiquetas de la isla de navegación. |
| `--fs-xs` | 12 px | Etiquetas de campo en mayúsculas, chips, metadatos. |
| `--fs-xs-plus` | 13 px | Texto secundario de filas, subtítulos de tarjeta, etiquetas de campo en paneles. |
| `--fs-sm` | 14 px | Texto secundario, botones compactos, avisos. |
| `--fs-sm-plus` | 15 px | Títulos de fila (Ajustes, Recuerdos), botones secundarios, valores de lista. |
| `--fs-base` | 16 px | Cuerpo, campos, botones. |
| `--fs-md` | 18 px | `h3`, títulos de sección. |
| `--fs-lg` | 20 px | `h2`. |
| `--fs-xl` | 24 px | Cifras de tarjeta. |
| `--fs-2xl` | 30 px | Cifras destacadas. |
| `--fs-3xl` | 36 px | `h1`, PR. |
| `--fs-hero` | 44 px | Cronómetro de sesión. |

Etiquetas de campo y de sección: `--fs-xs`, peso 600–700, mayúsculas, `letter-spacing: 0.05em`, color `--muted`.

Todo `font-size` de `css/components/` usa un token de la escala; el único valor suelto es un `0.8em` relativo a su texto. Los títulos de página (Inicio, Entreno, Historial, Progreso, Comida, Ajustes, Aspecto) usan el mismo `h1`: `--fs-3xl`.

## 4. Espacio y layout

- **Columna única** de 560 px como máximo, centrada (`#app`). Márgenes laterales de 18 px o el área segura, lo que sea mayor.
- **Áreas seguras**: arriba, abajo y a los lados se suma `env(safe-area-inset-*)`. El final de la página deja sitio para la isla (`--tabbar-h: 92px`) más 28 px.
- **Ritmo**: 4, 8, 12, 16, 20, 24 y 32 px. 12 px entre filas de una lista, 16 px entre campos (`.stack`), 32 px antes de un título de sección. Hoy no hay tokens de espacio en CSS: se escribe el valor de esta escala, nunca uno fuera de ella.
- **Zoom accesible y scroll controlado:** el `viewport` permite pellizco para accesibilidad (WCAG 1.4.4), los controles usan `touch-action: manipulation` para evitar zoom accidental por doble toque, y `html`/`body` bloquean el rebote de scroll. Las listas internas sí desplazan, con `overscroll-behavior: contain`.

## 5. Forma y profundidad

| Token | Valor | Uso |
| --- | --- | --- |
| `--r-xs` | 4 px | Detalles mínimos. |
| `--r-sm` | 8 px | Campos, botón compacto, pastilla del segmento. |
| `--r-md` | 12 px | Botones, segmentos, avisos. |
| `--r-lg` | 16 px | Tarjetas de entreno reciente. |
| `--r-xl` | 20 px | Tarjetas de formulario, filas, hojas inferiores. |
| `--r-full` | 9999 px | Chips, barrita de arrastre, discos y anillos. |

La isla de navegación usa 28 px por fuera y 22 px en cada pestaña.

Profundidad con sombras neutras de contacto, nunca de color: `--shadow-sm` (filas y tarjetas), `--shadow-md` (hover del primario), `--shadow-lg` (isla, cápsula del descanso, hojas, avisos).

## 6. Movimiento

- **Tokens de movimiento (`css/tokens.css`):** `--ease-out: cubic-bezier(0.16, 1, 0.3, 1)`, `--ease-exit: cubic-bezier(0.4, 0, 1, 1)`, `--dur-tap: 120ms`, `--dur-state: 200ms`, `--dur-view: 220ms`, `--dur-chart: 420ms`.
- **Entrada y cambio de pantalla:** `View Transitions API` (`js/router.js`) con isla fija (`view-transition-name: bia-tabbar`) y degradación directa a `.view` (`220 ms`); respeto estricto a `prefers-reduced-motion: reduce`.
- **Momentos calibrados:** encaje breve del disco de creatina (`.plate.done`), entrada y pulso final (≤5 s) en la cápsula del descanso (`.rest-pill--urgent`), badge «Completada» en Entreno, trazado SVG de curvas (`.chart .line` con `pathLength="100"`), llenado GPU (`scaleX`/`scaleY`) de barras semanales y despliegue suave de grupos anatómicos (`interpolate-size: allow-keywords` + `::details-content`).
- Respuesta al tocar: `transform: scale(0.98)` en botones, `0.92` en la isla; transiciones de color de 140–160 ms.
- Hojas: suben en 250 ms con la misma curva; el fondo se oscurece a negro al 72 %. Se cierran arrastrando la barrita o el título (`js/utils/sheet-drag.js`). Mientras dura el gesto, la barrita se enciende con `--primary` y se ensancha unos 8 px; al soltar vuelve a `--line-strong` en 150 ms. El panel lleva `.is-sheet-dragging` durante el arrastre, así que el efecto sale también si se agarra desde el título. Todas las hojas usan el mismo código y los mismos umbrales (cierra pasados 130 px o el 28 % del alto, o con un tirón rápido). Vale para todas las hojas que se arrastran: listas, fecha, hora, confirmación, reporte, editor de ejercicio, Recuerdos y Conexión.
- Pastilla del segmento: 200 ms; sigue al dedo mientras se arrastra (`js/utils/seg-swipe.js`) y solo anima al cambiar de opción o soltar el arrastre (`.seg--animate`), nunca al montar una pantalla ni al redimensionar.
- `prefers-reduced-motion: reduce` deja todas las animaciones y transiciones en 0,01 ms.

## 7. Iconos

Un único juego propio en `js/utils/icons.js`: SVG de 24×24, trazo de 2 px, puntas y uniones redondeadas, `currentColor`, `aria-hidden="true"`. Se piden como `icons.nombre({ size })`. No se usan fuentes de iconos, emojis ni caracteres Unicode como icono. Única excepción al trazo: la corona (`icons.crown`) va rellena con `currentColor`, porque marca el récord de peso en Progreso y tiene que destacar sobre los otros dos indicadores. El ícono de la app es un disco con relieve: aro amarillo con bisel, disco negro con brillo arriba, anillo fino y punto central, con la luz desde arriba a la izquierda y fondo transparente. `icons/icon.svg` es la fuente (vectorial, sin límite de tamaño); `icon-192.png` e `icon-512.png` salen de él. `icon-maskable-512.png` lleva el fondo `#07080a` (el `background_color` del manifiesto) y el disco al 80 %, para que Android lo recorte en círculo, gota o cuadrado sin cortar el aro (zona segura: radio del 40 %). Para regenerarlos se renderiza el SVG a cada tamaño; no se reescalan los PNG.

## 8. Componentes

Cada componente existe una vez en `css/components/` y las pantallas lo reutilizan. Antes de crear una clase nueva, se busca la existente.

Los archivos se cargan en orden numérico y **ese orden es la cascada**: una regla de `13-progreso.css` gana a una igual de `01-controles.css`. Un componente compartido va en el archivo de su familia (01–05); uno de una sola pantalla, en el de esa pantalla.

| Archivo | Qué contiene |
| --- | --- |
| `01-controles.css` | Encabezados, botones, formularios, hojas de listas (picker), calendario, hora y confirmación. |
| `02-listas-chips.css` | Listas, filas, estadísticas y chips. |
| `03-inicio.css` | Disco de creatina, pastillas, tarjeta de entreno y últimos entrenos. |
| `04-series-descanso.css` | Puntos de grupo muscular, hoja de mapa anatómico y series del entreno. |
| `05-segmento-isla-aviso.css` | Segmento, gráfica, isla de navegación y aviso. |
| `06-creatina.css` | Pantalla de creatina, calendario y estado vacío. |
| `07-bia.css` | Chat de Bía, paneles Recuerdos y Conexión, reporte de respuestas. |
| `08-entreno.css` | Estado e inicio del entreno, rutina guiada, confirmación enriquecida, volver, segmento de 3. |
| `09-detalle-entreno.css` | Detalle de un entrenamiento y editor de serie. |
| `10-historial.css` | Historial. |
| `11-ajustes.css` | Ajustes. |
| `12-aspecto.css` | Aspecto. |
| `13-progreso.css` | Progreso. |
| `14-comidas.css` | Comidas, su tarjeta en Inicio y el escáner. |

| Componente | Clase | Especificación |
| --- | --- | --- |
| Botón | `.btn` | Alto mínimo 52 px, relleno horizontal 22 px, `--r-md`, peso 700, fondo `--surface-2`, borde `--line`. |
| Primario | `.btn-primary` | Fondo `--primary`, texto `--primary-ink`. Uno por pantalla: la acción principal. |
| Silencioso | `.btn-quiet` | Transparente, texto `--muted`, borde `--line`. |
| Peligro | `.btn-danger` | Transparente con borde y texto `--red`; relleno rojo al confirmar. |
| Compacto | `.btn-sm` | Alto 48 px, `--r-sm`, `--fs-sm`. |
| Botón icono | `.btn-x`, `.head-link`, `.bot-antenna` | 48×48 (44 en cabecera), sin borde hasta el hover. En el icono de Bía (`icons.bot`), la punta de la antena (`.bot-antenna`) se atenúa en reposo y se ilumina en `--primary` (escala `1.45`) cuando `.head-link.is-bia-online` indica sesión activa. |
| Campo | `.field` | Etiqueta en mayúsculas `--fs-xs`; input de 48 px, `--surface-2`, `--r-sm`, cifras tabulares. Foco: borde `--primary` y halo del acento. |
| Lista nativa | `.picker-*`, `.picker-input-row`, `.picker-voice-banner` | Los `<select>`, fechas y horas no abren el menú del sistema: abren una hoja propia (`js/utils/picker.js`, `calendar.js`, `time-sheet.js`). En Entreno, el selector de ejercicio lleva al lado un botón táctil de 48×48 (`.voice-pick-btn`) y franja en vivo (`.voice-pick-bar`) para elegir por voz sin clave IA; dentro de la hoja, `.picker-search-mic` y `.picker-voice-banner` muestran lo escuchado, candidatos sugeridos y el botón «Ver todos» para rectificar en un toque. |
| Hoja inferior | `.picker-sheet` y similares | Panel `--surface` de hasta 560 px, esquinas superiores `--r-xl`, barrita de 44×5 px, vive en `document.body`. Confirmaciones con `js/utils/confirm-sheet.js`. |
| Segmento | `.seg` + `.seg-thumb` | Fondo `--surface`, padding 4 px, `--r-md`; la opción activa es una pastilla `--primary` que se arrastra. |
| Isla de navegación | `.tabbar` | Flotante abajo, `--surface-elevated`, borde `--line-strong`, desenfoque 12 px. Pestaña activa en `--primary`. Se oculta dentro de la pantalla de la asistente. |
| Aviso | `#toast` | Píldora flotante adaptativa (`width: max-content`, `--r-full`, o `--r-lg` en textos largos/con acción) de la misma familia que la isla: `--surface-elevated`, borde neutro `--line-strong`, desenfoque 12 px y `--shadow-lg` (sin brillo de color). Lleva icono semántico a la izquierda (`ok` verde, `warn` acento, `danger` rojo con borde `--red`), sonido check breve por Web Audio y micro-vibración táctil, cierra al tocar y dura ~2,6 s en avisos cortos (4,2–4,8 s en largos o con acción). |
| Fila y tarjeta | `.row`, `.form-card`, `.recent-workout-card` | `--surface`, `--r-xl` (16 px en recientes), `--shadow-sm`, sin borde salvo en recientes. |
| Chip | `.chip`, `.chip-ok`, `.chip-warn` | Píldora de 12 px; verde para hecho, acento para aviso. |
| Disco de creatina | `.plate` | Disco olímpico en Inicio: aros concéntricos del acento (`--c`) sobre ranuras oscuras, hasta 248 px. Integra estado (`Registrar`/`✓ Tomada`), dosis y hora en 12 h (`5 g · 3:41 p. m.`) y `% saturado`; `.plate.done` cambia `--c` a `--green`. Debajo lleva una sola píldora táctil `.home-creatine-link` con la racha y el acceso «Ver creatina ›». |
| Serie por tiempo | `.workout-input-card` (Tiempo), `[data-action="stopwatch"]` | La tarjeta de Repeticiones con «Tiempo», cifra «0:45» y pasos de 5 s; debajo, «Cronometrar» como `btn btn-outline btn-block` (el mismo de «Terminar sesión») con el reloj, que pasa a «Detener · 0:32» con el icono `stop`. Los botones de esfuerzo dicen 0 · 5 s · 10 s · 15 s · 20 s+. Sin componentes nuevos. |
| Récords de peso corporal | `.pr-grid`, `.pr-grid--2` | Las mismas tarjetas de récord con medidas directas: «Mejor serie», «Mejor sesión» y «Peso añadido» (si hay peso extra; sin peso añadido quedan dos tarjetas en `.pr-grid--2`). En Entreno, la casilla de peso dice «Peso añadido» en ejercicios de peso corporal y «Peso» en los demás (y las tarjetas muestran «Peso corporal» o «+10 kg»). |
| Lo habitual | `.habitual-card` (`13-progreso.css`) | Franja de Progreso entre la tarjeta del ejercicio y los récords: `--surface` con borde `--line-accent-strong`, `--r-lg`. Etiquetas `--fs-2xs` en mayúsculas («Hoy» en `--primary`, «Tu habitual» en `--muted`), cifras `--fs-2xl` tabulares. Con hoy, dos columnas separadas por `--line`. El aviso de bajada va debajo tras una línea `--line`: frase en `--text` y consuelo en `--muted`, sin rojo ni icono de alarma. |
| Ejercicio en curso | `.progress-ex-card-tag--live` | La etiqueta de la tarjeta de Progreso pasa a «En Entreno ahora» con un punto `--green`. |
| Referencia en la gráfica | `.chart .ref-line`, `.chart .ref-label`, `.chart .pt--open` | Línea punteada `--muted` con su etiqueta `--fs-2xs`; el punto de una sesión en curso va hueco: relleno `--surface` y borde `--primary`. |
| Cápsula del descanso | `.rest-pill` (`js/utils/rest-pill.js`) | Píldora `--primary` de 44 px que flota sobre la isla, encima de Entreno, en todas las pantallas: reloj y cuenta atrás `--fs-lg` en cifras tabulares, sin borde ni barra: la barra que se vacía está en la hoja. En una rutina repetida y estando en Entreno, `.rest-pill--action` la mete en una píldora `--surface-elevated` con «Siguiente · ejercicio ›» o «✓ Terminar sesión»; el nombre largo se corta con puntos suspensivos. Con ella visible, `body.has-rest-pill` sube `--tabbar-h`. |
| Hoja del descanso | `.rest-sheet` (`js/utils/rest-sheet.js`) | Se abre al tocar el reloj en Entreno: cuenta atrás `--fs-hero` en `--primary`, zona en `--muted`, barra de 6 px, «−15 s» y «+30 s», la acción de la rutina y «Saltar descanso» primario. |
| Punto muscular | `.dot`, `.muscle-dot` | 8–9 px con el color del grupo. |
| Grupo y músculos | `.muscle`, `.muscle-focus` (`muscleLineHtml()` en `js/utils/components.js`, la única que la escribe) | Punto, grupo en negrita y «· músculos» en la lista de ejercicios y en Progreso. En Entreno, si el ejercicio tiene ficha anatómica, la fila táctil de 44 px (`.muscle-hint-btn`) muestra «● Grupo · ¿Qué trabajas aquí? ›» (`picker.js`) para abrir la hoja anatómica sin jerga en la pantalla principal. En Progreso, la tarjeta del ejercicio deja la línea principal limpia y el pie integrado `.progress-ex-card-footer` («¿Qué trabajas aquí? ›», 44 px) abre la ficha completa con los sinergistas. |
| Hoja de anatomía | `.anatomy-sheet`, `.anat-*` (`js/utils/anatomy-sheet.js`, `04-series-descanso.css`) | Hoja inferior híbrida: abre con resumen compacto («¿Qué estás trabajando?» y «También trabajan»), sigue con la tarjeta del SVG técnico frontal/perfil/posterior (silueta en `--bg`/`--line-strong`, musculatura base en `--surface-2`/`--line`, zonas activas en `--primary`, cápsula de toque, leyenda filtrada y pestañas `Frontal \| Perfil \| Posterior` de 44 px en la base de la tarjeta para el pulgar) y cierra abajo con «¿Para qué sirve?». |
| Anillo de calorías | `.meal-ring-svg`, `.home-food-ring` | SVG con trazo verde sobre `--line`; cifra central en `--text`. |
| Estado vacío | `.empty` y variantes | Texto `--muted` centrado y una sola acción primaria. |
| Reportar respuesta | `.agent-bubble-actions`, `.agent-bubble-report`, `.agent-bubble-bot.is-reported` | Al tocar una burbuja de Bía aparece una píldora de 44 px con bandera; una burbuja reportada queda con borde discontinuo y texto `--muted`. La hoja usa las clases `.picker-*`. |
| Barra de progreso | `.creatine-sat-fill`, `.home-food-protein-fill`, `.meals-macro-fill--*` | Ancho con `style="--pct: N%"`; color por token (`--primary` en saturación en curso y `--green` en `.is-full`/mantenimiento; `--green`, `--macro-proteina`, `--macro-carbos`, `--macro-grasa` en Comidas). |
| Dato sin definir | `.agent-rec-value.is-empty`, `.agent-rec-day-text.is-empty` | «Sin definir» o «Descanso» en `--text-dim`, peso 500: el atleta ve que falta y nada se inventa. |

## 9. Accesibilidad

- Contraste AA como mínimo; el texto sobre el acento usa siempre la tinta del acento.
- Foco visible: contorno de 2 px en `--primary` (`:focus-visible`).
- Objetivos táctiles de 44 px o más; los frecuentes, 48–52 px.
- Todo botón de solo icono lleva `aria-label`. Los iconos son `aria-hidden`.
- El menú de pulsación larga del navegador nunca aparece sobre botones ni vínculos (`base.css` y `main.js`).
- Respeta `prefers-reduced-motion`.

## 10. Sí y no

**Sí**
- Usar tokens para todo color, radio, tamaño de letra y sombra.
- Una sola acción primaria amarilla por pantalla.
- Cifras tabulares en todo valor que cambie.
- Fit Display con sus pesos ópticos reales (`300/400/600/700/900`), `font-synthesis: none` y sin `font-style: italic` sintético; lectura corrida siempre en `--font`.
- Probar cada cambio en modo oscuro y claro y con los tres acentos.

**No**
- Hex o `rgba()` del acento dentro de un componente: rompe azul, rosado y modo claro.
- `style="..."` en el HTML que generan las vistas: el estilo va en una clase. Única excepción: un **dato** que el CSS no puede conocer, pasado como variable (`style="--pct: 40%"` para el ancho de una barra). Mostrar u ocultar se hace con el atributo `hidden`, nunca con `style.display`.
- `!important` para ganar a otra regla: se corrige la especificidad. Los únicos `!important` están en `css/base.css`: `[hidden]` y movimiento reducido. Una regla general que no debe ganar a las de cada componente usa `:where()` para pesar menos.
- Degradados de color, sombras de color, emojis o iconos de otra librería.
- Texto blanco sobre el acento en modo oscuro.

## 11. Deuda conocida

Medida y saneada el 23 de diciembre de 2026 (`v249`). No queda deuda visual pendiente en la tabla; cada nueva regla o limpieza queda protegida por `tests/rules.test.js`.

Resuelto en la `v249`: se eliminó el soporte de hex `dot` en la rutina semanal (ahora colorea cada día por grupo muscular mediante `.muscle-dot[data-g]` con los tokens `--muscle-*` y limpia `dot` al leer/guardar `weeklyRoutine`); se consolidaron los 11 selectores repetidos en `css/components/` (`.field`, `.time-period button`, `.effort-label`, `.agent-bubble-bot`, `.btn-text-danger`, `.aspecto-mini-line-*`, `.habitual-note`) y se añadió una prueba automática en `tests/rules.test.js` para impedir duplicados nuevos.

Resuelto en la `v204`: los decimales se escriben con coma («17,5 kg») en toda la pantalla: `fmtNum` dejaba el punto en récords, comparativa y gráficas.

Resuelto en la `v203`: el descanso dejó de ser una banda dentro de Entreno que empujaba el formulario; ahora es la cápsula sobre la isla y se ve desde cualquier pantalla.

Resuelto en la `v201`: los 93 hex de `css/components/` pasaron a tokens (tabla «Tokens de componente» y grupos musculares); los 52 `font-size` sueltos pasaron al paso más cercano de la escala (un empate sube: 17 → 18, 22 → 24, 13,5 → 14) y los títulos de Ajustes, Aspecto, Historial y Comida usan el `h1` común; se quitaron los 156 `!important` de componentes. Se comprobó comparando los estilos calculados de cada elemento en todas las pantallas y hojas, en oscuro y claro y a 360 px: sin `!important` no cambió nada; los únicos cambios son los de tamaño y estos colores, que pasaron al token de estado más cercano: punto de creatina de Inicio (`--blue`), punto de conexión de Bía (`--green`/`--red`), modelo elegido en Conexión (`--green`), subida/bajada en Progreso (`--red`/`--green`), chevron de Historial (`--muted`), borde al pasar sobre «Repetir» (`--text-dim`) y punto de la rutina actual (`--text`, que en claro ahora se ve). El degradado de los filtros de Historial usa `--bg` y en claro ya coincide con el fondo. Dos reglas que solo funcionaban por `!important` se arreglaron: el botón de esfuerzo elegido del editor en modo claro y las pestañas de Progreso a 360 px.

Resuelto en la `v192`: 13 y 15 px entraron a la escala como `--fs-xs-plus` y `--fs-sm-plus`; sus 69 usos pasaron a token sin cambio visual.

Resuelto en la `v191`: los 89 `style="…"` del JS pasaron a clases, `hidden` o variables de dato (quedan 6, todos `--pct`/`--dot`); los colores fijos del JS (macros, anillos, estados, chevrons) pasaron a tokens (`--macro-*`, `.ring-progress`, `.settings-dot--*`, `.icon-muted`, `.icon-ok`); 118 `font-size` que coincidían exactamente con la escala pasaron a token; y `components.css` se partió en 14 archivos por sección, en el mismo orden. Se comprobó comparando los estilos calculados de cada elemento antes y después en todas las pantallas, en oscuro y claro.

Resuelto: el amarillo escrito a mano en `components.css` (22 usos que dejaban bordes y halos amarillos con acento azul o rosado) pasó a tokens del acento en la `v186`, y se borró el bloque `.tema-pick`, que no se usaba.

## 12. Cómo se mantiene

- Un cambio visual (token, componente, pantalla nueva, modo, acento, icono, fuente) actualiza este archivo **en el mismo commit**.
- Si se añade un token, va primero a `css/tokens.css` y después a la tabla de este archivo y al frontmatter si es de modo oscuro/amarillo.
- La revisión de diseño se hace con la skill `impeccable` (`.agents/skills/impeccable/`), que lee este archivo y `PRODUCT.md`.
- Se actualiza la fecha de «Última revisión».
