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

      // 1. Cronómetros de sesión (desde 00:00) y descanso (sincronizado por ejercicio)
      let restSeconds = 105;
      let sessionSeconds = 0;
      const restEl = document.getElementById('hero-rest-timer');
      const sessionEl = document.getElementById('hero-session-timer');

      function fmtTime(sec) {
        const m = String(Math.floor(sec / 60)).padStart(2, '0');
        const s = String(sec % 60).padStart(2, '0');
        return m + ':' + s;
      }

      if (sessionEl) sessionEl.textContent = fmtTime(sessionSeconds);
      if (restEl) restEl.textContent = fmtTime(restSeconds);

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
      const supportsCssZoom = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('zoom', '1');
      function syncBiaViewports() {
        document.querySelectorAll('.bia-screen-host').forEach((host) => {
          const vp = host.querySelector('.bia-viewport');
          if (!vp) return;
          const w = host.clientWidth;
          const h = host.clientHeight;
          if (w > 0 && h > 0) {
            const s = w / 360;
            const nextH = (h / s).toFixed(1) + 'px';
            if (vp.style.height !== nextH) vp.style.height = nextH;
            if (supportsCssZoom) {
              const nextZ = s.toFixed(5);
              if (vp.style.zoom !== nextZ) vp.style.zoom = nextZ;
              if (vp.style.transform !== 'none') vp.style.transform = 'none';
            } else {
              const nextT = `scale(${s.toFixed(5)})`;
              if (vp.style.transform !== nextT) vp.style.transform = nextT;
            }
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

      // 11a. Entreno (Hero y Explorador): conversión kg/lb real, RIR + leyenda y Guardar serie
      const PLUS_ICON_SVG = '<svg class="icon " width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';
      const fmtWeight = (kg, u) => {
        const val = u === 'lb' ? kg * 2.20462 : kg;
        const rounded = Math.round(val * 10) / 10;
        return String(rounded).replace('.', ',');
      };
      const weightStep = (u) => (u === 'lb' ? 5 : 2.5);
      const stepLabel = (dir, u) => (dir > 0 ? '+' : '−') + String(weightStep(u)).replace('.', ',');

      const HERO_EXERCISES = [
        {
          nombre: 'Press banca',
          fecha: '12 nov',
          targetKg: 82.5,
          targetReps: 6,
          pesoKg: 82.5,
          reps: 7,
          restSec: 105,
          series: [
            { reps: 8, kg: 80, rir: 'sobraban 2' },
            { reps: 8, kg: 80, rir: 'sobraban 2' },
            { reps: 6, kg: 82.5, rir: 'sobraba 1' },
          ],
        },
        {
          nombre: 'Sentadilla con barra',
          fecha: '10 nov',
          targetKg: 102.5,
          targetReps: 5,
          pesoKg: 102.5,
          reps: 6,
          restSec: 135,
          series: [
            { reps: 6, kg: 100, rir: 'sobraban 2' },
            { reps: 6, kg: 100, rir: 'sobraban 2' },
            { reps: 5, kg: 102.5, rir: 'sobraba 1' },
          ],
        },
        {
          nombre: 'Peso muerto rumano con barra',
          fecha: '14 nov',
          targetKg: 115,
          targetReps: 8,
          pesoKg: 115,
          reps: 9,
          restSec: 120,
          series: [
            { reps: 8, kg: 110, rir: 'sobraban 2' },
            { reps: 8, kg: 115, rir: 'sobraba 1' },
            { reps: 8, kg: 115, rir: 'sobraba 1' },
          ],
        },
        {
          nombre: 'Remo con barra',
          fecha: '11 nov',
          targetKg: 75,
          targetReps: 8,
          pesoKg: 75,
          reps: 9,
          restSec: 90,
          series: [
            { reps: 10, kg: 70, rir: 'sobraban 2' },
            { reps: 8, kg: 75, rir: 'sobraban 2' },
            { reps: 8, kg: 75, rir: 'sobraba 1' },
          ],
        },
        {
          nombre: 'Press militar con barra',
          fecha: '13 nov',
          targetKg: 52.5,
          targetReps: 6,
          pesoKg: 52.5,
          reps: 7,
          restSec: 105,
          series: [
            { reps: 8, kg: 50, rir: 'sobraban 2' },
            { reps: 7, kg: 50, rir: 'sobraban 2' },
            { reps: 6, kg: 52.5, rir: 'sobraba 1' },
          ],
        },
      ];

      document.querySelectorAll('.set-form').forEach((form) => {
        let unidad = 'kg';
        let draftTipo = 'trabajo';
        let draftRir = 1;
        let saved = false;
        const isHero = Boolean(form.closest('.fan-phone-center'));
        let exIdx = isHero ? 0 : 1;

        const submitBtn = form.querySelector('.set-submit');
        const pesoInput = form.querySelector('input[aria-label="Peso"]');
        const repsInput = form.querySelector('input[aria-label="Repeticiones"]');
        const unitLabel = form.querySelector('[data-unit]');
        const legend = form.querySelector('.rir-scale-legend');
        const rirBtns = [...form.querySelectorAll('.rir-pick button')];
        const tipoBtns = [...form.querySelectorAll('.tipo-seg button')];
        const unitBtns = [...form.querySelectorAll('.unit-seg button')];
        const exPicker = form.querySelector('[data-ex-picker]');
        const exNameEl = form.querySelector('[data-ex-name]');
        const targetStrong = form.querySelector('.workout-set-target strong');
        const refDateEl = form.querySelector('.set-ref-card-head strong');
        const refCards = [...form.querySelectorAll('.set-ref-card')];
        const refCueEl = form.querySelector('.set-ref-cue span[data-kg]');
        const setNum = submitBtn?.getAttribute('data-n') || '3';

        const refreshWeights = () => {
          if (unitLabel) unitLabel.textContent = unidad;
          if (pesoInput) {
            const kg = parseFloat(pesoInput.getAttribute('data-kg') || '82.5');
            pesoInput.value = fmtWeight(kg, unidad);
          }
          form.querySelectorAll('[data-step-peso]').forEach((b) => {
            const dir = Number(b.getAttribute('data-step-peso'));
            b.textContent = stepLabel(dir, unidad);
          });
          form.querySelectorAll('[data-kg]:not(input)').forEach((el) => {
            const kg = parseFloat(el.getAttribute('data-kg'));
            if (!Number.isFinite(kg)) return;
            const prefix = el.getAttribute('data-prefix') || '';
            const suffix = el.getAttribute('data-suffix') || '';
            el.textContent = `${prefix}${fmtWeight(kg, unidad)} ${unidad}${suffix}`;
          });
        };

        const applyExercise = (idx) => {
          const ex = HERO_EXERCISES[idx % HERO_EXERCISES.length];
          if (!ex) return;
          exIdx = idx % HERO_EXERCISES.length;
          if (exNameEl) exNameEl.textContent = ex.nombre;
          if (refDateEl) refDateEl.textContent = ex.fecha;
          if (targetStrong) {
            targetStrong.setAttribute('data-kg', String(ex.targetKg));
            targetStrong.setAttribute('data-suffix', ` × ${ex.targetReps}`);
          }
          if (refCueEl) refCueEl.setAttribute('data-kg', String(ex.targetKg));
          if (pesoInput) pesoInput.setAttribute('data-kg', String(ex.pesoKg));
          if (repsInput) repsInput.value = String(ex.reps);
          refCards.forEach((card, i) => {
            const s = ex.series[i];
            if (!s) return;
            const repsEl = card.querySelector('.ref-card-reps');
            const details = card.querySelectorAll('.ref-card-detail');
            if (repsEl) repsEl.textContent = String(s.reps);
            if (details[0]) details[0].setAttribute('data-kg', String(s.kg));
            if (details[1]) details[1].textContent = s.rir;
          });
          saved = false;
          if (isHero) {
            restSeconds = ex.restSec || 90;
            if (restEl) restEl.textContent = fmtTime(restSeconds);
          } else if (formRestEl) {
            formRestEl.textContent = fmtTime(ex.restSec || 90);
          }
          refreshWeights();
          syncSaveBtn();
        };

        const formRestEl = form.closest('.bia-viewport')?.querySelector('.rest-pill-num');

        const syncSaveBtn = () => {
          if (!submitBtn) return;
          if (saved) {
            submitBtn.disabled = false;
            submitBtn.setAttribute('aria-pressed', 'true');
            submitBtn.innerHTML = 'Serie ' + setNum + ' guardada ✓';
            return;
          }
          submitBtn.setAttribute('aria-pressed', 'false');
          const needsRir = draftTipo === 'trabajo' && draftRir === null;
          submitBtn.disabled = needsRir;
          submitBtn.innerHTML = needsRir
            ? 'Indica el esfuerzo'
            : `${PLUS_ICON_SVG} Guardar serie ${setNum}`;
        };

        const syncEffort = () => {
          const warm = draftTipo !== 'trabajo';
          rirBtns.forEach((b) => {
            const val = Number(b.getAttribute('data-rir'));
            b.disabled = warm;
            b.setAttribute('aria-pressed', String(!warm && val === draftRir));
          });
          if (legend) legend.toggleAttribute('hidden', warm);
          syncSaveBtn();
        };

        const applyUnit = (next) => {
          if (next === unidad) return;
          unidad = next;
          unitBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-unidad') === next)));
          refreshWeights();
        };

        if (exPicker) {
          exPicker.addEventListener('click', () => applyExercise(exIdx + 1));
        }

        if (isHero && !reduceDemoMotion) {
          let exAuto = true;
          form.addEventListener('pointerdown', () => { exAuto = false; }, { once: true });
          setInterval(() => {
            if (!exAuto) return;
            applyExercise(exIdx + 1);
          }, 4500);
        }

        unitBtns.forEach((btn) => {
          btn.addEventListener('click', () => applyUnit(btn.getAttribute('data-unidad') || 'kg'));
        });

        tipoBtns.forEach((btn) => {
          btn.addEventListener('click', () => {
            draftTipo = btn.getAttribute('data-tipo') || 'trabajo';
            saved = false;
            tipoBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
            syncEffort();
          });
        });

        rirBtns.forEach((btn) => {
          btn.addEventListener('click', () => {
            if (draftTipo !== 'trabajo') return;
            const val = Number(btn.getAttribute('data-rir'));
            draftRir = draftRir === val ? null : val;
            saved = false;
            syncEffort();
          });
        });

        form.querySelectorAll('[data-step-peso]').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (!pesoInput) return;
            const dir = Number(btn.getAttribute('data-step-peso'));
            const cur = parseFloat(pesoInput.value.replace(',', '.')) || 0;
            const nextVal = Math.max(0, Math.round((cur + dir * weightStep(unidad)) * 10) / 10);
            const nextKg = unidad === 'lb' ? nextVal / 2.20462 : nextVal;
            pesoInput.setAttribute('data-kg', nextKg.toFixed(3));
            pesoInput.value = String(nextVal).replace('.', ',');
            saved = false;
            syncSaveBtn();
          });
        });

        form.querySelectorAll('[data-step-reps]').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (!repsInput) return;
            const dir = Number(btn.getAttribute('data-step-reps'));
            const cur = parseInt(repsInput.value, 10) || 1;
            repsInput.value = String(Math.max(1, cur + dir));
            saved = false;
            syncSaveBtn();
          });
        });

        if (submitBtn) {
          submitBtn.addEventListener('click', () => {
            if (submitBtn.disabled) return;
            saved = !saved;
            if (saved && isHero) {
              const curEx = HERO_EXERCISES[exIdx] || HERO_EXERCISES[0];
              restSeconds = curEx.restSec || 90;
              if (restEl) restEl.textContent = fmtTime(restSeconds);
            }
            syncSaveBtn();
          });
        }
      });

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

      // Modal de tienda (App Store próximamente / QR de instalación)
      const storeModal = document.getElementById('bia-store-modal');
      const storeModalQr = document.getElementById('bia-store-modal-qr');
      const storeModalIos = document.getElementById('bia-store-modal-ios');
      const storeModalClose = document.getElementById('bia-store-modal-close');
      if (storeModal && storeModalQr && storeModalIos) {
        const closeStoreModal = () => { storeModal.hidden = true; };
        document.querySelectorAll('[data-store-modal]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const mode = btn.getAttribute('data-store-modal');
            storeModalQr.hidden = mode !== 'qr';
            storeModalIos.hidden = mode !== 'ios';
            storeModal.hidden = false;
          });
        });
        if (storeModalClose) storeModalClose.addEventListener('click', closeStoreModal);
        storeModal.addEventListener('click', (e) => {
          if (e.target === storeModal) closeStoreModal();
        });
        document.addEventListener('keydown', (e) => {
          if (e.key === 'Escape' && !storeModal.hidden) closeStoreModal();
        });
      }

      // Retroiluminación sutil siguiendo el cursor (con suavizado rAF)
      const cursorGlow = document.getElementById('bia-cursor-glow');
      if (cursorGlow && !prefersReducedMotion) {
        let targetX = window.innerWidth * 0.5;
        let targetY = window.innerHeight * 0.25;
        let curX = targetX;
        let curY = targetY;
        let rafId = 0;

        const stepGlow = () => {
          curX += (targetX - curX) * 0.22;
          curY += (targetY - curY) * 0.22;
          cursorGlow.style.setProperty('--glow-x', curX.toFixed(1) + 'px');
          cursorGlow.style.setProperty('--glow-y', curY.toFixed(1) + 'px');
          if (Math.abs(targetX - curX) > 0.5 || Math.abs(targetY - curY) > 0.5) {
            rafId = requestAnimationFrame(stepGlow);
          } else {
            rafId = 0;
          }
        };

        const onMove = (e) => {
          targetX = e.clientX;
          targetY = e.clientY;
          if (!cursorGlow.classList.contains('is-active')) {
            curX = targetX;
            curY = targetY;
            cursorGlow.style.setProperty('--glow-x', curX.toFixed(1) + 'px');
            cursorGlow.style.setProperty('--glow-y', curY.toFixed(1) + 'px');
            cursorGlow.classList.add('is-active');
          }
          if (!rafId) rafId = requestAnimationFrame(stepGlow);
        };

        window.addEventListener('pointermove', onMove, { passive: true });
        window.addEventListener('mousemove', onMove, { passive: true });

        document.addEventListener('mouseleave', () => {
          cursorGlow.classList.remove('is-active');
        });
      }

      // Selector de tema claro / oscuro en el navbar
      const themeBtn = document.getElementById('bia-theme-toggle');
      const iconSun = document.getElementById('bia-theme-icon-sun');
      const iconMoon = document.getElementById('bia-theme-icon-moon');
      const syncThemeUI = (isLight) => {
        if (isLight) {
          document.documentElement.setAttribute('data-modo', 'claro');
        } else {
          document.documentElement.removeAttribute('data-modo');
        }
        document.querySelectorAll('.bia-viewport').forEach((vp) => {
          if (isLight) vp.setAttribute('data-modo', 'claro');
          else vp.removeAttribute('data-modo');
        });
        if (iconSun && iconMoon) {
          iconSun.toggleAttribute('hidden', isLight);
          iconMoon.toggleAttribute('hidden', !isLight);
        }
        if (themeBtn) {
          themeBtn.setAttribute('aria-label', isLight ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro');
        }
      };

      syncThemeUI(document.documentElement.getAttribute('data-modo') === 'claro');
      if (themeBtn) {
        themeBtn.addEventListener('click', () => {
          const nextLight = document.documentElement.getAttribute('data-modo') !== 'claro';
          syncThemeUI(nextLight);
          try {
            localStorage.setItem('bia_landing_theme', nextLight ? 'claro' : 'oscuro');
          } catch (_) {}
        });
      }
    })();
