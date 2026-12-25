/* Hoja de anatomía muscular: interacción, encuadre unificado, zoom y giro entre vistas.
 * La geometría SVG y etiquetas viven en anatomy-svg.js. */
import { muscleAnatomy, anatomyZones, joinSpanish } from '../services/anatomy.js';
import { esc } from './dom.js';
import { bindSheetDrag } from './sheet-drag.js';
import { FRONT_IDS, SIDE_IDS, BACK_IDS, DEEP_ZONES, ZONE_LABELS, ANATOMY_SVG } from './anatomy-svg.js';

const CLOSE_MS = 280;

let sheet;
let panel;
let titleEl;
let bodyEl;

function ensureSheet() {
  if (sheet) return;
  sheet = document.createElement('div');
  sheet.className = 'picker-sheet anatomy-sheet';
  sheet.hidden = true;
  sheet.innerHTML = `
    <button type="button" class="picker-backdrop" aria-label="Cerrar"></button>
    <div class="picker-panel" role="dialog" aria-modal="true" aria-labelledby="anat-sheet-title" tabindex="-1">
      <div class="rest-sheet-grabber" aria-hidden="true"><span></span></div>
      <div class="picker-head anat-head">
        <p class="picker-title" id="anat-sheet-title"></p>
        <span class="anat-head-group" hidden></span>
      </div>
      <div class="anat-sheet-body"></div>
    </div>`;
  document.body.append(sheet);
  panel = sheet.querySelector('.picker-panel');
  titleEl = sheet.querySelector('#anat-sheet-title');
  bodyEl = sheet.querySelector('.anat-sheet-body');

  sheet.querySelector('.picker-backdrop').addEventListener('click', () => closeAnatomySheet());
  sheet.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); closeAnatomySheet(); }
  });
  window.addEventListener('hashchange', () => closeAnatomySheet({ immediate: true }));
  bindSheetDrag({
    sheet,
    panel,
    backdrop: sheet.querySelector('.picker-backdrop'),
    zones: [sheet.querySelector('.rest-sheet-grabber'), sheet.querySelector('.picker-head')],
    onClose: () => closeAnatomySheet({ immediate: true }),
  });
}

function cap(str) {
  return str ? str[0].toUpperCase() + str.slice(1) : '';
}

const BASE_VB = { x: 24, y: 18, w: 144, h: 270, cx: 96, cy: 153 };
const SWIPE_EDGE_GUARD = 24;

