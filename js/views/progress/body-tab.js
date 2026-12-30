/* Pestaña de peso corporal dentro de Progreso: tarjeta actual, gráfica, formulario e historial. */
import { esc, num } from '../../utils/dom.js';
import { lineChart } from '../../utils/chart.js';
import { formatShort, todayISO, formatMedium, formatRelativeDays } from '../../utils/dates.js';
import { icons } from '../../utils/icons.js';
import { fromKg, fmtWeight } from '../../utils/units.js';
import { flowNumberHtml } from '../../utils/number-flow.js';
import { filterByRange } from '../../services/weekly-volume.js';

export function bodySectionHtml(body, unidad, bodyRange, rangePillsHtml) {
  const latest = body[body.length - 1];
  const latestWeight = latest ? fmtWeight(latest.peso, unidad) : '';
  const relTime = latest ? formatRelativeDays(latest.fecha) : '';
  const dateFmt = latest ? formatShort(latest.fecha) : '';

  const bodyPoints = filterByRange(body, bodyRange).map((b) => ({
    label: formatShort(b.fecha),
    value: Math.round(fromKg(b.peso, unidad) * 10) / 10,
  }));

  const todayFmt = formatMedium(todayISO());

  return `
    <div id="body-tab-pane">
      <!-- Tarjeta Último registro -->
      ${latest ? `
        <div class="body-hero-card">
          <p class="body-hero-sub">Último registro</p>
          <p class="body-hero-val">
            ${flowNumberHtml('body-weight', esc(latestWeight))} <span class="body-hero-unit">${esc(unidad)}</span>
          </p>
          <p class="body-hero-rel">${esc(dateFmt)} · ${esc(relTime)}</p>
        </div>
      ` : ''}

      <!-- Gráfico de peso corporal -->
      <div class="weekly-section-head">
        <h2 class="progress-section-label">Tendencia</h2>
        ${rangePillsHtml('body-range', bodyRange, body)}
      </div>
      <div class="chart-card chart-card--flush">
        <div class="chart-card-head">
          <span class="chart-card-title">Tendencia de peso</span>
          ${latest ? `<span class="chart-card-val">${esc(latestWeight)} ${esc(unidad)}</span>` : ''}
        </div>
        <div id="body-chart">
          ${lineChart(bodyPoints, { height: 180, desc: 'Peso corporal en el tiempo', unit: unidad })}
        </div>
        ${body.length <= 1 ? `
          <p class="chart-card-note">Con un solo registro no hay tendencia. Añade otro para ver cómo cambia.</p>
        ` : `
          <p class="chart-card-note">Historial de pesajes recientes en ${esc(unidad)}.</p>
        `}
      </div>

      <!-- Formulario Registrar Peso -->
      <section>
        <h2 class="progress-section-label">
          Registrar peso
        </h2>
        <form class="body-form-card" data-form="body">
          <div class="body-date-row">
            <span class="body-date-label">
              ${icons.calendar({ size: 19, stroke: 'var(--muted)' })}
              <span id="body-date-text">Hoy · ${todayFmt}</span>
            </span>
            <button type="button" class="body-change-date-btn" data-action="toggle-date-input">
              Cambiar día
            </button>
          </div>

          <div class="body-date-input-wrap" id="body-date-input-wrap" hidden>
            <input type="date" name="fecha" id="body-date-field" value="${todayISO()}" max="${todayISO()}">
          </div>

          <div class="body-input-row">
            <input 
              name="peso" 
              id="body-peso-input"
              inputmode="decimal" 
              autocomplete="off" 
              placeholder="${latestWeight || '0,0'}" 
              aria-label="Peso corporal" 
              class="body-weight-input"
            >
            <div class="seg unit-seg" role="group" aria-label="Unidad">
              <button type="button" data-action="unit-toggle" data-unit="kg" aria-pressed="${unidad === 'kg'}">KG</button>
              <button type="button" data-action="unit-toggle" data-unit="lb" aria-pressed="${unidad === 'lb'}">LB</button>
            </div>
          </div>

          <button type="submit" class="body-save-btn btn-block" id="btn-save-body" disabled>
            Escribe tu peso
          </button>
        </form>
      </section>

      <!-- Historial de pesajes -->
      <section>
        <h2 class="progress-section-label">
          Historial
        </h2>
        <div class="body-history-card" id="body-list-slot">
          ${body.length ? body.slice(-12).reverse().map((b) => `
            <div class="body-history-item">
              <div>
                <span class="body-history-val">${fmtWeight(b.peso, unidad)} ${esc(unidad)}</span>
                <span class="body-history-date">${esc(formatShort(b.fecha))}</span>
              </div>
              <button class="body-del-btn" data-action="del-body" data-id="${b.id}" type="button" aria-label="Borrar registro">
                ${icons.trash({ size: 18 })}
              </button>
            </div>
          `).join('') : `
            <div class="empty-note">
              No hay registros de peso corporal todavía.
            </div>
          `}
        </div>
      </section>
    </div>
  `;
}

export function setupBodyInputListener(root) {
  const input = root.querySelector('#body-peso-input');
  const btn = root.querySelector('#btn-save-body');
  if (input && btn) {
    const updateState = () => {
      const val = num(input.value);
      const valid = Number.isFinite(val) && val > 0 && val < 600;
      btn.disabled = !valid;
      btn.textContent = valid ? '+ Guardar peso corporal' : 'Escribe tu peso';
    };

    input.addEventListener('input', updateState);
    updateState();
  }

  const dateField = root.querySelector('#body-date-field');
  const dateText = root.querySelector('#body-date-text');
  if (dateField && dateText) {
    dateField.addEventListener('change', () => {
      const val = dateField.value || todayISO();
      const fmt = formatShort(val);
      dateText.textContent = val === todayISO() ? `Hoy · ${fmt}` : fmt;
    });
  }
}
