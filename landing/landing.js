    (function () {
      // 0. Expansión automática del abanico al cargar (sin botón de contraer)
      const fanStage = document.getElementById('bia-fan-stage');
      if (fanStage) {
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduceMotion) {
          fanStage.classList.remove('is-collapsed');
        } else {
          requestAnimationFrame(() => {
            setTimeout(() => fanStage.classList.remove('is-collapsed'), 260);
          });
        }
      }

      
      // Interceptar enlaces internos de mockups para no alterar el hash de la landing
      document.querySelectorAll('.bia-viewport a[href^="#/"]').forEach((a) => {
        a.addEventListener('click', (e) => e.preventDefault());
      });

      // 1. Teléfono central: Guardar serie 3 + cronómetros de sesión y descanso
      const set3Btn = document.getElementById('hero-set-3-btn');
      let set3Done = false;
      if (set3Btn) {
        const defaultHtml = set3Btn.innerHTML;
        set3Btn.addEventListener('click', () => {
          set3Done = !set3Done;
          set3Btn.setAttribute('aria-pressed', String(set3Done));
          if (set3Done) {
            set3Btn.innerHTML = 'Serie 3 guardada ✓';
          } else {
            set3Btn.innerHTML = defaultHtml;
          }
        });
      }

      let restSeconds = 88;
      let sessionSeconds = 38 * 60 + 14;
      const restEl = document.getElementById('hero-rest-timer');
      const sessionEl = document.getElementById('hero-session-timer');

      function fmtTime(sec) {
        const m = String(Math.floor(sec / 60)).padStart(2, '0');
        const s = String(sec % 60).padStart(2, '0');
        return m + ':' + s;
      }

      setInterval(() => {
        sessionSeconds += 1;
        if (sessionEl) sessionEl.textContent = fmtTime(sessionSeconds);
        if (restSeconds > 0) {
          restSeconds -= 1;
          if (restEl) restEl.textContent = fmtTime(restSeconds);
        }
      }, 1000);

      // 2. Explorador de funciones (tabs inferiores)
      const tabs = document.querySelectorAll('.bia-tab');
      const panels = document.querySelectorAll('.bia-panel');
      tabs.forEach((tab) => {
        tab.addEventListener('click', () => {
          const target = tab.getAttribute('data-tab');
          tabs.forEach((t) => {
            const active = t === tab;
            t.setAttribute('aria-pressed', String(active));
            t.classList.toggle('bg-bg', active);
            t.classList.toggle('border-line-accent', active);
            t.classList.toggle('bg-surface-2', !active);
            t.classList.toggle('border-line', !active);
          });
          panels.forEach((p) => {
            if (p.getAttribute('data-panel') === target) {
              p.classList.remove('hidden');
              if (typeof syncBiaViewports === 'function') syncBiaViewports();
            } else {
              p.classList.add('hidden');
            }
          });
        });
      });


// 9. Escalado proporcional 360px -> tamaño real de cada .phone-screen
      function syncBiaViewports() {
        document.querySelectorAll('.bia-screen-host').forEach((host) => {
          const vp = host.querySelector('.bia-viewport');
          if (!vp) return;
          const w = host.clientWidth;
          const h = host.clientHeight;
          if (w > 0 && h > 0) {
            const s = w / 360;
            const nextH = (h / s).toFixed(1) + 'px';
            const nextT = `scale(${s.toFixed(5)})`;
            if (vp.style.height !== nextH) vp.style.height = nextH;
            if (vp.style.transform !== nextT) vp.style.transform = nextT;
          }
        });
      }
      syncBiaViewports();
      window.addEventListener('resize', syncBiaViewports);
      if ('ResizeObserver' in window) {
        const ro = new ResizeObserver(syncBiaViewports);
        document.querySelectorAll('.bia-screen-host').forEach((h) => ro.observe(h));
      }

      // Toggle métricas en Progreso (Hero y Explorador)
      ['fan-prog', 'exp-prog'].forEach((pfx) => {
        document.querySelectorAll('.' + pfx + '-metric-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            const m = btn.getAttribute('data-metric');
            document.querySelectorAll('.' + pfx + '-metric-btn').forEach((b) => {
              b.setAttribute('aria-pressed', String(b === btn));
            });
            const rm = document.getElementById(pfx + '-chart-rm');
            const mx = document.getElementById(pfx + '-chart-max');
            const title = document.getElementById(pfx + '-chart-title');
            const val = document.getElementById(pfx + '-chart-val');
            const trend = document.getElementById(pfx + '-chart-trend');
            if (rm && mx) {
              rm.hidden = m !== 'rm';
              mx.hidden = m === 'rm';
            }
            if (title) title.textContent = m === 'rm' ? '1RM con esfuerzo' : 'Peso máx.';
            if (val) val.textContent = m === 'rm' ? '101,3 kg' : '96,5 kg';
            if (trend) trend.textContent = m === 'rm' ? '↑ 9,5%' : '↑ 10,3%';
          });
        });
      });

      // Switch Frontal / Perfil / Posterior en Anatomía (Hero y Explorador)
      ['fan-anat', 'exp-anat'].forEach((pfx) => {
        const frame = document.getElementById(pfx + '-frame');
        document.querySelectorAll('.' + pfx + '-view-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            const view = btn.getAttribute('data-view');
            document.querySelectorAll('.' + pfx + '-view-btn').forEach((b) => {
              b.setAttribute('aria-selected', String(b === btn));
            });
            if (frame) {
              frame.querySelectorAll('.anat-view').forEach((g) => {
                g.toggleAttribute('hidden', g.getAttribute('data-view') !== view);
              });
            }
          });
        });
      });

      // Toggle toma de creatina en Creatina (Hero y Explorador)
      ['fan-cr', 'exp-cr'].forEach((pfx) => {
        const btn = document.getElementById(pfx + '-btn');
        const btnTxt = document.getElementById(pfx + '-btn-txt');
        const streak = document.getElementById(pfx + '-streak');
        const cell = document.getElementById(pfx + '-today-cell');
        let taken = true;
        if (btn && streak && cell) {
          btn.addEventListener('click', () => {
            taken = !taken;
            streak.textContent = taken ? '18' : '17';
            cell.classList.toggle('taken', taken);
            btn.classList.toggle('is-taken', taken);
            btn.setAttribute('aria-pressed', String(taken));
            if (btnTxt) btnTxt.textContent = taken ? 'Hoy · 5 g' : 'Tomar hoy';
          });
        }
      });
      // 11. Animaciones de uso diario en los 5 mockups del Hero
      const reduceDemoMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      // 11a. Entreno central: controles reales interactivos (RIR, tipo, steppers +/-)
      const heroForm = document.querySelector('.fan-phone-center .set-form');
      if (heroForm) {
        heroForm.querySelectorAll('.rir-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            heroForm.querySelectorAll('.rir-btn').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
          });
        });
        heroForm.querySelectorAll('.tipo-seg button').forEach((btn) => {
          btn.addEventListener('click', () => {
            heroForm.querySelectorAll('.tipo-seg button').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
          });
        });
        const pesoInput = heroForm.querySelector('input[aria-label="Peso"]');
        const repsInput = heroForm.querySelector('input[aria-label="Repeticiones"]');
        heroForm.querySelectorAll('.stepper-step-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            const txt = btn.textContent.trim();
            if ((txt === '−2,5' || txt === '+2,5') && pesoInput) {
              const cur = parseFloat(pesoInput.value.replace(',', '.')) || 80;
              const next = Math.max(0, cur + (txt.startsWith('+') ? 2.5 : -2.5));
              pesoInput.value = String(next).replace('.', ',');
            } else if ((txt === '−1' || txt === '+1') && repsInput) {
              const cur = parseInt(repsInput.value, 10) || 6;
              const next = Math.max(1, cur + (txt.startsWith('+') ? 1 : -1));
              repsInput.value = String(next);
            }
          });
        });
      }

      if (!reduceDemoMotion) {
        // 11b. Progreso (teléfono 1): alterna suavemente entre 1RM estimado y Peso máx.
        let progAuto = true;
        document.querySelectorAll('.fan-prog-metric-btn').forEach((b) => {
          b.addEventListener('pointerdown', () => { progAuto = false; }, { once: true });
        });
        setInterval(() => {
          if (!progAuto) return;
          const btns = [...document.querySelectorAll('.fan-prog-metric-btn')];
          const next = btns.find((b) => b.getAttribute('aria-pressed') === 'false');
          if (next) next.click();
        }, 5200);

        // 11c. Anatomía (teléfono 2): gira entre Frontal -> Perfil -> Posterior
        let anatAuto = true;
        const anatViews = ['frontal', 'perfil', 'posterior'];
        let anatIdx = 0;
        document.querySelectorAll('.fan-anat-view-btn').forEach((b) => {
          b.addEventListener('pointerdown', () => { anatAuto = false; }, { once: true });
        });
        setInterval(() => {
          if (!anatAuto) return;
          anatIdx = (anatIdx + 1) % anatViews.length;
          const btn = document.querySelector('.fan-anat-view-btn[data-view="' + anatViews[anatIdx] + '"]');
          if (btn) btn.click();
        }, 4200);

        // 11d. Creatina (teléfono 4): simula el toque diario de toma registrada
        let crAuto = true;
        const crBtn = document.getElementById('fan-cr-btn');
        if (crBtn) {
          crBtn.addEventListener('pointerdown', () => { crAuto = false; }, { once: true });
          setInterval(() => {
            if (!crAuto) return;
            crBtn.click();
          }, 5600);
        }

        // 11e. Bía Voz (teléfono 5): alterna entre dos interacciones reales de uso diario
        const msgsEl = document.querySelector('.fan-phone-5 .agent-msgs');
        if (msgsEl) {
          const scenes = [
            msgsEl.innerHTML,
            '<span class="agent-date-badge">Hoy</span>' +
            '<div class="agent-bubble agent-bubble-user">Registra 76,4 kg en ayunas</div>' +
            '<div class="agent-card-memory"><div class="agent-card-memory-icon"><svg class="icon icon-ok" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg></div><div class="agent-card-memory-body"><span class="agent-card-memory-tag">Guardado en Peso corporal</span><span class="agent-card-memory-text">76,4 kg · Hoy</span></div></div>' +
            '<div class="agent-bubble agent-bubble-bot">Peso guardado: 76,4 kg. Vas estable respecto a tu media semanal.</div>' +
            '<div class="agent-card-memory"><div class="agent-card-memory-icon"><svg class="icon icon-ok" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg></div><div class="agent-card-memory-body"><span class="agent-card-memory-tag">Guardado en diario de comidas</span><span class="agent-card-memory-text">DESAYUNO · Tortilla y avena (520 kcal · 34g P)</span></div></div>'
          ];
          let biaAuto = true;
          msgsEl.addEventListener('pointerdown', () => { biaAuto = false; }, { once: true });
          msgsEl.addEventListener('pointerenter', () => { biaAuto = false; }, { once: true });
          let sceneIdx = 0;
          setInterval(() => {
            if (!biaAuto) return;
            sceneIdx = (sceneIdx + 1) % scenes.length;
            msgsEl.innerHTML = scenes[sceneIdx];
          }, 6000);
        }
      }

      // 8. Animaciones de entrada al hacer scroll
      const revealEls = document.querySelectorAll('.scroll-reveal');
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      function revealElement(el) {
        el.classList.add('is-visible');
      }

      function revealInViewport() {
        const vh = window.innerHeight || document.documentElement.clientHeight;
        revealEls.forEach((el) => {
          if (el.classList.contains('is-visible')) return;
          const rect = el.getBoundingClientRect();
          if (rect.top <= vh * 0.92) {
            revealElement(el);
          }
        });
      }

      if (prefersReducedMotion || !('IntersectionObserver' in window)) {
        revealEls.forEach(revealElement);
      } else {
        const observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                revealElement(entry.target);
                observer.unobserve(entry.target);
              }
            });
          },
          { threshold: 0.12, rootMargin: '0px 0px -48px 0px' }
        );

        revealEls.forEach((el) => observer.observe(el));
        revealInViewport();
        window.addEventListener('scroll', revealInViewport, { passive: true });
      }
    })();
