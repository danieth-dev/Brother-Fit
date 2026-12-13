---
name: bia-play-store
description: >-
  Guía operativa y checklist de cumplimiento para preparar, empaquetar (TWA o Capacitor) y publicar
  Bía en Google Play Store. Usar cuando se trabaje en requisitos de Play Console, privacidad,
  permisos Android, manifest/TWA, migración a Capacitor o auditoría pre-lanzamiento.
---

# Bía — Preparación y cumplimiento para Google Play Store (`bia-play-store`)

Bía es una PWA local-first que apunta a **Google Play Store** para usuarios externos al autor. Esta skill concentra los requisitos obligatorios de Play Console, el estado técnico del repo y el criterio para elegir entre **TWA** y **Capacitor**.

---

## 1. Decisión de empaquetado: TWA vs. Capacitor

Antes de improvisar soluciones frágiles en web pura, evalúa las señales de `AGENTS.md`:

- **TWA (Trusted Web Activity / Bubblewrap):** suficiente si Bía se publica tal cual (registro, creatina, comidas, voz, mapa anatómico) sin nuevas capacidades nativas bloqueantes.
  - Requiere `/.well-known/assetlinks.json` publicado en el dominio HTTPS con la huella SHA-256 de firma de Play App Signing (añadir `.well-known/` a `.github/workflows/deploy.yml`).
  - Requiere que `manifest.webmanifest` cumpla todos los criterios instalables de PWA (start_url, scope, display standalone, iconos `192`, `512` y `maskable-512`).
- **Activar Capacitor (sobre el HTML/CSS/JS actual, sin reescribir la UI):** obligatorio en cuanto el lanzamiento necesite alguna de estas capacidades nativas confiables en Android:
  - Temporizador de descanso persistente en segundo plano / notificación en pantalla de bloqueo.
  - Google Play Billing (si se ofrece suscripción o plan con IA gestionada).
  - Health Connect (peso corporal, sesiones).
  - Háptica nativa, widgets o gestión fina de permisos del sistema.

---

## 2. Bloqueadores obligatorios antes de enviar a revisión en Play Console

Comprueba estos archivos del repositorio uno por uno:

1. **Datos del editor (`js/app-info.js`):**
   - `supportEmail` no puede estar vacío (correo público de soporte y reportes de Bía).
   - `privacyUrl` debe apuntar a una URL pública HTTPS estable y accesible sin login.
2. **Política de privacidad (`docs/politica-privacidad.md`):**
   - Quitar el aviso de «BORRADOR» y completar todos los corchetes `[fecha]`, `[responsable]`, `[país]`, `[correo]`, `[13/16]`.
   - Elegir explícitamente **4A** (clave BYOK del usuario) o **4B** (servidor proxy propio) y borrar la alternativa no usada.
   - Publicar una versión HTML/pública en la URL de `privacyUrl` y añadirla a `.github/workflows/deploy.yml` si vive en GitHub Pages.
   - Verificar que sigue siendo fiel al código real: **las fotos de comida nunca se guardan**, la clave de IA no sale en respaldos, el borrado total funciona en **Ajustes → Zona de riesgo → Borrar todos los datos**.
3. **Modelo de acceso a la IA para usuarios externos:**
   - Si se mantiene BYOK (4A), explicar claramente el flujo sin fricción y que la app funciona 100 % útil sin configurar IA (registro, creatina, peso, comidas manuales, mapa muscular).
   - Si se cobra por acceso a IA gestionada en Android, usar **Google Play Billing** (requisito de políticas de pagos de Play).

---

## 3. Declaración «Seguridad de los datos» (Data Safety) y permisos

Usa como base el anexo de `docs/politica-privacidad.md` y confirma en el código real:

| Permiso / Dato | Regla de Bía que debe mantenerse en código |
| --- | --- |
| **Micrófono** | Solo se solicita al abrir voz con Bía; nunca se graba ni persiste audio local. |
| **Cámara / Fotos** | Solo al escanear comida; se redimensiona (~50 KB), se envía al proveedor y se descarta en memoria (jamás se persiste en IndexedDB ni caché). |
| **Notificaciones** | Opcional, solo si el usuario activa recordatorios de agua tras la creatina; 100 % locales. |
| **Salud y fitness** | Local en IndexedDB; solo se envía como contexto al proveedor de IA cuando el atleta usa Bía. |
| **Cifrado y borrado** | Tránsito por HTTPS/WSS/WebRTC; borrado completo accesible dentro de la app (`Ajustes → Zona de riesgo`). |

---

## 4. Calidad técnica Android / PWA antes de generar el `.aab`

1. **Manifiesto e iconos:**
   - `manifest.webmanifest` válido, `icons/icon-192.png`, `icons/icon-512.png`, `icons/icon-maskable-512.png` (zona segura 40 % radio, fondo `#07080a`).
   - Revisar `index.html` `<meta name="viewport">`: evaluar quitar `maximum-scale=1, user-scalable=no` si impide accesibilidad/zoom de texto (WCAG 1.4.4 / auditorías Lighthouse y Play Accessibility).
2. **Offline real:**
   - Probar arranque en modo avión tras primera visita: toda la app, fuentes `FitDisplay-*.woff2`, iconos y SVG deben responder desde `sw.js` sin 404.
3. **Pruebas en dispositivo/emulador Android (con `android-cli`):**
   - Verificar gestos del sistema Android (retroceso por borde vs. giro del mapa anatómico y calendario).
   - Verificar áreas seguras (`env(safe-area-inset-*)`), barra de estado (`theme-color` en oscuro y claro) y que la pulsación larga nunca abra menú contextual del navegador.
   - Comprobar rendimiento en Android de gama media (scroll, zoom SVG, cambio de rutas) y contraste WCAG AA en oscuro, claro y los 3 acentos.
4. **Pruebas automatizadas en verde:** `npm test` y `http://localhost:8123/rpe-test.html`.
