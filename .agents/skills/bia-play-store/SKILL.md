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

## 1. Decisión de empaquetado tomada: Capacitor (`com.danieth.bia`)

- **Cuenta Play Console:** personal (**Danieth**) → requiere **Prueba Cerrada con mínimo 12 testers durante 14 días continuos** antes de Producción.
- **Identificador de paquete definitivo:** `com.danieth.bia` (irreversible tras el primer `.aab`).
- **Empaquetado elegido:** **Capacitor** sobre el HTML/CSS/JS actual (sin reescribir la UI), para cumplir el gancho estrella del gimnasio (temporizador de descanso que avisa con pantalla bloqueada + recordatorios de agua reales con `@capacitor/local-notifications`), manejar el botón «Atrás» con `@capacitor/app` y tener offline embebido sin depender de `/.well-known/assetlinks.json` en GitHub Pages.
- **Fase 1 (completada en `v250`):** eslogan oficial, UX BYOK opcional con salida «Seguir sin IA» y aviso no médico, registro manual de comidas como acción principal sin clave IA, Ajustes limpio en app instalada y política de privacidad actualizada con CSV.
- **Fase 2 (completada en `v251`–`v252`):** proyecto `android/` con Capacitor (`com.danieth.bia`), `scripts/prepare-web.mjs`, `js/utils/native.js`, plugin nativo `RestAlarm` (`CATEGORY_ALARM` + `USAGE_ALARM` + `VISIBILITY_PUBLIC`, probado en Samsung Galaxy A55 con «No molestar» y pantalla bloqueada; en primer plano omite banner duplicado y no pisa la voz de Bía), recordatorios de agua nativos, botón «Atrás» cerrando hojas abiertas, permisos mínimos sin `USE_EXACT_ALARM`, fondo OLED `#0A0A0A` e íconos adaptativos + splash propios.
- **Fase 3 (siguiente):** generar `.aab` firmado con Play App Signing, capturas + gráfico `1024×500`, textos de ficha y subir a Prueba Cerrada (12 testers / 14 días). *(Post-v1 / `v1.1`: evaluar Foreground Service para mantener la voz de Bía IA en segundo plano/bolsillo).*

---

## 2. Estado de cumplimiento antes de enviar a revisión en Play Console

Comprueba estos puntos del repositorio uno por uno:

1. **Datos del editor (`js/app-info.js`) — Resuelto (`v241`):**
   - `supportEmail` (`danieth.contact@gmail.com`) y `privacyUrl` (`https://danieth-dev.github.io/Brother-Fit/privacidad.html`) configurados y enlazados en Ajustes.
2. **Política de privacidad (`docs/politica-privacidad.md` y `privacidad.html`) — Resuelto (`v241`):**
   - Política definitiva para el modelo **4A** (sin servidor, clave BYOK del atleta, edad mínima 16 años) publicada en `privacidad.html` (incluida en `.github/workflows/deploy.yml` y `sw.js`).
   - Mantenerla sincronizada si cambia lo que se guarda o se envía: **las fotos de comida nunca se guardan**, la clave de IA no sale en respaldos y el borrado total funciona en **Ajustes → Zona de riesgo → Borrar todos los datos**.
3. **Modelo de acceso a la IA para usuarios externos (decisión de producto):**
   - En v1 (BYOK / 4A), asegurar que la app comunica con claridad que funciona 100 % útil sin configurar IA (registro, creatina, peso, comidas manuales, mapa muscular).
   - Si en el futuro se ofrece IA gestionada con suscripción (4B), implementar backend, **Google Play Billing** y actualizar la política de privacidad.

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

1. **Manifiesto, iconos y viewport:**
   - `manifest.webmanifest` válido, `icons/icon-192.png`, `icons/icon-512.png`, `icons/icon-maskable-512.png` (zona segura 40 % radio, fondo `#07080a`).
   - `<meta name="viewport">` en `index.html` ya permite pellizco accesible (`v240`, WCAG 1.4.4) con `touch-action: manipulation` en controles.
2. **Offline real:**
   - Probar arranque en modo avión tras primera visita: toda la app, fuentes `FitDisplay-*.woff2`, iconos y SVG deben responder desde `sw.js` sin 404.
3. **Pruebas en dispositivo/emulador Android (con `android-cli`):**
   - Verificar gestos del sistema Android (retroceso por borde vs. giro del mapa anatómico y calendario).
   - Verificar áreas seguras (`env(safe-area-inset-*)`), barra de estado (`theme-color` en oscuro y claro) y que la pulsación larga nunca abra menú contextual del navegador.
   - Comprobar rendimiento en Android de gama media (scroll, zoom SVG, cambio de rutas) y contraste WCAG AA en oscuro, claro y los 3 acentos.
4. **Pruebas automatizadas en verde:** `npm test` y `http://localhost:8123/rpe-test.html`.
