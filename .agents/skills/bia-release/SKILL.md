---
name: bia-release
description: >-
  Checklist operativo de verificación y publicación segura para Bía antes de cada commit o push a main.
  Usar siempre que se vaya a cerrar una tarea, subir cambios al repositorio, preparar una nueva versión
  de caché (vNNN) o validar que el cambio cumple todas las reglas de arquitectura, documentación y UI.
---

# Bía — Checklist de publicación (`bia-release`)

Sigue este procedimiento en orden antes de hacer `commit` o `push` a `main` (GitHub Actions bloquea el despliegue si fallan las pruebas, y cualquier omisión en caché o documentación rompe la app offline o desactualiza la fuente de verdad).

---

## 1. Documentos fuente de verdad (en el mismo commit)

Comprueba la tabla de `AGENTS.md` y actualiza cada archivo que aplique al cambio:

| Si cambió… | Actualiza |
| --- | --- |
| Pantalla, ruta, tabla/campo de IndexedDB, clave de `meta`, regla de negocio, herramienta de Bía o forma de publicar | `SISTEMA.md` |
| Token, fuente, componente, modo, acento, icono o aspecto visual | `DESIGN.md` |
| Público, posicionamiento o principios de producto | `PRODUCT.md` |
| Instalación local, pruebas o despliegue | `README.md` |
| Qué datos se guardan, qué sale del teléfono (contexto de Bía, fotos, voz), permisos o proveedores de IA | `docs/politica-privacidad.md` |
| Fichas anatómicas, énfasis, estabilizadores o respaldo científico del catálogo | `docs/evidencia-anatomia.md` |

---

## 2. Sincronización de caché y manifiesto de publicación

1. **Archivos nuevos de la app (`js/`, `css/`, `fonts/`, `icons/`):** verifica que estén listados en `ASSETS` de `sw.js`.
2. **Archivos nuevos en la raíz del proyecto:** verifica que también se copien en `.github/workflows/deploy.yml` (`cp -r … _site/`).
3. **CSS de componentes nuevos:** enlazados en `index.html` en su posición numérica de la cascada (`01` → `14`).
4. **Versión de caché (`vNNN`):** sube `const VERSION = 'vNNN'` en `sw.js` y actualiza el mismo número exactamente en:
   - `SISTEMA.md` (`Caché de la app \`vNNN\``)
   - `DESIGN.md` (`(caché \`vNNN\`)`)
5. **Invariantes que nunca se rompen:** no renombrar la base `brother-fit`, respaldo `brother-ft`, prefijo de caché `brother-ft-` ni claves `brother_fit_*`.

---

## 3. Pruebas (según lo tocado)

1. **Lógica pura + reglas de código (`npm test`):**
   ```powershell
   npm test
   ```
   Debe pasar al 100 %, incluyendo `tests/rules.test.js` (capas, sin `console.log`, sin hex ni `!important` nuevos, `hidden` en vez de `style.display`, `ASSETS` completos, versión de caché sincronizada, Fit Display con `font-synthesis: none`) y `tests/logic-anatomy.test.js` (catálogo completo y geometría SVG contenida en siluetas).
2. **Lógica con IndexedDB (si se tocó `db.js`, servicios con BD, respaldo, esfuerzo o herramientas de Bía):**
   - Levanta el servidor local (`python -m http.server 8123`).
   - Abre `http://localhost:8123/rpe-test.html` en el navegador y verifica que todos los casos pasen sobre la base aparte `brother-fit-rpe-test` (sin tocar los datos reales del usuario).

---

## 4. Revisión visual (pantallas nuevas, layout/componentes compartidos, tokens/temas o petición explícita)

Para ajustes CSS menores o copy basta validar tokens y `npm test`. Cuando el cambio sea estructural o visual relevante:

1. Ejecuta el detector mecánico de diseño si hubo cambios CSS/UI relevantes:
   ```powershell
   .agents\skills\impeccable\scripts\impeccable.cmd detect --json <archivos>
   ```
2. Comprueba en navegador a **360 px** y **390 px** de ancho en **todas las pantallas donde aparece la pieza modificada**:
   - Modo oscuro (fábrica) y modo claro (`html[data-modo="claro"]`).
   - Al menos el acento amarillo y verificar que ningún color dependa de hex/rgba fijo (prueba rápida con azul o rosado).
   - Cero desborde horizontal (`scrollWidth <= clientWidth`), objetivos táctiles ≥ 44 px y cero errores en consola.
3. Deja constancia (captura o evidencia) antes de dar por cerrado el cambio.

---

## 5. Commit y push limpio

1. Revisa `git status --short` y `git diff --stat`.
2. **Nunca incluyas** archivos temporales, `fixtures/`, `capturas/`, `.claude/`, claves privadas ni URLs personales.
3. Haz `git add` explícito de los archivos del cambio, commit descriptivo terminando en `(vNNN)` y `git push` a `main`.
