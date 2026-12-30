/**
 * settings view — High-Tech Athletic Settings Panel for Bía.
 * Groups: Preferencias, Asistente Bía, Datos y respaldo, Zona de riesgo.
 */

import { state, saveSettings, isModuleOn } from '../store.js';
import { importData, lastBackup, clearAllData, previewCsvImport, commitCsvImport } from '../services/backup.js';
import { ensureNotifyPermission, cancelWaterReminders, resumeWaterReminders } from '../services/water-reminders.js';
import { getActiveAgent, ensureWorkoutAgent } from '../voice/fit-agent.js';
import { toast, esc, num } from '../utils/dom.js';
import { formatCountdown } from '../utils/dates.js';
import { REST_ZONES, RIR_BONUS, WARMUP_ZONES } from '../services/session-plan.js';
import { icons } from '../utils/icons.js';
import { askConfirm } from '../utils/confirm-sheet.js';
import { showMemoriesPanel } from '../utils/memories-panel.js';
import { showConnectionPanel } from '../utils/connection-panel.js';
import { exportBackup, exportWorkoutsCsv } from '../utils/backup-export.js';
import { runLongWait } from '../utils/long-wait.js';
import { syncWakeLock, wakeLockSupported } from '../utils/wake-lock.js';
import { isNativeApp, getNativeNotifyPermission, requestNativeNotifyPermission } from '../utils/native.js';
import { APP_INFO } from '../app-info.js';

function formatRelativeBackup(ts) {
  if (!ts) {
    return {
      text: 'Sin respaldos previos',
      sub: 'Crea un respaldo para proteger tus datos en este teléfono',
      isOld: true,
      hasBackup: false,
    };
  }
  const diff = Date.now() - ts;
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const fullDate = new Date(ts).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' });

  if (days <= 0) {
    return {
      text: 'Último respaldo: hoy',
      sub: `${fullDate} · Tus datos se guardan solo en este teléfono`,
      isOld: false,
      hasBackup: true,
    };
  }
  if (days === 1) {
    return {
      text: 'Último respaldo: ayer',
      sub: `${fullDate} · Tus datos se guardan solo en este teléfono`,
      isOld: false,
      hasBackup: true,
    };
  }
  return {
    text: `Último respaldo: hace ${days} días`,
    sub: `${fullDate} · Tus datos se guardan solo en este teléfono`,
    isOld: days >= 7,
    hasBackup: true,
  };
}

