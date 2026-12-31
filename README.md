# Bía

**Mide tu entrenamiento con datos reales. Sin ruido, sin ataduras.**

Bía es una aplicación de entrenamiento personal nacida de la práctica real en el gimnasio. Parte de una idea simple: **lo que no se mide no se mejora**. Su objetivo es que cualquier persona pueda registrar lo que hace, entender su progreso con datos claros y ver, con hechos, que está mejorando.

Bía es también el nombre de tu compañera dentro de la app, y todo el concepto se apoya en cuatro pilares: **dormir bien, comer bien, hacer ejercicio y no estresarse**.

- **Tus datos son tuyos:** funciona directamente en tu dispositivo, sin pedirte cuenta, y te permite exportar tu historial cuando quieras para llevártelo a donde prefieras. No busca retenerte.
- **Progreso real, no sensaciones:** te ayuda a distinguir tu nivel habitual de un buen o mal día, con métricas claras de fuerza, volumen, suplementación y peso corporal.
- **IA opcional como impulso:** puedes hablar o chatear con Bía para apoyarte mientras entrenas, pero la app cumple su propósito al 100 % sin necesidad de usar IA.

## Qué incluye

- **Entrenamiento rápido:** registra series (peso, repeticiones y esfuerzo/RIR) con autocompletado de tu última serie, cronómetro de sesión y un temporizador de descanso siempre visible en pantalla.
- **Progreso real:** mira tus récords, gráficos de fuerza estimada (1RM) y volumen, y tu nivel habitual (la mediana de tus últimas sesiones) para saber si de verdad estás avanzando sin dejarte engañar por un día bueno o malo.
- **Anatomía y ejercicios:** catálogo de ejercicios con mapa anatómico interactivo para entender qué músculos trabajas, además de poder crear tus propios ejercicios.
- **Creatina, peso corporal y comidas:** registro de creatina en un toque con racha y calendario mensual, seguimiento de peso corporal y registro de comidas.
- **Asistente Bía (opcional):** compañera por voz o chat que conoce tu contexto y puede ayudarte a registrar o consultar tu entrenamiento sin soltar las pesas.
- **Respaldos y portabilidad:** exporta e importa todo tu historial en JSON o CSV (además de poder importar desde apps como Strong, Hevy o FitNotes) para llevarte tus datos cuando quieras.

## Estructura del proyecto

La app sigue una arquitectura sin frameworks y con dependencias en un solo sentido (**vistas → interfaz/voz → servicios → base de datos**):

```text
index.html            Punto de entrada y barra de navegación
manifest.webmanifest  Nombre, colores e iconos de la app instalada (PWA)
sw.js                 Service Worker para funcionar sin conexión
css/                  Tokens de diseño (tokens.css), estilos base y componentes
fonts/                Tipografías locales
icons/                Iconos PNG y SVG
fixtures/             Datos de ejemplo cuando la base local está vacía
js/
  main.js             Arranque: BD, datos iniciales, ajustes, router y Service Worker
  router.js           Navegación entre pantallas por hash (#/workout, #/progress/3…)
  db.js               Único módulo que accede a IndexedDB (esquema y migraciones)
  store.js            Ajustes del usuario en memoria y persistencia
  app-info.js         Metadatos y versión de la aplicación
  views/              Pantallas (inicio, entreno, historial, progreso, creatina, comidas, Bía, ajustes, apariencia, bienvenida)
  services/           Lógica de negocio, cálculos de progreso/esfuerzo, respaldos, nutrición y asistente (bia/)
  voice/              Adaptador de voz en tiempo real
  utils/              Piezas de interfaz compartidas y utilidades puras (fechas, unidades, eventos, gráficos)
tests/                Pruebas automáticas de lógica y reglas de arquitectura
scripts/              Scripts de empaquetado web para Capacitor
android/              Proyecto nativo de Android (Capacitor)
docs/                 Política de privacidad y evidencia científica del catálogo anatómico
```

## Cómo usarla

- **Android (Google Play Store):** el proyecto está preparado para publicarse en Play Store como `com.danieth.bia`.
- **Web (PWA):** también puede instalarse directamente desde el navegador (Chrome en Android o Safari en iOS) para usarla a pantalla completa y sin conexión.

## Desarrollo y pruebas

La app funciona en HTML, CSS y JavaScript puro, sin paso de compilación.

**1. Correr en local** (necesario para que funcione el Service Worker):

```bash
python -m http.server 8123
```

Abre `http://localhost:8123`. Si la base local está vacía, cargará datos de ejemplo automáticamente.

**2. Ejecutar pruebas** (solo requiere Node.js):

```bash
npm test
```

Las pruebas con IndexedDB (esfuerzo, Bía y respaldo) están en `rpe-test.html` desde el servidor local.

**3. Sincronizar proyecto Android (Capacitor):**

```bash
npm install
npm run cap:sync
npm run cap:open
```

## Tus datos y privacidad

- **Almacenamiento local:** tus entrenamientos, creatina, peso y comidas se guardan en tu dispositivo (IndexedDB).
- **Sin ataduras:** puedes exportar e importar todo tu historial desde **Ajustes** en JSON o CSV. Si borras los datos del sitio o cambias de teléfono sin exportar antes, esa información no se puede recuperar.
- **Política de privacidad:** consulta qué se guarda y qué se envía si decides usar la IA en [docs/politica-privacidad.md](docs/politica-privacidad.md).

## Documentación técnica

- [SISTEMA.md](SISTEMA.md): pantallas, reglas de negocio, modelo de datos y funcionamiento de Bía.
- [DESIGN.md](DESIGN.md): sistema visual, tokens de color, tipografía y componentes.
- [PRODUCT.md](PRODUCT.md): propósito, público y principios de producto.

## Licencia

Este proyecto se distribuye bajo la licencia **GNU General Public License v3.0 (GPL-3.0)**. Puedes consultar el texto completo en el archivo [LICENSE](LICENSE).
