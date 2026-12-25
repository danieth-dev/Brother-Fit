# Política de privacidad de Bía

**Última actualización:** 24 de diciembre de 2026
**Responsable:** Danieth, Venezuela
**Contacto:** danieth.contact@gmail.com
**Dirección pública:** https://danieth-dev.github.io/Brother-Fit/privacidad.html

## 1. Resumen

- Bía no tiene cuentas de usuario, ni publicidad, ni analítica, ni rastreo.
- Tus entrenos, tu creatina, tu peso, tus comidas y lo que Bía recuerda de ti se guardan **solo en tu teléfono**.
- Cuando usas a la asistente Bía o el análisis de comidas, una parte de esa información se envía directamente desde tu teléfono al proveedor de inteligencia artificial que elegiste (Google u OpenAI) para generar la respuesta. Abajo se explica qué se envía y cuándo.
- Puedes exportar o borrar todos tus datos desde la app en cualquier momento.

## 2. Qué se guarda en tu teléfono

Todo vive en el almacenamiento local del navegador de la app (`IndexedDB` y `localStorage`) en tu dispositivo. Danieth no recibe ni conserva copia de tus datos.

| Dato | Para qué |
| --- | --- |
| Entrenamientos, series (peso, repeticiones, tiempo, tipo, esfuerzo), ejercicios propios | Registro, historial y progreso |
| Tomas de creatina | Racha, calendario y saturación |
| Peso corporal | Gráfica de progreso y metas de comida |
| Comidas: nombre, alimentos, gramos, calorías y macros | Diario de nutrición. **Las fotos no se guardan.** |
| Perfil (nombre, peso, estatura, creatina) y rutina semanal, si los escribes | Que Bía te conozca |
| Recuerdos de Bía (notas que tú o Bía guardan) | Que Bía recuerde preferencias, molestias o metas |
| Conversación visible con Bía (últimos 60 mensajes) | Retomar la charla |
| Reportes de respuestas de Bía | Ver qué respuestas marcaste |
| Ajustes de la app y, si la pegas, tu clave de API de IA | Funcionamiento de la app |

## 3. Permisos del teléfono

| Permiso | Cuándo se pide | Para qué |
| --- | --- | --- |
| Micrófono | Al hablar con Bía o dictar un ejercicio | Escuchar lo que dices. No se graba ni se guarda audio en el teléfono. |
| Fotos o cámara | Al escanear una comida | Elegir o tomar la foto del plato. La foto se reduce en el teléfono, se envía para el análisis y se descarta de inmediato. |
| Notificaciones | Si activas recordatorios de agua o alertas locales de descanso | Avisos locales tras la creatina o al terminar un descanso. No hay notificaciones enviadas desde un servidor. |

## 4. Qué se envía fuera del teléfono y a quién

Solo se envía información fuera del teléfono cuando usas a la asistente Bía o el análisis de comidas. Si no usas funciones de IA, nada sale de tu dispositivo.

**Qué se envía:**

- **Al hablar o escribir con Bía:** lo que dices (como texto o audio, según el proveedor) y el contexto necesario para responderte bien: tu perfil, tu rutina, tus recuerdos, tus entrenos recientes, tu peso corporal y el resumen de tus comidas del día. Cuando Bía consulta o anota algo (una serie, la creatina, una comida), el resultado de esa consulta también se envía al modelo.
- **Audio de voz en directo (Bía):** cuando activas el micrófono en Bía, el audio viaja cifrado en tiempo real directamente al proveedor de IA elegido (**Google Gemini Live** por WebSocket u **OpenAI Realtime** por WebRTC) para transcribirlo y responderte. Bía no graba ni guarda archivos de audio en el teléfono.
- **Dictado puntual de ejercicios (sin clave IA):** si tocas el micrófono del selector de ejercicios en Entreno, el reconocimiento de voz puntual usa el servicio de voz nativo de tu dispositivo/navegador (Android / Chrome) para convertir esa frase corta en texto y buscar el ejercicio localmente en tu catálogo. Bía no almacena ni reenvía ese audio.
- **Al analizar una comida:** la foto reducida (alrededor de 50 KB) o el texto que escribiste, y la aclaración si la añades.

**A quién se envía (clave propia del atleta):**

Los datos viajan cifrados (HTTPS / WSS / WebRTC) **directamente desde tu teléfono** al proveedor de IA que elegiste, usando tu propia clave de API: **Google (Gemini)** u **OpenAI**. El responsable de Bía no actúa como intermediario ni recibe, almacena o procesa esos datos en un servidor propio. Cada proveedor trata las solicitudes según sus propias condiciones:

