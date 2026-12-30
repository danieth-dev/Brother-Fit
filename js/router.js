/* Router por hash:  #/progress/3  ->  vista "progress" con params ['3'].
 * Cada vista recibe un <section> nuevo (sus listeners y temporizadores se descartan con él). */
import * as home from './views/home.js';
import * as workout from './views/workout.js';
import * as history from './views/history.js';
import * as progress from './views/progress.js';
import * as creatine from './views/creatine.js';
import * as settings from './views/settings.js';
import * as appearance from './views/appearance.js';
import * as agent from './views/agent.js';
import * as meals from './views/meals.js';
import * as onboarding from './views/onboarding.js';
import { isModuleOn } from './store.js';
import { esc, go, toast } from './utils/dom.js';
import { syncSegsIn } from './utils/seg-swipe.js';

const MODULE_GUARD = {
  creatine: { key: 'modCreatina', name: 'Creatina' },
  meals: { key: 'modComidas', name: 'Comidas' },
  agent: { key: 'modBia', name: 'Asistente Bía' },
};

const routes = { '': home, workout, history, progress, creatine, settings, appearance, agent, meals, onboarding };
const tabOf = { history: '', creatine: '', settings: '', appearance: '', meals: '', onboarding: '', agent: 'workout' };
const titleOf = {
  '': 'Inicio',
  workout: 'Entreno',
  history: 'Historial',
  progress: 'Progreso',
  creatine: 'Creatina',
  settings: 'Ajustes',
  appearance: 'Aspecto',
  agent: 'Bía',
  meals: 'Comidas',
  onboarding: 'Bienvenida',
};
let token = 0;
let mounted = false;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export async function renderRoute() {
  const [name = '', ...params] = location.hash.replace(/^#\/?/, '').split('/');
  const guard = MODULE_GUARD[name];
  if (guard && !isModuleOn(guard.key)) {
    toast(`Activa ${guard.name} en Ajustes › Módulos para usarla.`);
    go('/');
    return;
  }
  const view = routes[name] || home;
  const mine = ++token;

  const section = document.createElement('section');
  section.className = 'view';
  try {
    await view.render(section, params);
  } catch (err) {
    console.error(err);
    section.innerHTML = `<p class="error">Algo salió mal: ${esc(err.message)}</p>`;
  }
  if (mine !== token) return; // el usuario ya navegó a otra pantalla

  const app = document.getElementById('app');
  const routeKey = routes[name] ? name : '';
  const active = routes[name] ? (tabOf[name] ?? name) : '';

  const applySwap = () => {
    app.replaceChildren(section);
    syncSegsIn(section);
    window.scrollTo(0, 0);
    document.title = routeKey === 'agent' ? 'Bía' : `${titleOf[routeKey]} · Bía`;
    document.body.classList.toggle('in-agent-view', name === 'agent');
    document.body.classList.toggle('in-onboarding', name === 'onboarding');
    const tabbar = document.querySelector('.tabbar');
    if (tabbar) tabbar.hidden = (name === 'onboarding');
    document.querySelectorAll('.tabbar a').forEach((a) => {
      if (a.dataset.tab === active) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  };

  const canTransition = mounted && typeof document.startViewTransition === 'function' && !prefersReducedMotion();
  mounted = true;

  if (!canTransition) {
    applySwap();
    return;
  }

  // Evita doble fade (CSS .view + ::view-transition-new) sin quitar la clase estructural .view.
  section.classList.add('view--vt');
  try {
    const vt = document.startViewTransition(applySwap);
    vt.finished.finally(() => {
      if (!document.activeElement || document.activeElement === document.body) {
        app?.focus?.({ preventScroll: true });
      }
    });
  } catch {
    applySwap();
  }
}

export function startRouter() {
  window.addEventListener('hashchange', renderRoute);
  return renderRoute();
}
