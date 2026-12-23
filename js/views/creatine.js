import {
  creatineSummary, logIntake, toggleTodayIntake,
  clearIntakesOn, intakesForDate, DOSE_G, SATURATION_DAYS,
} from '../services/creatine.js';
import { cancelWaterReminders } from '../services/water-reminders.js';
import { scheduleWaterForToday } from '../utils/native.js';
import { delegate, forms, toast, esc, num, fmtNum } from '../utils/dom.js';
import { formatMonth, formatLong, formatShort, todayISO, toISO } from '../utils/dates.js';
import { now } from '../utils/clock.js';
import { icons } from '../utils/icons.js';
import { creatineConfirmHtml } from '../utils/components.js';
import { askConfirm } from '../utils/confirm-sheet.js';

let view = null;
let slideDir = '';

const SWIPE_EDGE_GUARD = 24;
const SWIPE_AXIS_SLOP = 10;
const SWIPE_MIN_PX = 48;
const SWIPE_FLICK_PX = 28;
const SWIPE_FLICK_MS = 260;

const fMonthName = new Intl.DateTimeFormat('es', { month: 'long' });

const FASE_LABELS = {
  inicio:        'Iniciando',
  cargando:      'Cargando',
  saturando:     'Saturando',
  mantenimiento: 'Mantenimiento',
};

const FASE_DESC = {
  sin_iniciar:   'Registra tu toma diaria de 5 g. Sin fase de carga, el músculo se satura en unas 4 semanas.',
  inicio:        'La creatina empieza a acumularse en el músculo. Mantén la toma diaria para subir los depósitos.',
  cargando:      'Tus depósitos están entre el 25 % y el 50 %. Sigue constante para acercarte a la saturación.',
  saturando:     'Más de la mitad del depósito cubierto. Ya estás en la recta final hacia la saturación completa.',
  mantenimiento: 'Depósitos musculares saturados. Mantén tus 5 g diarios para sostener el nivel.',
};

function countMonthDays(y, m, map) {
  const days = new Date(y, m + 1, 0).getDate();
  let count = 0;
  for (let d = 1; d <= days; d++) {
    if (map.has(toISO(new Date(y, m, d)))) count++;
  }
  return count;
}

function monthCells(y, m, map) {
  const lead = (new Date(y, m, 1).getDay() + 6) % 7; // lunes primero
  const days = new Date(y, m + 1, 0).getDate();
  const today = todayISO();
  const cells = Array.from({ length: lead }, () => '<span class="creatine-day out" aria-hidden="true"></span>');

  for (let d = 1; d <= days; d++) {
    const iso = toISO(new Date(y, m, d));
    const entry = map.get(iso);
    const taken = Boolean(entry);
    const isToday = iso === today;
    const future = iso > today;
    const cls = ['creatine-day', taken && 'taken', isToday && 'today', future && 'future'].filter(Boolean).join(' ');

    if (future) {
      cells.push(`<button class="${cls}" type="button" disabled aria-label="${esc(formatLong(iso))}, futuro">${d}</button>`);
    } else {
      const label = `${formatLong(iso)}, ${taken ? `tomada (${fmtNum(entry.gramos)} g)` : 'sin toma'}`;
      cells.push(`<button class="${cls}" type="button" data-action="toggle-day" data-date="${iso}" aria-pressed="${taken}" aria-label="${esc(label)}">${d}</button>`);
    }
  }
  return cells.join('');
}