- **Google (Gemini):** [Política de privacidad de Google](https://policies.google.com/privacy) y [Condiciones del servicio de la API de Gemini](https://ai.google.dev/gemini-api/terms).
- **OpenAI:** [Política de privacidad de OpenAI](https://openai.com/policies/privacy-policy/) y [Condiciones comerciales / API de OpenAI](https://openai.com/policies/business-terms/).

Al analizar una comida, si el proveedor elegido falla y también guardaste una clave del otro proveedor, la app intenta el análisis con ese segundo proveedor.

Tu clave de API se guarda únicamente en tu teléfono y nunca se incluye en los archivos de respaldo.

## 5. Respaldos y exportación/importación CSV

- Si exportas un respaldo, la app genera un archivo JSON con tus datos locales (sin tus claves de IA) y tú decides dónde guardarlo o compartirlo (por ejemplo, tu correo o tu nube personal).
- También puedes exportar tus entrenamientos a un archivo CSV o importar un CSV exportado desde Strong, Hevy, FitNotes o Bía. La lectura e importación ocurren **100 % en tu teléfono**, sin subir el archivo a ningún servidor.
- A partir del momento en que guardas o compartes un archivo exportado fuera de la app, queda bajo las condiciones del servicio donde lo almacenes.

## 6. Reportes de respuestas de Bía

Si reportas una respuesta de Bía, el reporte se guarda localmente en tu teléfono y la app abre tu cliente de correo con un borrador dirigido a **danieth.contact@gmail.com** con el motivo y el texto marcado. El correo solo se envía si tú decides enviarlo.

## 7. Cómo borrar tus datos

- **Ajustes → Zona de riesgo → Borrar todos los datos** elimina todo lo que la app guardó en tu teléfono.
- **Bía → Nuevo chat** borra la conversación visible; **Recuerdos** te permite eliminar cada nota individualmente.
- Desinstalar la app o borrar los datos del sitio en tu navegador también elimina toda la información local.
- Las solicitudes que ya hayas enviado a Google u OpenAI se rigen por las políticas de retención de cada proveedor (sección 4).

## 8. Menores de edad

Bía no está dirigida a menores de **16 años**. No recopilamos conscientemente datos personales de menores de 16 años. Si eres padre, madre o tutor y crees que un menor ha enviado un reporte por correo a soporte, escríbenos para eliminarlo de inmediato.

## 9. Cambios en esta política

Si cambia lo que Bía guarda, los permisos que solicita o la forma en que se conecta a servicios de terceros, actualizaremos esta página y la fecha de «Última actualización» en la parte superior.

## 10. Contacto

**Responsable:** Danieth
**País:** Venezuela
**Correo de soporte y privacidad:** [danieth.contact@gmail.com](mailto:danieth.contact@gmail.com)

---

## Anexo para Play Console — «Seguridad de los datos» (modelo actual sin servidor)

Referencia directa para rellenar el formulario de Data Safety en Google Play Console para la versión actual (`v250`, clave BYOK opcional del atleta, `com.danieth.bia`).

| Tipo de dato (Play) | ¿Se recopila? | ¿Se comparte? | Notas |
| --- | --- | --- | --- |
| Salud y fitness → Actividad física | Sí, opcional (solo si se usa Bía) | Con el proveedor de IA elegido (Google u OpenAI) | Entrenos, peso y comidas enviados como contexto al proveedor elegido por el usuario. No se usa para publicidad ni analítica. |
| Audio → Grabaciones de voz | Sí, opcional (solo al activar el micrófono con Bía) | Proveedor de IA elegido (Google u OpenAI) | Flujo efímero en tiempo real; la app no almacena grabaciones. |
| Fotos y videos → Fotos | Sí, opcional (solo al escanear comida) | Proveedor de IA elegido | Imagen comprimida en memoria; nunca se guarda. |
| Información personal → Nombre | Opcional | Proveedor de IA elegido, como contexto | Solo si el atleta escribe su nombre en Recuerdos/Perfil. |
| Ubicación, contactos, pagos, identificadores de dispositivo | No | No | — |

- **¿Datos cifrados en tránsito?** Sí (HTTPS / WSS / WebRTC).
- **¿El usuario puede solicitar/realizar el borrado?** Sí, directamente desde la app (sección 7).
- **Finalidad:** funcionalidad de la app. Sin publicidad, sin analítica, sin venta de datos.
