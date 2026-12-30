/* Primera vez en Bía: elegir proveedor (Gemini u OpenAI), modelo de OpenAI y pegar la clave. */
import { setAgentConfig, OPENAI_VOICE_MODELS, MIN_KEY_LENGTH } from '../../services/bia/config.js';
import { icons } from '../../utils/icons.js';
import { toast, esc } from '../../utils/dom.js';


function keyField({ id, label, value, placeholder }) {
  return `
    <div class="field agent-key-field">
      <label class="field">
        <span>${label}</span>
        <div class="agent-key-input-wrap">
          <input id="${id}" type="password" value="${esc(value || '')}" placeholder="${placeholder}" autocomplete="off" spellcheck="false">
          <button type="button" class="agent-key-tool" data-vis="${id}" aria-label="Mostrar u ocultar clave" aria-pressed="false">Ver</button>
          <button type="button" class="agent-key-tool" data-paste="${id}" aria-label="Pegar clave desde el portapapeles">Pegar</button>
        </div>
      </label>
    </div>`;
}

function markup(config, provider, model) {
  const tab = (id, label) =>
    `<button type="button" class="agent-provider-tab ${provider === id ? 'is-active' : ''}" data-provider="${id}">${label}</button>`;
  const modelBtn = ({ id, label }) =>
    `<button type="button" class="agent-model-btn ${model === id ? 'is-active' : ''}" data-model="${id}">${label}</button>`;
  return `
    <div class="agent-setup-wrap">
      <header class="agent-setup-head">
        <a class="agent-back-btn" href="#/workout" aria-label="Volver a Entreno">
          ${icons.chevronLeft({ size: 24 })}
        </a>
        <div>
          <h1 class="agent-setup-title">Bía · Asistente IA</h1>
          <p class="agent-setup-sub">Opcional · usa tu propia clave de IA. Entreno, progreso, anatomía, creatina y comidas manuales funcionan completos sin configurar nada aquí.</p>
        </div>
      </header>

      <div class="agent-key-card">
        <div class="agent-provider-tabs">
          ${tab('gemini', 'Google Gemini')}
          ${tab('openai', 'OpenAI Realtime')}
        </div>

        <div id="section-prompt-gemini" ${provider === 'gemini' ? '' : 'hidden'}>
          <p class="agent-key-desc">
            Conexión directa con tu clave de Google AI Studio (voz <b>Aoede</b>). Tu clave se guarda solo en este teléfono.
          </p>
          <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" class="btn btn-block" id="btn-get-gemini-key">
            ${icons.bolt({ size: 18 })} Abrir Google AI Studio
          </a>
          ${keyField({ id: 'agent-gemini-input', label: 'Clave de Gemini (AIza...)', value: config.geminiKey, placeholder: 'AIza...' })}
        </div>

        <div id="section-prompt-openai" ${provider === 'openai' ? '' : 'hidden'}>
          <p class="agent-key-desc">
            Voz <b>Coral</b>: cálida, segura y natural. Conexión directa con tu propia clave de OpenAI.
          </p>
          <p class="agent-key-label">Modelo de voz:</p>
          <div class="agent-model-select">${OPENAI_VOICE_MODELS.map(modelBtn).join('')}</div>
          <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" class="btn btn-block" id="btn-get-openai-key">
            ${icons.bolt({ size: 18 })} Abrir OpenAI Platform
          </a>
          ${keyField({ id: 'agent-openai-input', label: 'Clave de OpenAI (sk-...)', value: config.openaiKey, placeholder: 'sk-...' })}
        </div>

        <button class="btn btn-primary btn-block agent-key-save" id="btn-save-key" type="button">
          Guardar y conectar en vivo
        </button>
        <a class="btn btn-quiet btn-block agent-key-skip" href="#/workout">
          Seguir sin IA
        </a>
        <p class="agent-key-note">
          Bía ofrece orientación general de entrenamiento y nutrición; no sustituye consejo médico. Puedes ocultar este módulo en <a href="#/settings">Ajustes › Módulos</a>.
        </p>
      </div>
    </div>`;
}

function selectOne(el, selector, active) {
  el.querySelectorAll(selector).forEach((b) => b.classList.toggle('is-active', b === active));
}

/** onSaved(): la clave quedó guardada; la pantalla abre la charla. */
export function renderKeySetup(el, config, { onSaved }) {
  let provider = config.provider || 'gemini';
  let model = config.openaiModel || OPENAI_VOICE_MODELS[0].id;
  el.innerHTML = markup(config, provider, model);

  el.querySelectorAll('.agent-provider-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      provider = tab.dataset.provider;
      selectOne(el, '.agent-provider-tab', tab);
      el.querySelector('#section-prompt-gemini').hidden = provider !== 'gemini';
      el.querySelector('#section-prompt-openai').hidden = provider === 'gemini';
    });
  });

  el.querySelectorAll('.agent-model-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      model = btn.dataset.model;
      selectOne(el, '.agent-model-btn', btn);
    });
  });

  el.querySelectorAll('[data-vis]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = el.querySelector(`#${btn.dataset.vis}`);
      if (!input) return;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.textContent = show ? 'Ocultar' : 'Ver';
      btn.setAttribute('aria-pressed', String(show));
    });
  });

  el.querySelectorAll('[data-paste]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const input = el.querySelector(`#${btn.dataset.paste}`);
      if (!input) return;
      try {
        const text = (await navigator.clipboard?.readText?.())?.trim();
        if (!text) {
          toast('El portapapeles está vacío.');
          return;
        }
        input.value = text;
        input.focus();
        toast('Clave pegada', { tone: 'ok' });
      } catch {
        input.focus();
        toast('Pega la clave manualmente en el campo.');
      }
    });
  });

  el.querySelector('#btn-save-key').addEventListener('click', async () => {
    const isGemini = provider === 'gemini';
    const key = el.querySelector(isGemini ? '#agent-gemini-input' : '#agent-openai-input').value.trim();
    if (key.length < MIN_KEY_LENGTH) {
      toast(`Pega una clave válida de ${isGemini ? 'Google AI Studio' : 'OpenAI'}.`);
      return;
    }
    await setAgentConfig(isGemini
      ? { provider: 'gemini', geminiKey: key }
      : { provider: 'openai', openaiKey: key, openaiModel: model });
    await onSaved();
  });
}
