---
name: bia-motion
description: Guía de diseño de movimiento y micro-interacciones para Bía (tokens de duración/curva, View Transitions, animaciones SVG/barras, presupuesto de 60 fps en Android y prefers-reduced-motion). Usar siempre que se diseñen o ajusten transiciones, animaciones de gráficas, feedback táctil, hojas o celebraciones de hitos.
---

# Bía — Sistema de Movimiento («Disco Calibrado»)

Bía es una herramienta en modo **Operate** usada entre series, con fatiga y a una mano. El movimiento nunca decora por decorar ni hace esperar al atleta: **comunica estado, continuidad espacial y confirmación física** con la sensación seca y precisa de un disco calibrado encajando en una barra olímpica.

## 1. Tokens y presupuesto de tiempos (`css/tokens.css`)

| Token | Valor | Uso |
| --- | --- | --- |
| `--ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` | Llegadas firmes y rápidas (vistas, tarjetas, gráficas, hojas). |
| `--ease-exit` | `cubic-bezier(0.4, 0, 1, 1)` | Salidas y cierres (siempre más cortos que la entrada). |
| `--ease-dissolve` | `cubic-bezier(0.2, 0, 0, 1)` | Cambios puros de opacidad o color (`200 ms`). |
| `--scale-press` | `0.97` | Hundimiento táctil bajo el dedo. |
| `--scale-enter` | `0.95` | Escala inicial de aparición (`scale(0.95) + opacity: 0`, nunca `scale(0)`). |
| `--dur-tap` | `120ms` | Respuesta táctil inmediata (`scale(0.96–0.98)`). |
| `--dur-state` | `200ms` | Cambios de estado (disco de creatina, chips, badges, apertura `<details>`). |
| `--dur-view` | `220ms` | Transición de pantalla (`View Transitions` / `.view`). |
| `--dur-chart` | `420ms` | Trazado de líneas SVG y llenado de barras de Progreso. |

**Regla de oro:** nada de curvas elásticas/caricaturescas por reflejo, nada de coreografías de carga que retrasen interactuar, y cero dependencias externas de animación.

## 2. Propiedades permitidas (60 fps en Android gama media)

- Priorizar **propiedades compuestas por GPU**: `transform` (`translate`, `scale`, `scaleX`, `scaleY`), `opacity` y trazado SVG (`stroke-dashoffset` con `pathLength="100"`).
- Para tamaños intrínsecos (`<details>` desplegables): usar `interpolate-size: allow-keywords` en `:root` + `::details-content` como mejora progresiva, acompañado siempre de una entrada limpia en `opacity`/`transform` para navegadores que no lo soporten.
- Nunca animar `width`, `height`, `top`, `left` o `box-shadow` pesados en bucles continuos.
- En el mapa anatómico SVG (`anatomy-sheet.js`), cualquier actualización de `viewBox` durante gestos debe ir dentro de `requestAnimationFrame`.

## 3. Transiciones de pantalla (`js/router.js` + `css/base.css`)

- Usar `document.startViewTransition` con detección de soporte y degradación directa al reemplazo del DOM.
- No disparar `startViewTransition` en la carga inicial de la app ni cuando `matchMedia('(prefers-reduced-motion: reduce)').matches` es verdadero.
- Mantener la isla de navegación fija con `.tabbar { view-transition-name: bia-tabbar; }` (nombre único; nunca asignar el mismo `view-transition-name` a más de un elemento visible).
- Gestionar el foco de forma accesible tras cambiar de vista sin robar foco a campos activos.

## 4. Momentos que merecen énfasis (y momentos que NO)

- **Sí merecen autoría:**
  - Confirmación del disco de creatina (`.plate.done` → encaje mecánico breve `plate-lock`).
  - Entrada de la cápsula del descanso (`.rest-pill`) y pulso discreto en los últimos 5 segundos (`.rest-pill--urgent`).
  - Badge «Completada» al igualar o superar la sesión anterior en Entreno (`.set-ref-badge-done`).
  - Trazado de curva SVG (`.chart .line` con `pathLength="100"`) y llenado GPU (`scaleX`/`scaleY`) de barras en Progreso → Semanal.
  - Apertura fluida de grupos anatómicos desplegables (`.weekly-group-details`) y «Series de hoy» (`.today-log`).
- **NO animar nunca:**
  - El flujo de anotar peso/reps/RIR no debe bloquearse esperando una animación.
  - Cero confeti, partículas pesadas ni brillos neón.

## 5. Accesibilidad y reglas de repositorio (`tests/rules.test.js`)

- Toda animación nueva debe quedar desactivada bajo `@media (prefers-reduced-motion: reduce)` en `css/base.css` (incluyendo `::view-transition-*`).
- **Nunca añadir nuevos `!important`** (la regla de `tests/rules.test.js` fija el tope exacto en los 4 de `css/base.css`). Reutilizar el selector de `prefers-reduced-motion` ya existente en `css/base.css`.
- Probar siempre con `npm test`, `impeccable detect` y revisión visual móvil en modo oscuro y claro.