function protocolHeroCard(cr) {
  const sat = cr.saturacion;
  const pct = sat.porcentajeSaturacion;
  const isFull = sat.fase === 'mantenimiento';
  const faseLabel = pct === 0 ? 'Sin iniciar' : (FASE_LABELS[sat.fase] || 'Iniciando');
  const desc = pct === 0 ? FASE_DESC.sin_iniciar : (FASE_DESC[sat.fase] || FASE_DESC.inicio);
  const faltan = Math.max(0, SATURATION_DAYS - sat.diasEfectivos);
  const sub = isFull
    ? `${SATURATION_DAYS} de ${SATURATION_DAYS} días · nivel completo`
    : sat.diasEfectivos === 0
      ? `0 de ${SATURATION_DAYS} días · ~4 semanas para saturar`
      : `${sat.diasEfectivos} de ${SATURATION_DAYS} días · ${faltan === 1 ? 'falta 1 día' : `faltan ${faltan} días`} para saturar`;

  const rachaNum = cr.racha || 0;

  return `
    <section class="creatine-hero" aria-label="Resumen de creatina">
      <div class="creatine-sat">
        <div class="creatine-sat-top">
          <div class="creatine-sat-meta">
            <span class="creatine-sat-label">Saturación muscular</span>
            <span class="creatine-phase-badge ${isFull ? 'is-full' : ''}">${esc(faseLabel)}</span>
          </div>
          <span class="creatine-sat-pct num ${isFull ? 'is-full' : ''}">${pct}%</span>
        </div>

        <div class="creatine-sat-bar" role="progressbar" aria-label="Saturación muscular" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
          <div class="creatine-sat-fill ${isFull ? 'is-full' : ''}" style="--pct: ${pct}%"></div>
        </div>

        <p class="creatine-sat-sub num">${esc(sub)}</p>
        <p class="creatine-sat-desc">${esc(desc)}</p>
      </div>

      <div class="creatine-metrics">
        <div class="creatine-metric ${rachaNum > 0 ? 'is-active' : ''}">
          <span class="creatine-metric-val num">${rachaNum}</span>
          <span class="creatine-metric-lbl">${rachaNum === 1 ? 'día de racha' : 'días de racha'}</span>
        </div>
        <div class="creatine-metric">
          <span class="creatine-metric-val num">${cr.dias7}<span class="creatine-metric-den">/7</span></span>
          <span class="creatine-metric-lbl">últimos 7 días</span>
        </div>
        <div class="creatine-metric">
          <span class="creatine-metric-val num">${cr.dias30}<span class="creatine-metric-den">/30</span></span>
          <span class="creatine-metric-lbl">últimos 30 días</span>
        </div>
      </div>
    </section>
  `;
}

