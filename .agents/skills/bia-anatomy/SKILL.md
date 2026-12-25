---
name: bia-anatomy
description: Guía técnica y anatómica para editar el catálogo muscular y el mapa SVG interactivo de Bía (js/services/anatomy.js, js/utils/anatomy-sheet.js y tests/logic-anatomy.test.js). Usar siempre que se agreguen o modifiquen ejercicios del catálogo BASE, fichas musculares, zonas SVG, siluetas, encuadre, gestos o estilos de la hoja de anatomía.
---

# Bía — Anatomía y Mapa Muscular SVG

Esta skill concentra las reglas anatómicas, geométricas y de verificación de la hoja de mapa muscular de Bía. Una sola fuente de verdad alimenta la línea compacta de las tarjetas, el diagrama interactivo y lo que responde la asistente Bía.

## 1. Archivos clave

- `js/services/anatomy.js` y `js/services/anatomy-catalog.js`: módulos **puros** (sin DOM ni IndexedDB). Definen `ANATOMY`, `muscleAnatomy()`, `muscleFocus()`, `anatomySummaryForFit()`, `anatomyZones()` y `zonesForLabel()`.
- `docs/evidencia-anatomia.md`: registro vivo con la evidencia científica (RM, ecografía, EMG, estabilizadores y mitos descartados) de cada bloque del catálogo. Leer antes de cambiar una ficha y actualizar en el mismo commit.
- `js/services/seed.js`: catálogo `BASE`. Todo ejercicio en `BASE` **debe** tener entrada en `ANATOMY`.
- `js/utils/anatomy-svg.js`: geometría SVG 2.5D en 3 vistas (`frontal`, `perfil`, `posterior`), siluetas, zonas interactivas y `ZONE_LABELS`.
- `js/utils/anatomy-sheet.js`: hoja modal (`openAnatomySheet`), encuadre automático unificado, zoom/pan por `viewBox` y deslizamiento horizontal.
- `css/components/04-series-descanso.css`: estilos y tokens del diagrama (colores por rol, modo oscuro/claro, los 3 acentos, `non-scaling-stroke`).
- `tests/logic-anatomy.test.js`: suite automática que valida nomenclatura, longitud de línea compacta, correspondencia 1:1 con zonas SVG, interactividad y contención geométrica dentro de la silueta.

## 2. Reglas de nomenclatura y rigor biomecánico

1. **Solo nombres anatómicos reales (*Terminologia Anatomica*).**
   - Usar siempre el nombre completo del músculo: `pectoral mayor`, `pectoral menor`, `dorsal ancho`, `tríceps braquial`, `bíceps braquial`, `glúteo mayor`, `glúteo medio`, `cuádriceps`, `isquiotibiales`, `trapecio (porción media)`, `erector de la columna`, etc.
   - Nunca usar jerga de gimnasio en texto visible o en `ANATOMY`: prohibidos `pecho alto/medio/bajo`, `espalda media`, `core`, `fibras bajas`, `glúteo` a secas, `tríceps` o `bíceps` sin `braquial`.
2. **Énfasis, nunca aislamiento.**
   - Una porción o cabeza se modela en `enfasis` o entre paréntesis como énfasis/porción (ej. `principales: ['pectoral mayor'], enfasis: 'porción clavicular'`), nunca como un músculo independiente ni como «aislamiento».
   - Prohibidas expresiones de marketing o mecánica mal mezclada: `aislamiento`, `tensión constante`, `90°`, `inclinada` (usar inclinación del banco o dirección real de tracción/empuje solo si aporta claridad biomecánica).
   - Solo marcar `enfasis` cuando existe respaldo empírico o dirección clara de fibras (por ejemplo: inclinación del banco y porción clavicular en Lauver et al. 2016 / Chaves et al. 2020; cabeza larga del tríceps en extensión sobre la cabeza en Maeo et al. 2023). Si es una deducción dudosa, dejar `enfasis: null`.
3. **Consistencia estricta entre ficha y línea compacta.**
   - `principales` y `secundarios` nunca se contradicen ni duplican un mismo músculo.
   - La línea compacta generada por `muscleFocus(nombre)` no puede superar **32 caracteres** (validado por prueba automática).
   - La `nota` debe superar 20 caracteres, explicar con claridad qué hace el ejercicio y reforzar el concepto de énfasis frente a aislamiento cuando corresponda.

