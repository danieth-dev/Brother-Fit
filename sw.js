/* Service worker de Bía.
 * Con red responde lo publicado y guarda una copia. Sin red usa esa copia.
 * Sube VERSION al publicar para que el teléfono suelte la caché anterior. */
const VERSION = 'v264';
const CACHE = `brother-ft-${VERSION}`;

const ASSETS = [
  './',
  './index.html',
  './privacidad.html',
  './manifest.webmanifest',
  './css/tokens.css',
  './css/base.css',
  './css/components/01-controles.css',
  './css/components/02-listas-chips.css',
  './css/components/03-inicio.css',
  './css/components/04-series-descanso.css',
  './css/components/05-segmento-isla-aviso.css',
  './css/components/06-creatina.css',
  './css/components/07-bia.css',
  './css/components/08-entreno.css',
  './css/components/09-detalle-entreno.css',
  './css/components/10-historial.css',
  './css/components/11-ajustes.css',
  './css/components/12-aspecto.css',
  './css/components/13-progreso.css',
  './css/components/14-comidas.css',
  './js/main.js',
  './js/db.js',
  './js/store.js',
  './js/router.js',
  './js/app-info.js',
  './js/utils/dates.js',
  './js/utils/dom.js',
  './js/utils/long-wait.js',
  './js/utils/bia-orb.js',
  './js/utils/number-flow.js',
  './js/utils/chart.js',
  './js/utils/icons.js',
  './js/utils/picker.js',
  './js/utils/picker-find.js',
  './js/utils/picker-creator.js',
  './js/utils/picker-voice.js',
  './js/utils/voice-input.js',
  './js/utils/text-match.js',
  './js/utils/exercise-editor.js',
  './js/utils/calendar.js',
  './js/utils/time-sheet.js',
  './js/utils/confirm-sheet.js',
  './js/utils/sheet-drag.js',
  './js/utils/rest-pill.js',
  './js/utils/rest-sheet.js',
  './js/utils/anatomy-svg.js',
  './js/utils/anatomy-sheet.js',
  './js/utils/backup-nudge.js',
  './js/utils/clock.js',
  './js/utils/set-line.js',
  './js/utils/units.js',
  './js/utils/seg-swipe.js',
  './js/utils/meal-scanner.js',
  './js/utils/components.js',
  './js/utils/agent-sheet.js',
  './js/utils/memories-panel.js',
  './js/utils/connection-panel.js',
  './js/utils/backup-export.js',
  './js/utils/events.js',
  './js/utils/image.js',
  './js/utils/report-sheet.js',
  './js/utils/wake-lock.js',
  './js/utils/native.js',
  './js/services/exercises.js',
  './js/services/workouts.js',
  './js/services/anatomy.js',
  './js/services/anatomy-catalog.js',
  './js/services/exercise-aliases.js',
  './js/services/voice-exercise.js',
  './js/services/creatine.js',
  './js/services/body.js',
  './js/services/meals.js',
  './js/services/nutrition.js',
  './js/services/food-catalog.js',
  './js/services/meal-ai.js',
  './js/services/muscle-groups.js',
  './js/services/session-plan.js',
  './js/services/templates.js',
  './js/services/progression.js',
  './js/services/habitual.js',
  './js/services/bodyweight.js',
  './js/services/bodyweight-progress.js',
  './js/services/timed.js',
  './js/services/seed.js',
  './js/services/backup.js',
  './js/services/csv-transfer.js',
  './js/services/bia/config.js',
  './js/services/bia/memory.js',
  './js/services/bia/text.js',
  './js/services/bia/tool-declarations.js',
  './js/services/bia/tools.js',
  './js/services/bia/context.js',
  './js/services/bia/prompt.js',
  './js/services/bia/reports.js',
  './js/voice/fit-agent.js',
  './js/voice/gemini-live.js',
  './js/voice/openai-realtime.js',
  './js/voice/pcm-player.js',
  './js/voice/pcm-recorder.js',
  './js/services/fit-chat.js',
  './js/services/water-reminders.js',
  './js/services/weekly-volume.js',
  './js/services/effort.js',
  './js/views/home.js',
  './js/views/workout.js',
  './js/views/workout/session.js',
  './js/views/workout/markup.js',
  './js/views/workout/rest.js',
  './js/views/workout/stopwatch.js',
  './js/views/workout/finish.js',
  './js/views/workout/voice-pick.js',
  './js/views/history.js',
  './js/views/progress.js',
  './js/views/progress/trend.js',
  './js/views/progress/habitual-strip.js',
  './js/views/progress/bodyweight.js',
  './js/views/progress/body-tab.js',
  './js/views/progress/weekly.js',
  './js/views/creatine.js',
  './js/views/meals.js',
  './js/views/onboarding.js',
  './js/views/settings.js',
  './js/views/appearance.js',
  './js/views/agent.js',
  './js/views/agent/key-setup.js',
  './js/views/agent/chat-markup.js',
  './js/views/agent/messages.js',
  './js/views/agent/chat-cards.js',
  './fonts/Barlow-Regular.woff2',
  './fonts/Barlow-Medium.woff2',
  './fonts/Barlow-SemiBold.woff2',
  './fonts/Barlow-Bold.woff2',
  './fonts/Barlow-ExtraBold.woff2',
  './fonts/BarlowCondensed-Regular.woff2',
  './fonts/BarlowCondensed-SemiBold.woff2',
  './fonts/BarlowCondensed-Bold.woff2',
  './fonts/BarlowCondensed-ExtraBold.woff2',
  './icons/icon.svg',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(ASSETS.map(async (url) => {
      const res = await fetch(new Request(url, { cache: 'reload' }));
      if (!res.ok) throw new Error(url);
      await cache.put(url, res);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k.startsWith('brother-ft-') && k !== CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(networkFirst(req));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = event.notification.data?.url || './#/';
  event.waitUntil((async () => {
    const all = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of all) {
      if (client.url.startsWith(self.registration.scope) && 'focus' in client) {
        await client.focus();
        if ('navigate' in client) {
          try { await client.navigate(target); } catch { /* ok */ }
        }
        return;
      }
    }
    if (clients.openWindow) await clients.openWindow(target);
  })());
});

/* Con red se usa lo publicado, sin la copia que el navegador guarda unos minutos.
 * La copia local solo entra si no hay conexión. */
async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(new Request(req.url, { cache: 'reload', credentials: 'same-origin' }));
    if (res.ok) cache.put(req, res.clone()).catch(() => {});
    return res;
  } catch {
    const cached = await cache.match(req, { ignoreSearch: true });
    if (cached) return cached;
    if (req.mode === 'navigate') return (await cache.match('./index.html')) || Response.error();
    return new Response('Sin conexión', { status: 503, statusText: 'Offline' });
  }
}