export async function render(el) {
  const cr = await creatineSummary();
  const g = DOSE_G;
  const today = todayISO();
  const current = new Date(now());
  if (!view) view = { y: current.getFullYear(), m: current.getMonth() };
  const isCurrent = view.y === current.getFullYear() && view.m === current.getMonth();

  const monthCount = countMonthDays(view.y, view.m, cr.map);
  const monthName = fMonthName.format(new Date(view.y, view.m, 1));
  const totalCount = cr.intakes.length;
  const calSummary = totalCount === 0
    ? 'Sin tomas registradas todavía'
    : `${monthCount} en ${monthName} · ${totalCount} en total`;

  const enterCls = slideDir === 'prev' ? ' is-from-prev' : slideDir === 'next' ? ' is-from-next' : '';
  slideDir = '';

  el.innerHTML = `
    <header class="page-head">
      <div class="page-head-row">
        <div class="page-head-title">
          <a class="head-back" href="#/" aria-label="Volver a Inicio">${icons.chevronLeft({ size: 24 })}</a>
          <h1>Creatina</h1>
        </div>
        <button
          class="creatine-today-btn ${cr.tomadaHoy ? 'is-taken' : ''}"
          data-action="toggle-today"
          type="button"
          aria-pressed="${cr.tomadaHoy}"
          aria-label="${cr.tomadaHoy ? `Tomada hoy (${fmtNum(cr.hoy.gramos)} g). Tocar para quitar` : `Pendiente hoy. Tocar para registrar ${fmtNum(g)} g`}"
        >
          <span class="creatine-today-icon" aria-hidden="true">${cr.tomadaHoy ? icons.check({ size: 16 }) : icons.plus({ size: 16 })}</span>
          <span class="creatine-today-text num">${cr.tomadaHoy ? `Hoy · ${fmtNum(cr.hoy.gramos)} g` : 'Tomar hoy'}</span>
        </button>
      </div>
    </header>

    ${protocolHeroCard(cr)}

    <section class="cal-card" aria-label="Registro de tomas en calendario">
      <div class="cal-swipe-zone">
        <div class="cal-head">
          <button class="btn-x" data-action="prev" type="button" aria-label="Mes anterior">${icons.chevronLeft({ size: 20 })}</button>
          <h2 class="cal-head-title">${esc(formatMonth(view.y, view.m))}</h2>
          <button class="btn-x" data-action="next" type="button" aria-label="Mes siguiente" ${isCurrent ? 'disabled' : ''}>${icons.chevronRight({ size: 20 })}</button>
        </div>
        <div class="creatine-cal${enterCls}">
          ${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d) => `<span class="creatine-dow" aria-hidden="true">${d}</span>`).join('')}
          ${monthCells(view.y, view.m, cr.map)}
        </div>
        <div class="cal-meta">
          <p class="cal-summary num">${esc(calSummary)}</p>
          <p class="cal-hint">Toca un día para editar · desliza entre meses</p>
        </div>
      </div>

      <details class="creatine-retro">
        <summary class="creatine-retro-trigger">
          <span class="creatine-retro-label">
            ${icons.plus({ size: 16 })}
            <span>Añadir toma pasada</span>
          </span>
          <span class="creatine-retro-chev" aria-hidden="true">${icons.chevronDown({ size: 18 })}</span>
        </summary>
        <form class="stack creatine-retro-form" data-form="manual">
          <div class="grid-2">
            <label class="field"><span>Día</span><input type="date" name="fecha" value="${today}" max="${today}" required></label>
            <label class="field"><span>Gramos</span><input name="cantidad" inputmode="decimal" value="${fmtNum(g)}" required></label>
          </div>
          <button class="btn btn-primary btn-block" type="submit">Guardar toma</button>
        </form>
      </details>
    </section>

    <details class="sci-facts-card">
      <summary class="sci-facts-trigger">
        <span>¿Cómo funciona la creatina?</span>
        <span class="sci-facts-chev" aria-hidden="true">${icons.chevronDown({ size: 20 })}</span>
      </summary>
      <div class="sci-facts-body">
        <div class="sci-fact-item">
          <span class="sci-fact-icon">${icons.clock({ size: 16 })}</span>
          <div><strong>28 días para saturar</strong><br>Sin fase de carga, los músculos tardan ~4 semanas con 3–5 g/día en alcanzar saturación completa.</div>
        </div>
        <div class="sci-fact-item">
          <span class="sci-fact-icon">${icons.bolt({ size: 16 })}</span>
          <div><strong>Fase de carga (opcional)</strong><br>20 g/día durante 5–7 días (4 tomas de 5 g) acelera la saturación si deseas acelerar el protocolo.</div>
        </div>
        <div class="sci-fact-item">
          <span class="sci-fact-icon">${icons.droplet({ size: 16 })}</span>
          <div><strong>Hidratación es crítica</strong><br>La creatina retiene agua intracelular. Añade al menos 500 ml extra de agua al día.</div>
        </div>
        <div class="sci-fact-item">
          <span class="sci-fact-icon">${icons.dumbbell({ size: 16 })}</span>
          <div><strong>Efectos demostrados</strong><br>+5–15 % en fuerza máxima, +10–20 % en capacidad de trabajo anaeróbico y mejor recuperación entre series.</div>
        </div>
        <div class="sci-fact-item">
          <span class="sci-fact-icon">${icons.coffee({ size: 16 })}</span>
          <div><strong>La cafeína no interfiere</strong><br>Los meta-análisis confirman que el café habitual no cancela la absorción ni los efectos.</div>
        </div>
        <div class="sci-fact-item">
          <span class="sci-fact-icon">${icons.calendar({ size: 16 })}</span>
          <div><strong>Días de descanso incluidos</strong><br>Tómala todos los días, entrenes o descanses, a la hora que mejor te acomode. La clave es la constancia diaria.</div>
        </div>
      </div>
    </details>
  `;

  const handleToggleToday = async (btn) => {
    if (cr.tomadaHoy) {
      const ok = await askConfirm({
        title: '¿Quitar la toma de hoy?',
        bodyHtml: creatineConfirmHtml(cr.intakes, todayISO(), 'Si la quitas, se rompe la racha y se cancela el aviso de agua.'),
        confirmLabel: 'Sí, quitar hoy',
      });
      if (!ok) return;
    }
    btn.disabled = true;
    const res = await toggleTodayIntake(g);
    if (res.taken) {
      const water = await scheduleWaterForToday(todayISO());
      await render(el);
      toast('Creatina registrada');
      if (water.reason === 'denied') {
        setTimeout(() => toast('Activa las notificaciones si quieres el recordatorio de agua.'), 4200);
      }
    } else {
      await render(el);
      toast('Toma de hoy quitada');
      cancelWaterReminders().catch(() => {});
    }
  };

  const handleToggleDay = async (btn) => {
    const iso = btn.dataset.date;
    if (!iso || iso > todayISO()) return;
    if (iso === todayISO()) {
      await handleToggleToday(btn);
      return;
    }

    if (cr.map.has(iso)) {
      const ok = await askConfirm({
        title: 'Quitar toma',
        bodyHtml: creatineConfirmHtml(cr.intakes, iso, 'Si la quitas, se borra del calendario y la racha se recalcula.'),
        confirmLabel: 'Quitar',
      });
      if (!ok) return;
      btn.disabled = true;
      await clearIntakesOn(iso);
      await render(el);
      toast(`Toma quitada · ${formatShort(iso)}`);
    } else {
      btn.disabled = true;
      await logIntake({ cantidad: g, fecha: iso });
      await render(el);
      toast(`Toma añadida · ${formatShort(iso)}`);
    }
  };

  const goPrevMonth = async () => {
    slideDir = 'prev';
    view = view.m === 0 ? { y: view.y - 1, m: 11 } : { y: view.y, m: view.m - 1 };
    await render(el);
  };

  const goNextMonth = async () => {
    if (isCurrent) return;
    slideDir = 'next';
    view = view.m === 11 ? { y: view.y + 1, m: 0 } : { y: view.y, m: view.m + 1 };
    await render(el);
  };

  const swipeZone = el.querySelector('.cal-swipe-zone');
  const calGrid = el.querySelector('.creatine-cal');
  let suppressClickUntil = 0;

  if (swipeZone && calGrid) {
    let drag = null;

    const resetGrid = (animate) => {
      calGrid.classList.toggle('is-snapping', animate);
      calGrid.style.transform = '';
      calGrid.style.opacity = '';
    };

    swipeZone.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
      if (e.target.closest('.cal-head button')) return;
      const fromEdge = e.clientX < SWIPE_EDGE_GUARD || e.clientX > window.innerWidth - SWIPE_EDGE_GUARD;
      if (fromEdge) return;
      calGrid.classList.remove('is-snapping', 'is-from-prev', 'is-from-next');
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), axis: '' };
    });

    swipeZone.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!drag.axis) {
        if (Math.hypot(dx, dy) < SWIPE_AXIS_SLOP) return;
        if (Math.abs(dx) > Math.abs(dy) * 1.2) {
          drag.axis = 'x';
          try { swipeZone.setPointerCapture(e.pointerId); } catch { /* ok */ }
        } else {
          drag = null;
          return;
        }
      }
      const blocked = isCurrent && dx < 0;
      const offset = blocked ? dx * 0.25 : Math.max(-140, Math.min(140, dx * 0.72));
      calGrid.style.transform = `translateX(${offset.toFixed(1)}px)`;
      if (!blocked) {
        calGrid.style.opacity = String(Math.max(0.55, 1 - Math.abs(dx) / 340));
      }
    });

    const finishDrag = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const snap = drag;
      drag = null;
      if (snap.axis !== 'x') return;

      suppressClickUntil = performance.now() + 260;
      const dx = e.clientX - snap.x;
      const dt = performance.now() - snap.t;
      const committed = e.type === 'pointerup' && (
        Math.abs(dx) >= SWIPE_MIN_PX || (dt <= SWIPE_FLICK_MS && Math.abs(dx) >= SWIPE_FLICK_PX)
      );

      if (committed && dx > 0) {
        goPrevMonth();
        return;
      }
      if (committed && dx < 0 && !isCurrent) {
        goNextMonth();
        return;
      }
      resetGrid(true);
    };

    swipeZone.addEventListener('pointerup', finishDrag);
    swipeZone.addEventListener('pointercancel', finishDrag);
  }

  delegate(el, {
    'toggle-today': handleToggleToday,
    'toggle-day': (btn) => {
      if (performance.now() < suppressClickUntil) return;
      handleToggleDay(btn);
    },
    prev: goPrevMonth,
    next: goNextMonth,
  });

  forms(el, {
    manual: async (f) => {
      const cantidad = num(f.elements.cantidad.value);
      if (!(cantidad > 0)) { toast('Escribe una cantidad válida.', { tone: 'warn' }); return; }
      const fecha = f.elements.fecha.value;
      const existing = await intakesForDate(fecha);
      if (existing.length) {
        toast('Ese día ya tiene una toma. Tócalo en el calendario si quieres quitarla.', { tone: 'warn' });
        return;
      }
      await logIntake({ cantidad, fecha });
      if (fecha === todayISO()) await scheduleWaterForToday(fecha);
      await render(el);
      toast('Creatina registrada');
    },
  });
}
