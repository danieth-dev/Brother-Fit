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
import { esc } from './utils/dom.js';

const routes = { '': home, workout, history, progress, creatine, settings, appearance, agent, meals };
const tabOf = { history: '', creatine: '', settings: '', appearance: '', meals: '', agent: 'workout' };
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
};
let token = 0;
let mounted = false;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export async function renderRoute() {
  const [name = '', ...params] = location.hash.replace(/^#\/?/, '').split('/');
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
    window.scrollTo(0, 0);
    document.title = routeKey === 'agent' ? 'Bía' : `${titleOf[routeKey]} · Bía`;
    document.body.classList.toggle('in-agent-view', name === 'agent');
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

  // Evita doble fade (CSS .view + ::view-transition-new) durante la transición nativa.
  section.classList.remove('view');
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