## 3. Reglas del SVG interactivo (`js/utils/anatomy-svg.js` y `js/utils/anatomy-sheet.js`)

1. **Coordenadas y simetría.**
   - Las siluetas frontal y posterior usan eje central `x = 0` proyectado a `BODY_CX = 96` mediante `placePath(d, cx, flip)` y `pair(d, cx)`.
   - Los trazos bilaterales se escriben una sola vez en la mitad derecha (`x >= 0`) y se espejan con `pair()`.
   - Las zonas de vista lateral (`SIDE_TORSO_ZONES`, `SIDE_ARM_ZONES`) usan coordenadas absolutas dentro de la silueta de perfil.
2. **Todo músculo dibujado debe ser tocable y nombrado.**
   - No existen grupos pasivos decorativos (`.anat-passive-muscles` fue eliminado).
   - Cada zona en `FRONT_ZONES`, `BACK_ZONES`, `SIDE_TORSO_ZONES` y `SIDE_ARM_ZONES` debe ser interactiva (`.anat-zone`) y tener su entrada correspondiente en `ZONE_LABELS`.
   - Cada músculo listado en `ANATOMY` (`principales` y `secundarios`) debe mapearse vía `zonesForLabel()` a al menos una zona real existente en el SVG.
   - Los músculos profundos (`pec-menor`, `transverso`, `romboides`) llevan la marca de profundidad para mostrarse solo cuando participan en el ejercicio.
3. **Contención geométrica y trazos.**
   - Ningún polígono muscular puede salirse de su silueta (`BODY_SILHOUETTE` o perfil), salvo la tolerancia de trazo validada por `tests/logic-anatomy.test.js`.
   - El contorno corporal y muscular usa `vector-effect: non-scaling-stroke` en CSS (`04-series-descanso.css`) para no engordar ni tapar zonas al hacer zoom.
   - La cápsula de inspección del músculo tocado se muestra debajo de la figura para que el dedo nunca la tape.
4. **Encuadre, zoom y gestos.**
   - El encuadre inicial (`computeUnifiedFrame()`) centra el bloque vertical activo manteniendo un centro estable entre `Frontal`, `Perfil` y `Posterior`.
   - Al cambiar de vista por pestaña o deslizamiento horizontal, se conserva el nivel de zoom actual del atleta.
   - El arrastre/zoom de `viewBox` se actualiza dentro de `requestAnimationFrame` y respeta el margen lateral de seguridad (24 px) para no chocar con el gesto de retroceso de Android.
   - La leyenda muestra solo los roles realmente presentes en la vista activa.

## 4. Procedimiento al agregar o editar un ejercicio o zona

1. **Datos:** editar `ANATOMY` en `js/services/anatomy.js` (y `zonesForLabel` si se añade un músculo o porción nueva).
2. **SVG (si aplica):** añadir o ajustar la zona en `js/utils/anatomy-svg.js` y su etiqueta en `ZONE_LABELS`.
3. **Estilos (si aplica):** editar solo `css/components/04-series-descanso.css` usando tokens de `css/tokens.css` (cero hex, cero `rgba()` del acento a mano).
4. **Pruebas automáticas obligatorias:**
   ```powershell
   npm test
   ```
   Verificar que pasan **todas** las pruebas de `tests/logic-anatomy.test.js` (nomenclatura prohibida, cobertura de `BASE`, longitud `<= 32`, correspondencia `zonesForLabel` ↔ SVG, interactividad y contención geométrica) y `tests/rules.test.js`.
5. **Revisión visual en navegador móvil (360 px y 390 px):**
   - Abrir la hoja de anatomía en al menos un ejercicio afectado.
   - Revisar **Frontal, Perfil y Posterior**, en **modo oscuro y modo claro** (y verificar contraste de `secundarios` y `enfasis`).
   - Tocar cada zona nueva o editada para confirmar que responde al toque, muestra la cápsula correcta y no queda bloqueada por otro `<path>` o contorno.
   - Probar zoom con pellizco / doble toque y deslizamiento horizontal entre vistas.
6. **Documentación y caché:** si cambió una ficha anatómica o criterio científico, actualizar `docs/evidencia-anatomia.md`; si cambió el comportamiento o aspecto visible, actualizar `SISTEMA.md` y/o `DESIGN.md` y sincronizar la versión de caché (`sw.js`) siguiendo la skill `bia-release`.