function bindNaturalZoom(frame, svg, { onSwipe } = {}) {
  const MIN = 1;
  const MAX = 3.0;
  const ptrs = new Map();
  let scale = 1;
  let tx = 0;
  let ty = 0;
  let userZoomed = false;
  let animRaf = 0;
  let renderRaf = 0;
  let lastDist = 0;
  let lastMid = null;
  let dragStart = null;
  let didDrag = false;
  let lastTapAt = 0;
  let lastTapPt = null;

  const pxPerUnit = (s = scale) => {
    const rect = frame.getBoundingClientRect();
    const vw = BASE_VB.w / s;
    const vh = BASE_VB.h / s;
    return {
      rect,
      ppu: Math.min(rect.width / vw, rect.height / vh) || 1,
      vw,
      vh,
    };
  };

  const clampVals = (s, x, y) => {
    const cs = Math.max(MIN, Math.min(MAX, s));
    if (cs <= 1.02) return { s: 1, x: 0, y: 0 };
    const maxX = BASE_VB.w * 0.45 * (1 - 1 / cs);
    const maxY = BASE_VB.h * 0.48 * (1 - 1 / cs);
    return {
      s: cs,
      x: Math.max(-maxX, Math.min(maxX, x)),
      y: Math.max(-maxY, Math.min(maxY, y)),
    };
  };

  const flushVb = () => {
    renderRaf = 0;
    const vw = BASE_VB.w / scale;
    const vh = BASE_VB.h / scale;
    const vx = BASE_VB.cx - vw / 2 - tx;
    const vy = BASE_VB.cy - vh / 2 - ty;
    svg.setAttribute('viewBox', `${vx.toFixed(2)} ${vy.toFixed(2)} ${vw.toFixed(2)} ${vh.toFixed(2)}`);
    frame.classList.toggle('is-zoomed', userZoomed && scale > 1.02);
  };

  const scheduleVb = (immediate = false) => {
    if (immediate) {
      if (renderRaf) { cancelAnimationFrame(renderRaf); renderRaf = 0; }
      flushVb();
      return;
    }
    if (!renderRaf) renderRaf = requestAnimationFrame(flushVb);
  };

  const apply = (nextS, nextX, nextY, animate = false, immediate = false) => {
    if (animRaf) { cancelAnimationFrame(animRaf); animRaf = 0; }
    const target = clampVals(nextS, nextX, nextY);
    if (target.s <= 1.02) userZoomed = false;
    if (!animate) {
      scale = target.s; tx = target.x; ty = target.y;
      scheduleVb(immediate);
      return;
    }
    const startS = scale;
    const startX = tx;
    const startY = ty;
    const t0 = performance.now();
    const dur = 190;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const e = 1 - (1 - p) ** 3;
      scale = startS + (target.s - startS) * e;
      tx = startX + (target.x - startX) * e;
      ty = startY + (target.y - startY) * e;
      flushVb();
      if (p < 1) animRaf = requestAnimationFrame(step);
      else animRaf = 0;
    };
    animRaf = requestAnimationFrame(step);
  };

  const zoomAt = (nextScale, clientX, clientY, animate = false) => {
    const clampedS = Math.max(MIN, Math.min(MAX, nextScale));
    if (clampedS <= 1.02) { userZoomed = false; apply(1, 0, 0, animate); return; }
    userZoomed = true;
    const cur = pxPerUnit(scale);
    const nxt = pxPerUnit(clampedS);
    const curCx = BASE_VB.cx - tx;
    const curCy = BASE_VB.cy - ty;
    const dx = clientX - (cur.rect.left + cur.rect.width / 2);
    const dy = clientY - (cur.rect.top + cur.rect.height / 2);
    const svgX = curCx + dx / cur.ppu;
    const svgY = curCy + dy / cur.ppu;
    const nextCx = svgX - dx / nxt.ppu;
    const nextCy = svgY - dy / nxt.ppu;
    apply(clampedS, BASE_VB.cx - nextCx, BASE_VB.cy - nextCy, animate);
  };

  frame.addEventListener('pointerdown', (e) => {
    if (animRaf) { cancelAnimationFrame(animRaf); animRaf = 0; }
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    didDrag = false;
    if (ptrs.size === 1) {
      const fromEdge = e.clientX < SWIPE_EDGE_GUARD || e.clientX > window.innerWidth - SWIPE_EDGE_GUARD;
      dragStart = { x: e.clientX, y: e.clientY, tx, ty, fromEdge, t: performance.now() };
    } else if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      lastDist = Math.hypot(b.x - a.x, b.y - a.y);
      lastMid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      didDrag = true;
    }
  });

  frame.addEventListener('pointermove', (e) => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      if (lastDist > 0 && lastMid) {
        const { ppu } = pxPerUnit(scale);
        tx += (mid.x - lastMid.x) / ppu;
        ty += (mid.y - lastMid.y) / ppu;
        zoomAt(scale * (dist / lastDist), mid.x, mid.y, false);
      }
      lastDist = dist;
      lastMid = mid;
      didDrag = true;
    } else if (ptrs.size === 1 && dragStart && userZoomed && scale > 1.02) {
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      if (Math.hypot(dx, dy) > 5) {
        didDrag = true;
        const { ppu } = pxPerUnit(scale);
        apply(scale, dragStart.tx + dx / ppu, dragStart.ty + dy / ppu, false);
      }
    }
  });

  const endPtr = (e) => {
    if (!ptrs.has(e.pointerId)) return;
    const wasSingle = ptrs.size === 1;
    const startSnap = dragStart;
    ptrs.delete(e.pointerId);
    if (ptrs.size < 2) { lastDist = 0; lastMid = null; }
    if (ptrs.size === 1) {
      const [rem] = [...ptrs.values()];
      dragStart = { x: rem.x, y: rem.y, tx, ty, fromEdge: false, t: performance.now() };
    } else {
      dragStart = null;
    }
    if (wasSingle && startSnap && !startSnap.fromEdge && e.type === 'pointerup' && onSwipe) {
      const dx = e.clientX - startSnap.x;
      const dy = e.clientY - startSnap.y;
      const dt = performance.now() - startSnap.t;
      const swipeIdle = !userZoomed && Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.3;
      const flickZoomed = userZoomed && dt < 260 && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.8;
      if (swipeIdle || flickZoomed) {
        if (flickZoomed) apply(scale, startSnap.tx, startSnap.ty, false, true);
        didDrag = true;
        onSwipe(dx < 0 ? 1 : -1);
        return;
      }
    }
    if (wasSingle && !didDrag && e.type === 'pointerup') {
      const now = Date.now();
      if (lastTapPt && now - lastTapAt < 300 && Math.hypot(e.clientX - lastTapPt.x, e.clientY - lastTapPt.y) < 28) {
        zoomAt(scale > 1.15 ? 1 : 2.1, e.clientX, e.clientY, true);
        lastTapAt = 0;
        lastTapPt = null;
        didDrag = true;
      } else {
        lastTapAt = now;
        lastTapPt = { x: e.clientX, y: e.clientY };
      }
    }
  };
  frame.addEventListener('pointerup', endPtr);
  frame.addEventListener('pointercancel', endPtr);

  frame.addEventListener('wheel', (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.14 : 0.88;
    zoomAt(scale * factor, e.clientX, e.clientY, false);
  }, { passive: false });

  return {
    setFrame: (framePose, animate = false) => {
      userZoomed = false;
      if (!framePose) { apply(1, 0, 0, animate, !animate); return; }
      apply(framePose.s, framePose.tx, framePose.ty, animate, !animate);
    },
    wasDragged: () => didDrag,
  };
}