export async function render(el) {
  const s = state.settings;
  const [backupTs, persisted] = await Promise.all([
    lastBackup(),
    navigator.storage?.persisted?.() ?? false,
  ]);

  const backupInfo = formatRelativeBackup(backupTs);

  const modeTextMap = {
    oscuro: 'Oscuro',
    claro: 'Claro',
    sistema: 'Sistema',
  };
  const activeModeText = modeTextMap[s.modo] || 'Oscuro';

  // Notificaciones, pantalla encendida y módulos visibles
  const native = isNativeApp();
  const notifState = native
    ? await getNativeNotifyPermission()
    : (typeof Notification !== 'undefined' ? Notification.permission : 'unsupported');
  const waterActive = s.aguaRecordatorios !== false;
  const wakeActive = s.pantallaEncendida !== false;
  const wakeOk = wakeLockSupported();
  const modCreatina = isModuleOn('modCreatina');
  const modComidas = isModuleOn('modComidas');
  const modBia = isModuleOn('modBia');
  const biaAuto = s.biaAutoConectar !== false;
  const isInstalledApp = native
    || window.matchMedia?.('(display-mode: standalone)').matches
    || window.navigator.standalone === true;

  el.innerHTML = `
    <header class="settings-head">
      <a class="settings-back-btn" href="#/" aria-label="Volver a Inicio">
        ${icons.chevronLeft({ size: 24 })}
      </a>
      <h1 class="settings-title">Ajustes</h1>
    </header>

    <div class="settings-view">
      <!-- 1. PREFERENCIAS -->
      <section class="settings-section">
        <h2 class="settings-section-title">Preferencias</h2>
        <div class="settings-card">
          <!-- Aspecto -->
          <a class="settings-row" href="#/appearance" id="row-appearance">
            <div class="settings-row-main">
              <span class="settings-row-label">Aspecto</span>
            </div>
            <div class="settings-row-val">
              <span class="settings-dot settings-dot--accent"></span>
              <span>${activeModeText}</span>
              ${icons.chevronRight({ size: 18, cls: 'icon-muted' })}
            </div>
          </a>

          <!-- Descanso entre series -->
          <button class="settings-row" type="button" id="row-rest-toggle">
            <div class="settings-row-main">
              <span class="settings-row-label">Descanso entre series</span>
              <span class="settings-row-sub">${s.descansoMode === 'auto' ? 'Se ajusta según tus repeticiones y tu esfuerzo' : 'Tiempo fijo por serie'}</span>
            </div>
            <div class="settings-row-val">
              <span>${s.descansoMode === 'auto' ? 'Automático' : `${s.descanso || 90}s fijo`}</span>
              ${icons.chevronRight({ size: 18, cls: 'icon-muted' })}
            </div>
          </button>

          <!-- Grilla de descanso automático -->
          ${
            s.descansoMode === 'auto'
              ? `
            <div class="settings-rest-grid">
              ${REST_ZONES.map((z) => `
              <div class="settings-rest-box">
                <p>${z.range} reps</p>
                <p class="val">${formatCountdown(z.secs)}</p>
              </div>`).join('')}
            </div>
            <p class="settings-rest-note">Cuentan las repeticiones que podías hacer: las hechas más las que te sobraban. Al fallo, +${RIR_BONUS[0]} s; a 1 del fallo, +${RIR_BONUS[1]} s. Calentamientos: ${formatCountdown(WARMUP_ZONES[0].secs)}, o ${formatCountdown(WARMUP_ZONES[1].secs)} con ${WARMUP_ZONES[1].range.replace('+', '')} repeticiones o más.</p>
          `
              : `
            <div class="settings-rest-presets" role="group" aria-label="Tiempos rápidos de descanso">
              ${[60, 90, 120, 180].map((sec) => `
                <button
                  type="button"
                  class="settings-rest-chip ${(s.descanso || 90) === sec ? 'is-active' : ''}"
                  data-rest-preset="${sec}"
                  aria-pressed="${(s.descanso || 90) === sec}"
                >${sec} s</button>
              `).join('')}
            </div>
            <div class="settings-inline-form">
              <span class="settings-inline-label">Segundos de descanso:</span>
              <input 
                id="input-descanso-manual" 
                type="number" 
                value="${s.descanso || 90}" 
                min="10" 
                max="900" 
                step="5"
                class="agent-rec-edit-input settings-number-input"
              >
              <button type="button" class="btn btn-primary settings-inline-btn" id="btn-save-manual-rest">
                Guardar
              </button>
            </div>
          `
          }

          <!-- Pantalla encendida al entrenar -->
          <div class="settings-row settings-row--static">
            <div class="settings-row-main">
              <span class="settings-row-label">Pantalla encendida al entrenar</span>
              <span class="settings-row-sub">${wakeOk ? 'Evita que el teléfono se bloquee con un entreno abierto' : 'Este dispositivo no permite mantener la pantalla encendida'}</span>
            </div>
            <button
              type="button"
              role="switch"
              class="settings-switch"
              id="switch-wake-lock"
              aria-checked="${wakeOk && wakeActive ? 'true' : 'false'}"
              aria-label="Activar o desactivar pantalla encendida al entrenar"
              ${wakeOk ? '' : 'disabled'}
            >
              <span class="settings-switch-thumb"></span>
            </button>
          </div>

          ${modCreatina ? `
          <!-- Recordatorio de agua -->
          <div class="settings-row settings-row--static">
            <div class="settings-row-main">
              <span class="settings-row-label">Recordatorio de agua</span>
              <span class="settings-row-sub">2 avisos suaves el mismo día de tu creatina</span>
            </div>
            <button 
              type="button" 
              role="switch" 
              class="settings-switch" 
              id="switch-water-reminders" 
              aria-checked="${waterActive ? 'true' : 'false'}"
              aria-label="Activar o desactivar recordatorio de agua"
            >
              <span class="settings-switch-thumb"></span>
            </button>
          </div>

          <!-- Cuándo avisar (si está activo) -->
          ${
            waterActive
              ? `
            <div class="settings-row settings-row--static">
              <div class="settings-row-main">
                <span class="settings-row-label">Cuándo avisar</span>
              </div>
              <div class="settings-row-val">
                <span class="muted">Tras registrar la creatina</span>
              </div>
            </div>
          `
              : ''
          }

          <!-- Estado de notificaciones -->
          <div class="settings-status-line">
            <span class="settings-dot ${notifState === 'granted' ? 'settings-dot--ok' : notifState === 'denied' ? 'settings-dot--danger' : 'settings-dot--warn'}"></span>
            <span>
              ${
                notifState === 'granted'
                  ? 'Notificaciones del teléfono permitidas'
                  : notifState === 'denied'
                  ? 'Notificaciones bloqueadas en los ajustes del teléfono'
                  : 'Toca el interruptor para permitir notificaciones'
              }
            </span>
          </div>
          ` : ''}
        </div>
      </section>

      <!-- 2. MÓDULOS -->
      <section class="settings-section">
        <h2 class="settings-section-title">Módulos</h2>
        <p class="settings-section-desc">
          Oculta lo que no usas. Tus datos no se borran y vuelven intactos si reactivas un módulo.
        </p>
        <div class="settings-card">
          <div class="settings-row settings-row--static">
            <div class="settings-row-main">
              <span class="settings-row-label">Creatina</span>
              <span class="settings-row-sub">Disco diario en Inicio, saturación y recordatorios de agua</span>
            </div>
            <button
              type="button"
              role="switch"
              class="settings-switch"
              id="switch-mod-creatina"
              aria-checked="${modCreatina ? 'true' : 'false'}"
              aria-label="Mostrar u ocultar módulo Creatina"
            >
              <span class="settings-switch-thumb"></span>
            </button>
          </div>

          <div class="settings-row settings-row--static">
            <div class="settings-row-main">
              <span class="settings-row-label">Comidas</span>
              <span class="settings-row-sub">Calorías, macros y escaneo de platos en Inicio</span>
            </div>
            <button
              type="button"
              role="switch"
              class="settings-switch"
              id="switch-mod-comidas"
              aria-checked="${modComidas ? 'true' : 'false'}"
              aria-label="Mostrar u ocultar módulo Comidas"
            >
              <span class="settings-switch-thumb"></span>
            </button>
          </div>

          <div class="settings-row settings-row--static">
            <div class="settings-row-main">
              <span class="settings-row-label">Asistente Bía</span>
              <span class="settings-row-sub">Voz en directo, chat y accesos en Entreno y Comidas</span>
            </div>
            <button
              type="button"
              role="switch"
              class="settings-switch"
              id="switch-mod-bia"
              aria-checked="${modBia ? 'true' : 'false'}"
              aria-label="Mostrar u ocultar módulo Asistente Bía"
            >
              <span class="settings-switch-thumb"></span>
            </button>
          </div>
        </div>
      </section>

      <!-- 3. ASISTENTE BÍA -->
      ${modBia ? `
      <section class="settings-section">
        <h2 class="settings-section-title">Asistente Bía</h2>
        <div class="settings-card">
          <button class="settings-row" type="button" id="btn-open-memories">
            <div class="settings-row-main">
              <span class="settings-row-label">Recuerdos</span>
              <span class="settings-row-sub">Lo que Bía recuerda de ti entre charlas</span>
            </div>
            <div class="settings-row-val">
              ${icons.chevronRight({ size: 18 })}
            </div>
          </button>

          <button class="settings-row" type="button" id="btn-open-connection">
            <div class="settings-row-main">
              <span class="settings-row-label">Conexión (IA opcional)</span>
              <span class="settings-row-sub">Tu clave de Gemini u OpenAI, proveedor y voz</span>
            </div>
            <div class="settings-row-val">
              ${icons.chevronRight({ size: 18 })}
            </div>
          </button>

          <div class="settings-row settings-row--static">
            <div class="settings-row-main">
              <span class="settings-row-label">Conectar al iniciar entreno</span>
              <span class="settings-row-sub">Lista para avisarte en los descansos (micrófono apagado)</span>
            </div>
            <button
              type="button"
              role="switch"
              class="settings-switch"
              id="switch-bia-autoconnect"
              aria-checked="${biaAuto ? 'true' : 'false'}"
              aria-label="Conectar Bía automáticamente al iniciar un entreno"
            >
              <span class="settings-switch-thumb"></span>
            </button>
          </div>
        </div>
      </section>
      ` : ''}

      <!-- 3. DATOS Y RESPALDO -->
      <section class="settings-section">
        <h2 class="settings-section-title">Datos y respaldo</h2>
        <p class="settings-section-desc">
          Todo se guarda solo en este teléfono. Haz respaldos periódicos para no perder tus entrenamientos, récords y recuerdos.
        </p>

        <div class="settings-card settings-card--stack">
          <div class="settings-backup-status">
            <span class="settings-dot settings-dot--top ${backupInfo.hasBackup && !backupInfo.isOld ? 'settings-dot--ok' : 'settings-dot--warn'}"></span>
            <div class="settings-row-main">
              <span class="settings-row-label">${esc(backupInfo.text)}</span>
              <span class="settings-row-sub">${esc(backupInfo.sub)}</span>
            </div>
          </div>

          <button 
            type="button" 
            class="settings-btn-primary ${backupInfo.isOld ? 'is-overdue' : ''}" 
            id="btn-create-backup"
          >
            ${icons.share({ size: 18 })} Crear respaldo
          </button>

          <label class="settings-btn-secondary">
            ${icons.upload({ size: 18 })} Restaurar un respaldo
            <input type="file" accept="application/json,.json" id="file-import-backup" hidden>
          </label>
        </div>

        <div class="settings-card settings-card--stack settings-card--mt">
          <div class="settings-row-main">
            <span class="settings-row-label">CSV y migración desde otras apps</span>
            <span class="settings-row-sub">Exporta tus entrenos para Excel o importa tu historial desde Strong, Hevy o FitNotes sin borrar tus datos actuales.</span>
          </div>

          <button type="button" class="settings-btn-secondary" id="btn-export-csv">
            ${icons.share({ size: 18 })} Exportar entrenos en CSV
          </button>

          <label class="settings-btn-secondary">
            ${icons.upload({ size: 18 })} Importar CSV de otra app
            <input type="file" accept=".csv,text/csv" id="file-import-csv" hidden>
          </label>
        </div>
      </section>

      <!-- PWA Install Prompt: solo en navegador, nunca cuando ya corre instalada -->
      ${
        state.installPrompt && !isInstalledApp
          ? `
        <section class="settings-section">
          <h2 class="settings-section-title">Aplicación</h2>
          <div class="settings-card settings-card--padded">
            <button class="settings-btn-primary" type="button" id="btn-install-app">
              Instalar en la pantalla de inicio
            </button>
          </div>
        </section>
      `
          : ''
      }

      <!-- 4. PRIVACIDAD Y SOPORTE -->
      ${
        APP_INFO.privacyUrl || APP_INFO.supportEmail
          ? `
        <section class="settings-section">
          <h2 class="settings-section-title">Privacidad y soporte</h2>
          <div class="settings-card">
            ${
              APP_INFO.privacyUrl
                ? `
              <a class="settings-row" href="${esc(isNativeApp() ? APP_INFO.privacyUrl : 'privacidad.html')}" target="_blank" rel="noopener noreferrer">
                <div class="settings-row-main">
                  <span class="settings-row-label">Política de privacidad</span>
                  <span class="settings-row-sub">Qué se guarda en tu teléfono y qué va a la IA</span>
                </div>
                <div class="settings-row-val">
                  ${icons.chevronRight({ size: 18, cls: 'icon-muted' })}
                </div>
              </a>
            `
                : ''
            }
            ${
              APP_INFO.supportEmail
                ? `
              <a class="settings-row" href="mailto:${esc(APP_INFO.supportEmail)}?subject=${encodeURIComponent('Soporte · Bía')}">
                <div class="settings-row-main">
                  <span class="settings-row-label">Soporte y contacto</span>
                  <span class="settings-row-sub">${esc(APP_INFO.supportEmail)}</span>
                </div>
                <div class="settings-row-val">
                  ${icons.chevronRight({ size: 18, cls: 'icon-muted' })}
                </div>
              </a>
            `
                : ''
            }
          </div>
        </section>
      `
          : ''
      }

      <!-- 5. ZONA DE RIESGO -->
      <section class="settings-section">
        <h2 class="settings-section-title is-danger">Zona de riesgo</h2>
        <div class="settings-card is-danger">
          <p class="settings-danger-text">
            Borra entrenamientos, creatina y recuerdos de este teléfono. No se puede deshacer, así que crea un respaldo antes.
          </p>
          <button class="settings-btn-danger" type="button" id="btn-danger-reset">
            ${icons.trash({ size: 18 })} Borrar todos los datos
          </button>
        </div>
      </section>

      <footer class="settings-about">
        <p class="settings-about-brand">Bía · ${esc(APP_INFO.slogan)}</p>
        <p class="settings-about-note">Orientación general de entrenamiento y nutrición; no sustituye consejo médico.</p>
      </footer>
    </div>
  `;

  // --- Event Handlers ---

  // 1. Descanso: alternar auto / manual
  el.querySelector('#row-rest-toggle')?.addEventListener('click', async () => {
    const nextMode = s.descansoMode === 'auto' ? 'manual' : 'auto';
    await saveSettings({ descansoMode: nextMode });
    toast(nextMode === 'auto' ? 'Descanso automático activado' : 'Descanso manual activado');
    await render(el);
  });

  // Presets rápidos de descanso manual
  el.querySelectorAll('[data-rest-preset]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const val = Number(btn.dataset.restPreset);
      if (!val) return;
      await saveSettings({ descanso: val });
      toast(`Descanso fijado en ${val} segundos`);
      await render(el);
    });
  });

  // Guardar descanso manual
  el.querySelector('#btn-save-manual-rest')?.addEventListener('click', async () => {
    const input = el.querySelector('#input-descanso-manual');
    const val = Math.round(num(input?.value));
    if (!(val >= 10 && val <= 900)) {
      toast('Usa un valor entre 10 y 900 segundos.');
      return;
    }
    await saveSettings({ descanso: val });
    toast(`Descanso fijado en ${val} segundos`);
    await render(el);
  });

  // 2a. Switch de pantalla encendida al entrenar
  el.querySelector('#switch-wake-lock')?.addEventListener('click', async () => {
    if (!wakeOk) return;
    const next = !wakeActive;
    await saveSettings({ pantallaEncendida: next });
    await syncWakeLock(Boolean(state.activeWorkoutId) && next);
    toast(next ? 'Pantalla encendida al entrenar activada' : 'Pantalla encendida al entrenar apagada');
    await render(el);
  });

  // 2. Switch de agua
  const waterSwitch = el.querySelector('#switch-water-reminders');
  waterSwitch?.addEventListener('click', async () => {
    const next = !waterActive;
    await saveSettings({ aguaRecordatorios: next });
    if (next) {
      const perm = native ? await requestNativeNotifyPermission() : await ensureNotifyPermission();
      if (perm === 'denied') {
        toast('El teléfono bloqueó las notificaciones. Actívalas en ajustes del sistema.');
      } else if (perm === 'unsupported') {
        toast('Este dispositivo no admite notificaciones locales.');
      } else {
        await resumeWaterReminders({ native });
        toast('Recordatorios de agua activados');
      }
    } else {
      await cancelWaterReminders();
      toast('Recordatorios de agua apagados');
    }
    await render(el);
  });

  // 2b. Switches de módulos ocultables (sin borrar datos)
  el.querySelector('#switch-mod-creatina')?.addEventListener('click', async () => {
    const next = !modCreatina;
    await saveSettings({ modCreatina: next });
    if (!next) await cancelWaterReminders();
    else if (waterActive) await resumeWaterReminders();
    toast(next ? 'Creatina activada' : 'Creatina ocultada (tus datos siguen guardados)');
    await render(el);
  });

  el.querySelector('#switch-mod-comidas')?.addEventListener('click', async () => {
    const next = !modComidas;
    await saveSettings({ modComidas: next });
    toast(next ? 'Comidas activadas' : 'Comidas ocultadas (tus datos siguen guardados)');
    await render(el);
  });

  el.querySelector('#switch-mod-bia')?.addEventListener('click', async () => {
    const next = !modBia;
    await saveSettings({ modBia: next });
    if (!next) getActiveAgent()?.disconnect?.();
    toast(next ? 'Asistente Bía activado' : 'Asistente Bía ocultado (tus recuerdos siguen guardados)');
    await render(el);
  });

  // 3. Abrir Recuerdos
  el.querySelector('#btn-open-memories')?.addEventListener('click', () => {
    showMemoriesPanel(getActiveAgent(), { onChange: () => render(el) });
  });

  // 4. Abrir Conexión y API key
  el.querySelector('#btn-open-connection')?.addEventListener('click', () => {
    showConnectionPanel(getActiveAgent(), { onChange: () => render(el) });
  });

  // 4b. Switch de auto-conexión al entrenar
  el.querySelector('#switch-bia-autoconnect')?.addEventListener('click', async () => {
    const next = !biaAuto;
    await saveSettings({ biaAutoConectar: next });
    if (next && state.activeWorkoutId) ensureWorkoutAgent().catch(() => {});
    toast(next ? 'Bía se conectará al iniciar cada entreno' : 'Conexión automática de Bía desactivada');
    await render(el);
  });

  // 5. Crear respaldo
  const backupBtn = el.querySelector('#btn-create-backup');
  backupBtn?.addEventListener('click', () => runLongWait({
    button: backupBtn,
    busyText: 'Creando respaldo…',
    task: async () => {
      try {
        const r = await exportBackup();
        if (r.mode === 'cancelled') return;
        toast(r.mode === 'share' ? 'Respaldo compartido' : 'Respaldo guardado con éxito');
        await render(el);
      } catch (e) {
        toast('No se pudo respaldar: ' + e.message);
      }
    },
  }));

  // 6. Restaurar respaldo
  el.querySelector('#file-import-backup')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ok = await askConfirm({
      title: 'Restaurar respaldo',
      body: 'Se reemplazarán todos los entrenamientos, marcas y recuerdos con los de este archivo. No se puede deshacer.',
      confirmLabel: 'Restaurar datos',
      danger: true,
    });
    if (!ok) {
      e.target.value = '';
      return;
    }
    try {
      await importData(file);
      location.reload();
    } catch (err) {
      toast('Archivo no válido: ' + err.message);
      e.target.value = '';
    }
  });

  // 6b. Exportar entrenos en CSV
  const csvBtn = el.querySelector('#btn-export-csv');
  csvBtn?.addEventListener('click', () => runLongWait({
    button: csvBtn,
    busyText: 'Exportando CSV…',
    task: async () => {
      try {
        const r = await exportWorkoutsCsv();
        if (r.mode === 'cancelled') return;
        toast(r.mode === 'share' ? 'CSV compartido' : 'Entrenos exportados en CSV');
      } catch (err) {
        toast('No se pudo exportar el CSV: ' + err.message);
      }
    },
  }));

  // 6c. Importar CSV desde Strong / Hevy / FitNotes (aditivo, con vista previa)
  el.querySelector('#file-import-csv')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await previewCsvImport(file);
      const ok = await askConfirm({
        title: `Importar desde ${parsed.formatLabel}`,
        body: 'Se añadirán a tu historial actual sin borrar ningún dato existente.',
        stats: [
          { value: String(parsed.totalWorkouts), label: parsed.totalWorkouts === 1 ? 'entreno' : 'entrenos' },
          { value: String(parsed.totalSets), label: parsed.totalSets === 1 ? 'serie' : 'series' },
          { value: String(parsed.newExercises.length), label: parsed.newExercises.length === 1 ? 'ej. nuevo' : 'ej. nuevos' },
        ],
        confirmLabel: 'Importar historial',
        cancelLabel: 'Cancelar',
        danger: false,
        stacked: true,
      });
      if (ok) {
        const res = await commitCsvImport(parsed);
        toast(`Importados ${res.workoutsAdded} entrenos y ${res.setsAdded} series desde ${parsed.formatLabel}`);
        await render(el);
      }
    } catch (err) {
      toast(err.message || 'No se pudo leer el archivo CSV.', { tone: 'warn' });
    }
    e.target.value = '';
  });

  // 7. Instalar app
  el.querySelector('#btn-install-app')?.addEventListener('click', async () => {
    const p = state.installPrompt;
    if (!p) return;
    p.prompt();
    await p.userChoice;
    state.installPrompt = null;
    await render(el);
  });

  // 8. Zona de riesgo: Borrar datos con doble confirmación
  el.querySelector('#btn-danger-reset')?.addEventListener('click', async () => {
    const first = await askConfirm({
      title: 'Borrar todos los datos',
      body: 'Se eliminarán tus entrenamientos, historial, creatina, peso y recuerdos de este teléfono.',
      confirmLabel: 'Continuar',
      danger: true,
    });
    if (!first) return;

    const second = await askConfirm({
      title: '¿Estás 100% seguro?',
      body: 'Esta acción no se puede deshacer. Se recomienda crear un respaldo antes.',
      confirmLabel: 'Eliminar todo definitivamente',
      danger: true,
    });
    if (!second) return;

    try {
      localStorage.setItem('brother_fit_cleared', '1');
      await clearAllData();
      location.hash = '#/';
      location.reload();
    } catch (err) {
      toast('No se pudieron borrar los datos: ' + (err?.message || err));
    }
  });
}