function initialView(zones) {
  const primaries = zones.enfasis.length ? zones.enfasis : zones.principal;
  const frontHits = primaries.filter((z) => FRONT_IDS.has(z)).length;
  const backHits = primaries.filter((z) => BACK_IDS.has(z)).length;
  return backHits > frontHits ? 'posterior' : 'frontal';
}

function zoneRole(id, zones) {
  if (zones.enfasis.includes(id)) return 'Énfasis';
  if (zones.principal.includes(id)) return 'Principal';
  if (zones.secundarios.includes(id)) return 'También trabaja';
  return 'En reposo';
}

export function openAnatomySheet(exerciseName, grupo = '') {
  const info = muscleAnatomy(exerciseName);
  const zones = anatomyZones(exerciseName);
  if (!info || !zones) return false;

  ensureSheet();
  titleEl.textContent = exerciseName;
  const groupPill = sheet.querySelector('.anat-head-group');
  if (groupPill) {
    groupPill.textContent = grupo || '';
    groupPill.hidden = !grupo;
  }

  const hasEnfasis = zones.enfasis.length > 0;
  const hasSec = info.secundarios.length > 0;
  const allActive = [...zones.enfasis, ...zones.principal, ...zones.secundarios];
  const hasDeep = allActive.some((z) => DEEP_ZONES.has(z));
  const hasFrontActive = allActive.some((z) => FRONT_IDS.has(z));
  const hasSideActive = allActive.some((z) => SIDE_IDS.has(z));
  const hasBackActive = allActive.some((z) => BACK_IDS.has(z));
  const startView = initialView(zones);
  const principalLine = info.enfasis
    ? `${cap(info.principal)} — énfasis en ${info.enfasis}`
    : cap(joinSpanish(info.principales));
  const svgSummary = hasSec
    ? `Mapa anatómico de ${exerciseName}: principal ${principalLine}; también trabajan ${joinSpanish(info.secundarios)}.`
    : `Mapa anatómico de ${exerciseName}: principal ${principalLine}.`;

  bodyEl.innerHTML = `
    <dl class="anat-details anat-details--top">
      <div class="anat-row">
        <dt>¿Qué estás trabajando?</dt>
        <dd>${esc(principalLine)}</dd>
      </div>
      ${hasSec ? `
        <div class="anat-row">
          <dt>También trabajan</dt>
          <dd>${esc(info.secundarios.map(cap).join(', '))}</dd>
        </div>` : ''}
    </dl>
    <div class="anat-diagram-card">
      <div class="anat-svg-frame">
        ${ANATOMY_SVG}
      </div>
      <div class="anat-inspect" aria-live="polite">
        <span class="anat-inspect-hint">Desliza para cambiar vista · doble toque para vista completa</span>
      </div>
      <div class="anat-legend" aria-hidden="true"></div>
      <div class="anat-view-switch" role="tablist" aria-label="Vista anatómica">
        <button type="button" class="anat-view-btn" role="tab" data-switch-view="frontal" aria-selected="${startView === 'frontal'}">
          <span>Frontal</span>
          ${hasFrontActive ? '<i class="anat-view-dot" aria-hidden="true"></i>' : ''}
        </button>
        <button type="button" class="anat-view-btn" role="tab" data-switch-view="perfil" aria-selected="false">
          <span>Perfil</span>
          ${hasSideActive ? '<i class="anat-view-dot" aria-hidden="true"></i>' : ''}
        </button>
        <button type="button" class="anat-view-btn" role="tab" data-switch-view="posterior" aria-selected="${startView === 'posterior'}">
          <span>Posterior</span>
          ${hasBackActive ? '<i class="anat-view-dot" aria-hidden="true"></i>' : ''}
        </button>
      </div>
    </div>
    ${info.nota ? `
      <dl class="anat-details anat-details--purpose">
        <div class="anat-row anat-row--purpose">
          <dt>¿Para qué sirve?</dt>
          <dd class="anat-purpose">${esc(info.nota)}</dd>
        </div>
      </dl>` : ''}`;

  const VIEW_ORDER = ['frontal', 'perfil', 'posterior'];
  let curView = startView;
  const frame = bodyEl.querySelector('.anat-svg-frame');
  const svg = bodyEl.querySelector('.anat-svg');
  const inspectEl = bodyEl.querySelector('.anat-inspect');
  const legendEl = bodyEl.querySelector('.anat-legend');
  svg.setAttribute('aria-label', svgSummary);
  let zoom;
  const mark = (ids, cls) => {
    for (const id of ids) {
      svg.querySelectorAll(`[data-zone="${id}"]`).forEach((node) => node.classList.add(cls));
    }
  };
  mark(zones.secundarios, 'is-secundario');
  mark(zones.principal, hasEnfasis ? 'is-principal' : 'is-principal-solo');
  mark(zones.enfasis, 'is-enfasis');

  const clearInspect = () => {
    svg.querySelectorAll('.is-inspected').forEach((n) => n.classList.remove('is-inspected'));
    inspectEl.innerHTML = '<span class="anat-inspect-hint">Desliza para cambiar vista · doble toque para vista completa</span>';
  };

  const updateLegend = (viewG) => {
    const vEnf = !!viewG.querySelector('.is-enfasis');
    const vPri = !!viewG.querySelector('.is-principal, .is-principal-solo');
    const vSec = !!viewG.querySelector('.is-secundario');
    const vDeep = !!viewG.querySelector('.anat-zone--deep.is-enfasis, .anat-zone--deep.is-principal, .anat-zone--deep.is-principal-solo, .anat-zone--deep.is-secundario');
    const items = [];
    if (vEnf) items.push('<span class="anat-legend-item"><i class="anat-swatch anat-swatch--enfasis"></i>Énfasis</span>');
    if (vPri) items.push(`<span class="anat-legend-item"><i class="anat-swatch ${hasEnfasis ? 'anat-swatch--principal' : 'anat-swatch--enfasis'}"></i>Principal</span>`);
    if (vSec) items.push('<span class="anat-legend-item"><i class="anat-swatch anat-swatch--sec"></i>También trabajan</span>');
    if (vDeep) items.push('<span class="anat-legend-item"><i class="anat-swatch anat-swatch--deep"></i>Profundo</span>');
    legendEl.innerHTML = items.length
      ? items.join('')
      : '<span class="anat-legend-item">Sin músculos activos en esta vista</span>';
  };

  const computeUnifiedFrame = () => {
    const views = [...svg.querySelectorAll('.anat-view')];
    views.forEach((g) => g.removeAttribute('hidden'));
    let minY = Infinity;
    let maxY = -Infinity;
    for (const el of svg.querySelectorAll('.is-enfasis, .is-principal, .is-principal-solo, .is-secundario')) {
      try {
        const b = el.getBBox();
        if (!b || (!b.width && !b.height)) continue;
        if (b.y < minY) minY = b.y;
        if (b.y + b.height > maxY) maxY = b.y + b.height;
      } catch {}
    }
    if (!Number.isFinite(minY)) return null;
    const padY = 48;
    const bh = Math.max(120, (maxY - minY) + padY * 2);
    const s = Math.max(1.15, Math.min(1.58, BASE_VB.h / bh));
    const cy = (minY + maxY) / 2;
    return { s, tx: 0, ty: BASE_VB.cy - cy };
  };

  let baseFrame = null;

  const setView = (view, dir = 0) => {
    curView = view;
    let activeG = null;
    svg.querySelectorAll('.anat-view').forEach((g) => {
      const match = g.dataset.view === view;
      g.classList.remove('anat-view--from-right', 'anat-view--from-left');
      g.toggleAttribute('hidden', !match);
      if (match) {
        activeG = g;
        if (dir > 0) g.classList.add('anat-view--from-right');
        else if (dir < 0) g.classList.add('anat-view--from-left');
      }
    });
    bodyEl.querySelectorAll('.anat-view-btn').forEach((btn) => {
      btn.setAttribute('aria-selected', String(btn.dataset.switchView === view));
    });
    if (activeG) updateLegend(activeG);
    clearInspect();
  };
  zoom = bindNaturalZoom(frame, svg, {
    onSwipe: (dir) => {
      const idx = VIEW_ORDER.indexOf(curView);
      const next = Math.max(0, Math.min(VIEW_ORDER.length - 1, idx + dir));
      if (next !== idx) setView(VIEW_ORDER[next], dir);
    },
  });

  bodyEl.querySelector('.anat-view-switch').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-switch-view]');
    if (!btn) return;
    const nextView = btn.dataset.switchView;
    const dir = Math.sign(VIEW_ORDER.indexOf(nextView) - VIEW_ORDER.indexOf(curView));
    if (nextView !== curView) setView(nextView, dir);
  });

  svg.addEventListener('click', (e) => {
    if (zoom.wasDragged()) return;
    const zone = e.target.closest('.anat-zone');
    if (!zone) { clearInspect(); return; }
    const id = zone.dataset.zone;
    const label = ZONE_LABELS[id] || id;
    const role = zoneRole(id, zones);
    svg.querySelectorAll('.is-inspected').forEach((n) => n.classList.remove('is-inspected'));
    svg.querySelectorAll(`[data-zone="${id}"]`).forEach((n) => n.classList.add('is-inspected'));
    inspectEl.innerHTML = `<span class="anat-inspect-name">${esc(label)}</span><span class="anat-inspect-role">${esc(role)}</span>`;
  });

  sheet.hidden = false;
  document.body.classList.add('picker-open');
  baseFrame = computeUnifiedFrame();
  setView(startView);
  zoom.setFrame(baseFrame, false);
  requestAnimationFrame(() => sheet.classList.add('open'));
  panel.focus({ preventScroll: true });
  return true;
}

export function closeAnatomySheet({ immediate = false } = {}) {
  if (!sheet || sheet.hidden) return;
  sheet.classList.remove('open');
  const hide = () => {
    if (sheet.classList.contains('open')) return;
    sheet.hidden = true;
    if (!document.querySelector('.picker-sheet.open')) document.body.classList.remove('picker-open');
  };
  if (immediate || matchMedia('(prefers-reduced-motion: reduce)').matches) hide();
  else setTimeout(hide, CLOSE_MS);
}
