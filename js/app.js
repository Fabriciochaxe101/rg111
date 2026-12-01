"use strict";

(function () {
  const Auth = window.CitandoAuth;
  const RULES = window.RULES_DATA || [];

  const accessGate = document.getElementById("accessGate");
  const appShell = document.getElementById("appShell");

  // 1) Gate de acesso pós-pagamento
  const access = Auth.checkUrlToken();
  if (!access) {
    accessGate.classList.remove("hidden");
    appShell.classList.add("hidden");
    document.getElementById("gateForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const res = await Auth.verifyCodeOrEmail(document.getElementById("gateCodeInput").value);
      if (res.ok) window.location.reload();
      else {
        const err = document.getElementById("gateError");
        err.textContent = res.error;
        err.classList.remove("hidden");
      }
    });
    return;
  }

  accessGate.classList.add("hidden");
  appShell.classList.remove("hidden");
  document.getElementById("userTokenLabel").textContent = `WEB ATIVO · ${access.token}`;
  document.getElementById("btnLogoutFromModal").addEventListener("click", () => {
    Auth.revokeAccess();
    window.location.reload();
  });

  // 2) Web Audio API Sound Effects (estilo Duolingo, zero arquivos externos)
  const SoundFX = (() => {
    let ctx = null;
    const getCtx = () => {
      if (Auth.getProgress().soundMuted) return null;
      if (!ctx && (window.AudioContext || window.webkitAudioContext)) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
      return ctx;
    };
    const tone = (freq, start, dur, type, gainVal) => {
      const c = getCtx();
      if (!c) return;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(freq, c.currentTime + start);
      g.gain.setValueAtTime(gainVal || 0.12, c.currentTime + start);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + start + dur);
      o.connect(g);
      g.connect(c.destination);
      o.start(c.currentTime + start);
      o.stop(c.currentTime + start + dur);
    };
    return {
      click: () => tone(520, 0, 0.06, "triangle", 0.07),
      correct: () => {
        tone(587.33, 0, 0.13, "sine", 0.14);
        tone(880, 0.1, 0.24, "sine", 0.15);
      },
      wrong: () => {
        tone(240, 0, 0.14, "sawtooth", 0.08);
        tone(185, 0.12, 0.22, "sawtooth", 0.08);
      },
      win: () => {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.09, 0.25, "sine", 0.14));
      },
    };
  })();

  // 3) Single Shared 3D WebGL Engine
  const glCanvas = document.getElementById("appGl");
  const outCanvas = document.getElementById("appOut");
  const lessonStage = document.getElementById("lessonStage");
  const labStage = document.getElementById("appStage");
  let eng = null;
  let activeStageEl = null;

  function attachOrbitHandlers(stageEl) {
    let dragging = false,
      lastX = 0,
      lastY = 0;
    stageEl.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button")) return;
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      stageEl.setPointerCapture(e.pointerId);
    });
    stageEl.addEventListener("pointermove", (e) => {
      if (!dragging || !eng) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      eng.orbit.yaw -= dx * 0.008;
      eng.orbit.pitch = window.ToonUtils.clamp(eng.orbit.pitch + dy * 0.006, -0.5, 0.85);
    });
    const stop = () => {
      dragging = false;
    };
    stageEl.addEventListener("pointerup", stop);
    stageEl.addEventListener("pointercancel", stop);
    stageEl.addEventListener(
      "wheel",
      (e) => {
        if (!eng) return;
        e.preventDefault();
        eng.orbit.zoom = window.ToonUtils.clamp(eng.orbit.zoom + e.deltaY * 0.0008, 0.45, 1.9);
      },
      { passive: false }
    );
  }

  try {
    eng = new window.ToonEngine3D(glCanvas, outCanvas);
    attachOrbitHandlers(lessonStage);
    attachOrbitHandlers(labStage);
    window.addEventListener("resize", () => {
      if (activeStageEl && eng) eng.resize(activeStageEl.clientWidth, activeStageEl.clientHeight);
    });
  } catch (err) {
    console.error("WebGL init error:", err);
  }

  function mountCanvasTo(stageEl) {
    if (!stageEl) return;
    stageEl.insertBefore(outCanvas, stageEl.firstChild);
    stageEl.insertBefore(glCanvas, stageEl.firstChild);
    activeStageEl = stageEl;
    if (eng) eng.resize(stageEl.clientWidth || 640, stageEl.clientHeight || 360);
  }

  // 4) Estado Global
  const urlSport = new URLSearchParams(window.location.search).get("sport");
  let activeMode = "trail"; // 'trail' | 'lesson' | 'lab' | 'videos'
  let trailSport = ["football", "basketball", "volleyball"].includes(urlSport) ? urlSport : "football";
  let labSport = trailSport;

  // Estado compartilhado de renderização 3D
  let renderRule = RULES.find((r) => r.sport === trailSport) || RULES[0];
  let renderVariantId = renderRule.variants[0].id;
  let renderCamIdx = 0;
  let renderCamOverride = null;
  let simTime = 0;
  let playing = true;
  let speed = 1;
  let lastFrameTs = performance.now();

  // Views
  const mainTopbar = document.getElementById("mainTopbar");
  const bottomNav = document.getElementById("bottomNav");
  const trailView = document.getElementById("trailView");
  const lessonView = document.getElementById("lessonView");
  const labView = document.getElementById("labView");
  const blitzView = document.getElementById("blitzView");
  const videoQuizView = document.getElementById("videoQuizView");
  const qaView = document.getElementById("qaView");

  // 5) HUD Stats, Foguinho (Streak), Vidas Rápidas & Perfil
  function syncHud() {
    const p = Auth.getProgress();
    const streakChip = document.getElementById("streakChip");
    document.getElementById("hudStreak").textContent = p.streak;
    if (streakChip) streakChip.classList.toggle("active-today", Boolean(p.streakTodayDone));

    document.getElementById("hudXp").textContent = `${p.xp} XP`;
    document.getElementById("hudHearts").textContent = p.hearts;
    document.getElementById("lessonHeartsCount").textContent = p.hearts;
    document.getElementById("btnToggleSound").textContent = p.soundMuted ? "🔇" : "🔊";

    // Timer de regeneração rápida das vidas (20s)
    const timerEl = document.getElementById("heartRegenTimer");
    if (timerEl) {
      if (p.hearts < 5 && p.nextHeartInSec > 0) {
        timerEl.textContent = `+1 em ${p.nextHeartInSec}s`;
        timerEl.classList.remove("hidden");
      } else {
        timerEl.classList.add("hidden");
      }
    }

    // Perfil no topo + saudação
    const displayName = p.profileName || "Definir Nome";
    document.getElementById("profileAvatarChip").textContent = p.avatar || "⚽";
    document.getElementById("profileNameChip").textContent = displayName;
    const greet = document.getElementById("asideGreetingName");
    if (greet) greet.textContent = p.profileName || "Campeão";
    const streakTxt = document.getElementById("streakStatusText");
    if (streakTxt) {
      streakTxt.textContent = p.streakTodayDone
        ? `🔥 Foguinho ativo hoje! (${p.streak} ${p.streak === 1 ? "dia" : "dias"} seguido${p.streak === 1 ? "" : "s"})`
        : "Complete 1 lição ou desafio hoje para acender seu foguinho!";
    }

    // Progresso por esporte (20 por esporte = 60)
    ["football", "basketball", "volleyball"].forEach((sp) => {
      const list = RULES.filter((r) => r.sport === sp);
      const done = list.filter((r) => p.completed.includes(r.id)).length;
      const pct = list.length ? Math.round((done / list.length) * 100) : 0;
      const chip = document.getElementById(`prog-${sp}`);
      if (chip) chip.textContent = `${done}/${list.length}`;
      const lbl = document.getElementById(`barLbl-${sp}`);
      if (lbl) lbl.textContent = `${pct}%`;
      const fill = document.getElementById(`barFill-${sp}`);
      if (fill) fill.style.width = `${pct}%`;
    });

    document.getElementById("overallDoneCount").textContent = `${p.completed.length}/${RULES.length}`;
    const dailyPct = Math.min(100, Math.round(((p.dailyXp || 0) / 180) * 100));
    document.getElementById("dailyGoalFill").style.width = `${dailyPct}%`;
    document.getElementById("dailyGoalLabel").textContent = `${Math.min(p.dailyXp || 0, 180)} / 180 XP`;
  }

  // Atualiza regeneração rápida das vidas a cada 1 segundo
  setInterval(() => {
    const prevHearts = Number(document.getElementById("hudHearts").textContent);
    const p = Auth.getProgress();
    if (p.hearts !== prevHearts || p.hearts < 5) syncHud();
  }, 1000);

  // Modal de Perfil / Boas-vindas
  const profileModal = document.getElementById("profileModal");
  let chosenAvatar = "⚽";

  function openProfileModal(isFirstTime) {
    const p = Auth.getProgress();
    chosenAvatar = p.avatar || "⚽";
    document.getElementById("modalAvatarBig").textContent = chosenAvatar;
    document.getElementById("profileNameInput").value = p.profileName || "";
    document.getElementById("modalProfileHeading").textContent = isFirstTime
      ? "Bem-vindo! Como quer ser chamado?"
      : "Seu Perfil de Árbitro";
    document.getElementById("pmStreak").textContent = `${p.streak} ${p.streak === 1 ? "dia" : "dias"}`;
    document.getElementById("pmXp").textContent = `${p.xp} XP`;
    document.getElementById("pmDone").textContent = `${p.completed.length}/${RULES.length}`;

    document.querySelectorAll(".av-opt").forEach((b) => {
      b.classList.toggle("active", b.dataset.av === chosenAvatar);
    });
    profileModal.classList.remove("hidden");
    profileModal.setAttribute("aria-hidden", "false");
    setTimeout(() => document.getElementById("profileNameInput").focus(), 50);
  }

  function closeProfileModal() {
    profileModal.classList.add("hidden");
    profileModal.setAttribute("aria-hidden", "true");
  }

  document.getElementById("btnProfile").addEventListener("click", () => {
    SoundFX.click();
    openProfileModal(false);
  });
  document.getElementById("closeProfileModal").addEventListener("click", closeProfileModal);
  profileModal.querySelector(".pmodal-backdrop").addEventListener("click", closeProfileModal);

  document.querySelectorAll(".av-opt").forEach((btn) => {
    btn.addEventListener("click", () => {
      SoundFX.click();
      chosenAvatar = btn.dataset.av;
      document.getElementById("modalAvatarBig").textContent = chosenAvatar;
      document.querySelectorAll(".av-opt").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
    });
  });

  document.getElementById("profileForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const nm = document.getElementById("profileNameInput").value.trim();
    if (!nm) return;
    Auth.saveProfile({ name: nm, avatar: chosenAvatar });
    SoundFX.correct();
    syncHud();
    closeProfileModal();
  });

  document.getElementById("btnToggleSound").addEventListener("click", () => {
    Auth.toggleMute();
    syncHud();
    SoundFX.click();
  });

  document.getElementById("btnHearts").addEventListener("click", () => {
    const p = Auth.getProgress();
    if (p.hearts < 5) {
      Auth.refillHearts();
      SoundFX.correct();
      syncHud();
    }
  });

  // 6) Mode Switching (via Bottom Nav)
  function setMode(mode) {
    activeMode = mode;
    mainTopbar.classList.toggle("hidden", mode === "lesson");
    bottomNav.classList.toggle("hidden", mode === "lesson");
    trailView.classList.toggle("hidden", mode !== "trail");
    lessonView.classList.toggle("hidden", mode !== "lesson");
    labView.classList.toggle("hidden", mode !== "lab");
    blitzView.classList.toggle("hidden", mode !== "blitz");
    videoQuizView.classList.toggle("hidden", mode !== "videoquiz");
    qaView.classList.toggle("hidden", mode !== "qa");

    document.querySelectorAll(".bnav-item").forEach((b) => {
      b.classList.toggle("active", b.dataset.mode === mode);
    });

    if (mode === "trail") renderTrail();
    if (mode === "lab") {
      mountCanvasTo(labStage);
      selectLabRule(renderRule.id);
    }
    if (mode === "blitz") startBlitzRound();
    if (mode === "videoquiz") renderVideoQuiz();
    if (mode === "qa") renderQAList();
    syncHud();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  document.querySelectorAll(".bnav-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      SoundFX.click();
      setMode(btn.dataset.mode);
    });
  });

  document.getElementById("btnGoVideoQuizFromTrail").addEventListener("click", () => {
    SoundFX.click();
    setMode("videoquiz");
  });

  // =========================================================================
  // VIEW 1: TRILHA ESTILO DUOLINGO
  // =========================================================================
  const UNIT_META = {
    football: {
      eyebrow: "UNIDADE 1 · IFAB OFICIAL (20 LIÇÕES)",
      title: "Trilha de Futebol em 3D",
      desc: "20 regras oficiais passo a passo com 3D, desafios visuais e XP.",
      theme: "",
    },
    basketball: {
      eyebrow: "UNIDADE 2 · FIBA OFICIAL (20 LIÇÕES)",
      title: "Trilha de Basquete em 3D",
      desc: "20 regras oficiais de quadra, garrafão, relógio, faltas e pontuação.",
      theme: "theme-basketball",
    },
    volleyball: {
      eyebrow: "UNIDADE 3 · FIVB OFICIAL (20 LIÇÕES)",
      title: "Trilha de Vôlei em 3D",
      desc: "20 regras oficiais de rede, rodízio, Líbero, saque, toques e cartões.",
      theme: "theme-volleyball",
    },
  };

  function renderTrail() {
    const p = Auth.getProgress();
    const list = RULES.filter((r) => r.sport === trailSport);
    const meta = UNIT_META[trailSport];

    document.querySelectorAll(".ts-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.sport === trailSport);
    });

    const banner = document.getElementById("unitBanner");
    banner.className = "unit-banner " + (meta.theme || "");
    document.getElementById("unitEyebrow").textContent = meta.eyebrow;
    document.getElementById("unitTitle").textContent = meta.title;
    document.getElementById("unitDesc").textContent = meta.desc;

    // Próxima lição pendente
    let nextRule = list.find((r) => !p.completed.includes(r.id)) || list[0];
    document.getElementById("btnContinueNext").onclick = () => {
      SoundFX.click();
      startLesson(nextRule.id);
    };

    const offsets = ["", "offset-left", "offset-right", ""];
    const container = document.getElementById("trailNodes");
    container.innerHTML = list
      .map((r, idx) => {
        const done = p.completed.includes(r.id);
        const isNext = !done && r.id === nextRule.id;
        const stateCls = done ? "state-done" : isNext ? "state-next" : "state-avail";
        const offsetCls = offsets[idx % offsets.length];
        return `
          <div class="trail-node-wrap ${offsetCls}">
            ${isNext ? '<div class="node-callout">COMEÇAR!</div>' : ""}
            <button class="node-btn ${stateCls}" data-rule="${r.id}">
              <span>${r.icon || "📘"}</span>
              ${done ? '<span class="node-crown">★</span>' : ""}
            </button>
            <div class="node-meta">
              <strong>${r.title}</strong>
              <span>${r.law} · ${done ? "Dominada ✓" : `+${r.xp || 60} XP`}</span>
            </div>
          </div>
        `;
      })
      .join("");

    container.querySelectorAll(".node-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        SoundFX.click();
        startLesson(btn.dataset.rule);
      });
    });
  }

  document.querySelectorAll(".ts-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      SoundFX.click();
      trailSport = btn.dataset.sport;
      renderTrail();
    });
  });

  // =========================================================================
  // VIEW 2: MODO LIÇÃO GUIADA (4 PASSOS ESTILO DUOLINGO)
  // =========================================================================
  let lessonRule = null;
  let lessonStep = 0; // 0: Observe 3D, 1: Compare Variantes, 2: Desafio Visual 3D, 3: Desafio Regra, 4: Vitória
  let lessonScore = 0;
  let lessonChecked = false;
  let selectedOption = null;

  function startLesson(ruleId) {
    const r = RULES.find((x) => x.id === ruleId);
    if (!r) return;
    if (Auth.getProgress().hearts <= 0) Auth.refillHearts();

    lessonRule = r;
    lessonStep = 0;
    lessonScore = 0;
    renderRule = r;
    setMode("lesson");
    mountCanvasTo(lessonStage);
    renderLessonStep();
  }

  document.getElementById("btnExitLesson").addEventListener("click", () => {
    SoundFX.click();
    setMode("trail");
  });

  document.getElementById("lessonResetOrbit").addEventListener("click", () => {
    if (eng) {
      eng.orbit.yaw = 0;
      eng.orbit.pitch = 0;
      eng.orbit.zoom = 1;
    }
  });

  const lessonPlayBtn = document.getElementById("lessonPlayBtn");
  lessonPlayBtn.addEventListener("click", () => {
    playing = !playing;
    lessonPlayBtn.textContent = playing ? "⏸ Pausar" : "▶ Continuar";
  });

  document.getElementById("lessonKeyMomentBtn").addEventListener("click", () => {
    const cp = lessonRule.checkpoints[1] || lessonRule.checkpoints[0];
    if (cp) {
      simTime = cp.t;
      playing = false;
      lessonPlayBtn.textContent = "▶ Continuar";
    }
  });

  function renderLessonCameras() {
    const camContainer = document.getElementById("lessonCamPresets");
    camContainer.innerHTML = lessonRule.cameras
      .map(
        (c, i) => `
      <button class="cam-btn ${i === renderCamIdx ? "active" : ""}" data-idx="${i}">
        🎥 ${c.label}
      </button>
    `
      )
      .join("");
    camContainer.querySelectorAll(".cam-btn").forEach((b) => {
      b.addEventListener("click", () => {
        renderCamIdx = Number(b.dataset.idx);
        renderCamOverride = null;
        if (eng) {
          eng.orbit.yaw = 0;
          eng.orbit.pitch = 0;
          eng.orbit.zoom = 1;
        }
        renderLessonCameras();
      });
    });
  }

  function renderLessonStep() {
    const pct = Math.min(100, ((lessonStep + 1) / 4) * 100);
    document.getElementById("lessonProgressFill").style.width = lessonStep >= 4 ? "100%" : `${pct}%`;
    document.getElementById("lessonRuleTitle").textContent = lessonRule.title;

    const threeDWrap = document.getElementById("lesson3DContainer");
    const variantBar = document.getElementById("lessonVariantBar");
    const playbackRow = document.getElementById("lessonPlaybackRow");
    const cardArea = document.getElementById("lessonCardArea");
    const feedbackBanner = document.getElementById("lessonFeedbackBanner");
    const actionRow = document.getElementById("lessonActionRow");
    const primaryBtn = document.getElementById("btnLessonPrimary");

    feedbackBanner.classList.add("hidden");
    actionRow.classList.remove("hidden");
    lessonChecked = false;
    selectedOption = null;

    if (eng) {
      eng.orbit.yaw = 0;
      eng.orbit.pitch = 0;
      eng.orbit.zoom = 1;
    }

    // PASSO 1: OBSERVE O LANCE EM 3D
    if (lessonStep === 0) {
      document.getElementById("lessonStepBadge").textContent = `PASSO 1 DE 4 · OBSERVE EM 3D (${lessonRule.law})`;
      threeDWrap.classList.remove("hidden");
      variantBar.classList.add("hidden");
      playbackRow.classList.remove("hidden");

      renderVariantId = lessonRule.variants[0].id;
      renderCamIdx = 0;
      renderCamOverride = null;
      simTime = 0;
      playing = true;
      lessonPlayBtn.textContent = "⏸ Pausar";
      renderLessonCameras();

      cardArea.innerHTML = `
        <div class="insight-card">
          <h3>💡 O que observar nesta jogada</h3>
          <p>${lessonRule.shortTip || lessonRule.subtitle}</p>
        </div>
      `;
      primaryBtn.textContent = "Entendi · Comparar Cenários →";
      primaryBtn.disabled = false;
      primaryBtn.onclick = () => {
        SoundFX.click();
        lessonStep = 1;
        renderLessonStep();
      };
      return;
    }

    // PASSO 2: COMPARE FALTA VS LEGAL
    if (lessonStep === 1) {
      document.getElementById("lessonStepBadge").textContent = "PASSO 2 DE 4 · COMPARE FALTA VS. LEGAL";
      threeDWrap.classList.remove("hidden");
      variantBar.classList.remove("hidden");
      playbackRow.classList.remove("hidden");

      const drawVars = () => {
        variantBar.innerHTML = lessonRule.variants
          .map(
            (v) => `
          <button class="var-btn ${v.id === renderVariantId ? "active" : ""}" data-vid="${v.id}">
            <span class="var-dot ${v.badgeType}"></span>
            <span>${v.label}</span>
          </button>
        `
          )
          .join("");
        variantBar.querySelectorAll(".var-btn").forEach((b) => {
          b.addEventListener("click", () => {
            SoundFX.click();
            renderVariantId = b.dataset.vid;
            simTime = 0;
            playing = true;
            lessonPlayBtn.textContent = "⏸ Pausar";
            drawVars();
            const activeV = lessonRule.variants.find((x) => x.id === renderVariantId);
            const exp = document.getElementById("step2Explain");
            if (exp && activeV) exp.innerHTML = `<strong>${activeV.badge}:</strong> ${activeV.desc}`;
          });
        });
      };
      // Começa na 2ª variante (contraste!) para o usuário sentir a diferença logo de cara
      if (lessonRule.variants[1]) renderVariantId = lessonRule.variants[1].id;
      simTime = 0;
      playing = true;
      drawVars();
      renderLessonCameras();

      const activeV = lessonRule.variants.find((x) => x.id === renderVariantId);
      cardArea.innerHTML = `
        <div class="insight-card">
          <p id="step2Explain"><strong>${activeV.badge}:</strong> ${activeV.desc}</p>
        </div>
        <div class="mistake-box">
          <strong>⚠️ Pegadinha comum:</strong>
          <p>${lessonRule.commonMistake}</p>
        </div>
      `;
      primaryBtn.textContent = "Ir para o Desafio em 3D →";
      primaryBtn.disabled = false;
      primaryBtn.onclick = () => {
        SoundFX.click();
        lessonStep = 2;
        renderLessonStep();
      };
      return;
    }

    // PASSOS 3 E 4: DESAFIOS INTERATIVOS
    if (lessonStep === 2 || lessonStep === 3) {
      const isVisual = lessonStep === 2;
      const qObj = isVisual ? lessonRule.visualChallenge : lessonRule.quiz;

      document.getElementById("lessonStepBadge").textContent = isVisual
        ? "PASSO 3 DE 4 · DESAFIO VISUAL EM 3D"
        : "PASSO 4 DE 4 · DESAFIO DA REGRA OFICIAL";

      if (isVisual && lessonRule.visualChallenge) {
        threeDWrap.classList.remove("hidden");
        variantBar.classList.add("hidden");
        playbackRow.classList.add("hidden");
        renderVariantId = qObj.variantId;
        simTime = qObj.t;
        playing = false;
        renderCamOverride = qObj.cam;
        renderLessonCameras();
      } else {
        threeDWrap.classList.add("hidden");
      }

      const promptText = isVisual ? qObj.prompt : qObj.question;
      cardArea.innerHTML = `
        <p class="challenge-prompt">${promptText}</p>
        <div class="duo-options" id="duoOptions">
          ${qObj.options
            .map(
              (opt, idx) => `
            <button class="duo-option" data-idx="${idx}">
              <span class="opt-num">${idx + 1}</span>
              <span>${opt}</span>
            </button>
          `
            )
            .join("")}
        </div>
      `;

      primaryBtn.textContent = "VERIFICAR DECISÃO";
      primaryBtn.disabled = true;

      const optBtns = cardArea.querySelectorAll(".duo-option");
      optBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          if (lessonChecked) return;
          SoundFX.click();
          selectedOption = Number(btn.dataset.idx);
          optBtns.forEach((b) => b.classList.remove("selected"));
          btn.classList.add("selected");
          primaryBtn.disabled = false;
        });
      });

      primaryBtn.onclick = () => {
        if (selectedOption === null || lessonChecked) return;
        lessonChecked = true;
        const ok = selectedOption === qObj.correct;

        optBtns.forEach((b, i) => {
          b.disabled = true;
          b.classList.remove("selected");
          if (i === qObj.correct) b.classList.add("correct");
          else if (i === selectedOption && !ok) b.classList.add("wrong");
        });

        if (ok) {
          lessonScore++;
          Auth.addXP(25);
          SoundFX.correct();
        } else {
          Auth.loseHeart();
          SoundFX.wrong();
        }
        syncHud();

        actionRow.classList.add("hidden");
        feedbackBanner.classList.remove("hidden", "is-ok", "is-bad");
        feedbackBanner.classList.add(ok ? "is-ok" : "is-bad");
        document.getElementById("fbIcon").textContent = ok ? "✓" : "✕";
        document.getElementById("fbTitle").textContent = ok
          ? "Mandou bem! +25 XP"
          : "Quase! Perdeu 1 coração ❤️";
        document.getElementById("fbText").textContent = qObj.explanation;

        const nextBtn = document.getElementById("btnLessonNextAfterFeedback");
        nextBtn.className = ok ? "btn-duo btn-duo-green" : "btn-duo btn-duo-red";
        nextBtn.textContent = lessonStep === 3 ? "Finalizar Lição" : "Continuar";
        nextBtn.onclick = () => {
          SoundFX.click();
          lessonStep++;
          renderLessonStep();
        };
      };
      return;
    }

    // PASSO FINAL: TELA DE VITÓRIA!
    threeDWrap.classList.add("hidden");
    actionRow.classList.remove("hidden");
    document.getElementById("lessonStepBadge").textContent = "LIÇÃO CONCLUÍDA!";
    const xpReward = lessonRule.xp || 60;
    const p = Auth.markRuleCompleted(lessonRule.id, xpReward);
    Auth.saveQuizResult(lessonRule.id, lessonScore >= 1);
    syncHud();
    SoundFX.win();

    const accuracy = Math.round((lessonScore / 2) * 100);
    cardArea.innerHTML = `
      <div class="victory-card">
        <div class="victory-trophy">🏆</div>
        <h2>Lição Dominada!</h2>
        <p>Você concluiu <strong>${lessonRule.title}</strong> (${lessonRule.law}).</p>
        <div class="victory-stats">
          <div class="vstat"><span>XP GANHO</span><strong>+${xpReward} XP</strong></div>
          <div class="vstat"><span>PRECISÃO</span><strong>${accuracy}%</strong></div>
          <div class="vstat"><span>OFENSIVA</span><strong>🔥 ${p.streak}d</strong></div>
        </div>
      </div>
    `;
    primaryBtn.textContent = "Voltar para a Trilha →";
    primaryBtn.disabled = false;
    primaryBtn.onclick = () => {
      SoundFX.click();
      setMode("trail");
    };
  }

  // =========================================================================
  // VIEW 3: LABORATÓRIO 3D LIVRE
  // =========================================================================
  const timeSlider = document.getElementById("timeSlider");
  const timeReadout = document.getElementById("timeReadout");
  const playBtn = document.getElementById("btnPlayPause");

  function renderLabSidebar() {
    const filtered = RULES.filter((r) => r.sport === labSport);
    const prog = Auth.getProgress();
    document.querySelectorAll(".lab-sp-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.sport === labSport);
    });
    const listEl = document.getElementById("rulesList");
    listEl.innerHTML = filtered
      .map((r) => {
        const active = r.id === renderRule.id ? "active" : "";
        const done = prog.completed.includes(r.id);
        return `
          <button class="rule-item ${active}" data-id="${r.id}">
            <div class="rule-item-top">
              <span>${r.law}</span>
              ${done ? '<span class="rule-item-done">★ Dominada</span>' : ""}
            </div>
            <strong>${r.icon || ""} ${r.title}</strong>
            <small>${r.variants.length} cenários 3D</small>
          </button>
        `;
      })
      .join("");
    listEl.querySelectorAll(".rule-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        SoundFX.click();
        selectLabRule(btn.dataset.id);
      });
    });
  }

  function selectLabRule(ruleId) {
    const found = RULES.find((r) => r.id === ruleId);
    if (!found) return;
    renderRule = found;
    labSport = found.sport;
    renderVariantId = found.variants[0].id;
    renderCamIdx = 0;
    renderCamOverride = null;
    simTime = 0;
    playing = true;
    playBtn.textContent = "⏸ Pausar";
    if (eng) {
      eng.orbit.yaw = 0;
      eng.orbit.pitch = 0;
      eng.orbit.zoom = 1;
    }

    document.getElementById("ruleLaw").textContent = found.law;
    document.getElementById("ruleTitle").textContent = found.title;
    document.getElementById("ruleSubtitle").textContent = found.subtitle;
    timeSlider.max = found.duration;
    timeSlider.value = 0;

    renderLabSidebar();
    renderLabVariants();
    renderLabCameras();
    renderLabCheckpoints();
    document.getElementById("keyPointsList").innerHTML = found.keyPoints.map((pt) => `<li>${pt}</li>`).join("");
    document.getElementById("commonMistakeText").textContent = found.commonMistake;
    document.getElementById("btnStartLessonFromLab").onclick = () => {
      SoundFX.click();
      startLesson(found.id);
    };
  }

  function renderLabVariants() {
    const container = document.getElementById("variantsList");
    container.innerHTML = renderRule.variants
      .map(
        (v) => `
      <button class="var-btn ${v.id === renderVariantId ? "active" : ""}" data-vid="${v.id}">
        <span class="var-dot ${v.badgeType}"></span>
        <span>${v.label}</span>
      </button>
    `
      )
      .join("");
    container.querySelectorAll(".var-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        SoundFX.click();
        renderVariantId = btn.dataset.vid;
        simTime = 0;
        playing = true;
        playBtn.textContent = "⏸ Pausar";
        renderLabVariants();
      });
    });
    const activeVar = renderRule.variants.find((v) => v.id === renderVariantId);
    document.getElementById("variantExplainBox").innerHTML = activeVar
      ? `<strong>${activeVar.badge}:</strong> ${activeVar.desc}`
      : "";
  }

  function renderLabCameras() {
    const container = document.getElementById("cameraPresets");
    container.innerHTML = renderRule.cameras
      .map(
        (c, idx) => `
      <button class="cam-btn ${idx === renderCamIdx ? "active" : ""}" data-idx="${idx}">
        🎥 ${c.label}
      </button>
    `
      )
      .join("");
    container.querySelectorAll(".cam-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        renderCamIdx = Number(btn.dataset.idx);
        if (eng) {
          eng.orbit.yaw = 0;
          eng.orbit.pitch = 0;
          eng.orbit.zoom = 1;
        }
        renderLabCameras();
      });
    });
  }

  function renderLabCheckpoints() {
    const container = document.getElementById("checkpointsList");
    container.innerHTML = renderRule.checkpoints
      .map(
        (cp) => `
      <button class="cp-btn" data-t="${cp.t}">
        ⏱ ${cp.label} (${cp.t.toFixed(1)}s)
      </button>
    `
      )
      .join("");
    container.querySelectorAll(".cp-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        simTime = Number(btn.dataset.t);
        playing = false;
        playBtn.textContent = "▶ Continuar";
        timeSlider.value = simTime;
      });
    });
  }

  document.querySelectorAll(".lab-sp-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      SoundFX.click();
      labSport = btn.dataset.sport;
      const first = RULES.find((r) => r.sport === labSport);
      if (first) selectLabRule(first.id);
    });
  });

  document.getElementById("btnResetOrbit").addEventListener("click", () => {
    if (eng) {
      eng.orbit.yaw = 0;
      eng.orbit.pitch = 0;
      eng.orbit.zoom = 1;
    }
  });
  playBtn.addEventListener("click", () => {
    playing = !playing;
    playBtn.textContent = playing ? "⏸ Pausar" : "▶ Continuar";
  });
  timeSlider.addEventListener("input", () => {
    simTime = Number(timeSlider.value);
    playing = false;
    playBtn.textContent = "▶ Continuar";
  });
  document.querySelectorAll(".speed-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".speed-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      speed = Number(btn.dataset.speed);
    });
  });

  // =========================================================================
  // VIEW 4: QUIZ BLITZ (48+ QUESTÕES MISTURADAS ESTILO DUOLINGO)
  // =========================================================================
  const QA_BANK = window.QA_BANK || [];
  let blitzSport = "all";
  let blitzQuestions = [];
  let blitzIdx = 0;
  let blitzCombo = 0;
  let blitzScore = 0;
  let blitzXpEarned = 0;

  function buildBlitzPool(sport) {
    const qaPool = QA_BANK.filter((q) => sport === "all" || q.sport === sport).map((q) => ({
      sport: q.sport,
      law: q.law,
      question: q.question,
      options: q.options,
      correct: q.correct,
      explanation: q.answer,
    }));
    const rulePool = RULES.filter((r) => sport === "all" || r.sport === sport).map((r) => ({
      sport: r.sport,
      law: r.law,
      question: r.quiz.question,
      options: r.quiz.options,
      correct: r.quiz.correct,
      explanation: r.quiz.explanation,
    }));
    const all = qaPool.concat(rulePool);
    for (let i = all.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [all[i], all[j]] = [all[j], all[i]];
    }
    return all.slice(0, 10);
  }

  function startBlitzRound() {
    blitzQuestions = buildBlitzPool(blitzSport);
    blitzIdx = 0;
    blitzCombo = 0;
    blitzScore = 0;
    blitzXpEarned = 0;
    renderBlitzQuestion();
  }

  function renderBlitzQuestion() {
    const card = document.getElementById("blitzCard");
    if (blitzIdx >= blitzQuestions.length) {
      SoundFX.win();
      card.innerHTML = `
        <div class="victory-card" style="margin-top:0; border:0; padding:12px;">
          <div class="victory-trophy">⚡</div>
          <h2>Rodada Blitz Concluída!</h2>
          <p>Você acertou <strong>${blitzScore} de ${blitzQuestions.length}</strong> perguntas rápidas de arbitragem.</p>
          <div class="victory-stats">
            <div class="vstat"><span>ACERTOS</span><strong>${blitzScore}/${blitzQuestions.length}</strong></div>
            <div class="vstat"><span>XP GANHO</span><strong>+${blitzXpEarned} XP</strong></div>
            <div class="vstat"><span>PRECISÃO</span><strong>${Math.round((blitzScore / blitzQuestions.length) * 100)}%</strong></div>
          </div>
          <button id="btnBlitzAgain" class="btn-duo btn-duo-green" style="margin-top:22px;">Jogar Outra Rodada ⚡</button>
        </div>
      `;
      document.getElementById("btnBlitzAgain").onclick = () => {
        SoundFX.click();
        startBlitzRound();
      };
      return;
    }

    const q = blitzQuestions[blitzIdx];
    const spLabel = q.sport === "football" ? "⚽ Futebol" : q.sport === "basketball" ? "🏀 Basquete" : "🏐 Vôlei";
    card.innerHTML = `
      <div class="blitz-top">
        <span class="blitz-law">${spLabel} · ${q.law}</span>
        <span class="blitz-combo">🔥 Combo ${blitzCombo}x · Pergunta ${blitzIdx + 1}/${blitzQuestions.length}</span>
      </div>
      <div class="lesson-progress-track" style="height:10px;">
        <div class="lesson-progress-fill" style="width:${Math.round(((blitzIdx + 1) / blitzQuestions.length) * 100)}%"></div>
      </div>
      <p class="challenge-prompt">${q.question}</p>
      <div class="duo-options" id="blitzOpts">
        ${q.options
          .map(
            (opt, i) => `
          <button class="duo-option" data-idx="${i}">
            <span class="opt-num">${i + 1}</span>
            <span>${opt}</span>
          </button>
        `
          )
          .join("")}
      </div>
      <div id="blitzFb" class="blitz-feedback hidden"></div>
      <div id="blitzNextWrap" class="hidden" style="display:flex; justify-content:flex-end;">
        <button id="btnBlitzNext" class="btn-duo btn-duo-green">Próxima Pergunta →</button>
      </div>
    `;

    const opts = card.querySelectorAll(".duo-option");
    opts.forEach((btn) => {
      btn.addEventListener("click", () => {
        const chosen = Number(btn.dataset.idx);
        const ok = chosen === q.correct;
        opts.forEach((b, i) => {
          b.disabled = true;
          if (i === q.correct) b.classList.add("correct");
          else if (i === chosen && !ok) b.classList.add("wrong");
        });
        const fb = document.getElementById("blitzFb");
        fb.classList.remove("hidden", "ok", "bad");
        fb.classList.add(ok ? "ok" : "bad");
        if (ok) {
          blitzCombo++;
          blitzScore++;
          const gain = 15 + (blitzCombo >= 3 ? 5 : 0);
          blitzXpEarned += gain;
          Auth.addXP(gain);
          SoundFX.correct();
          fb.innerHTML = `<strong>✓ Exato! +${gain} XP</strong><br>${q.explanation}`;
        } else {
          blitzCombo = 0;
          SoundFX.wrong();
          fb.innerHTML = `<strong>✕ Atenção à regra:</strong><br>${q.explanation}`;
        }
        syncHud();
        document.getElementById("blitzNextWrap").classList.remove("hidden");
      });
    });

    document.getElementById("btnBlitzNext").addEventListener("click", () => {
      SoundFX.click();
      blitzIdx++;
      renderBlitzQuestion();
    });
  }

  document.querySelectorAll(".bf-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      SoundFX.click();
      document.querySelectorAll(".bf-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      blitzSport = btn.dataset.sport;
      startBlitzRound();
    });
  });

  // =========================================================================
  // VIEW 5: PERGUNTAS & RESPOSTAS OFICIAIS (BUSCÁVEL)
  // =========================================================================
  let qaSportFilter = "all";
  let qaSearchQuery = "";

  function renderQAList() {
    const q = qaSearchQuery.trim().toLowerCase();
    const list = QA_BANK.filter((item) => {
      if (qaSportFilter !== "all" && item.sport !== qaSportFilter) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.law.toLowerCase().includes(q) ||
        item.myth.toLowerCase().includes(q)
      );
    });

    const container = document.getElementById("qaList");
    if (!list.length) {
      container.innerHTML = `<div class="qa-card"><p class="qa-q">Nenhuma dúvida encontrada para "${qaSearchQuery}".</p></div>`;
      return;
    }

    container.innerHTML = list
      .map((item) => {
        const spName =
          item.sport === "football" ? "⚽ Futebol" : item.sport === "basketball" ? "🏀 Basquete" : "🏐 Vôlei";
        return `
          <article class="qa-card">
            <div class="qa-card-top">
              <span class="qa-sport-tag ${item.sport}">${spName}</span>
              <span class="blitz-law">${item.law}</span>
            </div>
            <h3 class="qa-q">${item.question}</h3>
            <div class="qa-myth">💡 Mito comum: ${item.myth}</div>
            <button class="qa-reveal-btn" data-id="${item.id}">Ver Resposta Oficial ↓</button>
            <div class="qa-answer hidden" id="ans-${item.id}">${item.answer}</div>
          </article>
        `;
      })
      .join("");

    container.querySelectorAll(".qa-reveal-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        SoundFX.click();
        const ans = document.getElementById(`ans-${btn.dataset.id}`);
        const isOpen = !ans.classList.contains("hidden");
        ans.classList.toggle("hidden", isOpen);
        btn.textContent = isOpen ? "Ver Resposta Oficial ↓" : "Ocultar Resposta ↑";
      });
    });
  }

  document.querySelectorAll(".qaf-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      SoundFX.click();
      document.querySelectorAll(".qaf-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      qaSportFilter = btn.dataset.sport;
      renderQAList();
    });
  });

  document.getElementById("qaSearchInput").addEventListener("input", (e) => {
    qaSearchQuery = e.target.value;
    renderQAList();
  });

  // =========================================================================
  // VIEW 5B: VÍDEO QUIZ ("QUAL É ESSA REGRA?")
  // =========================================================================
  const VIDEO_QUIZZES = window.VIDEO_QUIZZES || [];
  let vqIndex = 0;

  function renderVideoQuiz() {
    const area = document.getElementById("vqChallengeArea");
    if (!VIDEO_QUIZZES.length) {
      area.innerHTML = "<p>Nenhum desafio em vídeo carregado.</p>";
      return;
    }
    const item = VIDEO_QUIZZES[vqIndex % VIDEO_QUIZZES.length];
    const spLabel = item.sport === "football" ? "⚽ Futebol" : item.sport === "basketball" ? "🏀 Basquete" : "🏐 Vôlei";
    const prog = Auth.getProgress();
    const solved = prog.videoSolved.includes(item.id);

    area.innerHTML = `
      <div class="vq-play-card">
        <div class="vq-video-wrap">
          <video id="vqActiveVideo" src="${item.clip}" autoplay loop muted playsinline preload="auto"></video>
          <span class="vq-pill">${spLabel} · Clipe ${vqIndex + 1}/${VIDEO_QUIZZES.length}</span>
        </div>

        <div class="vq-right">
          <div class="vq-nav-row">
            <span class="step-pill">${solved ? "✓ JÁ ACERTADO" : "DESAFIO EM VÍDEO · +30 XP"}</span>
            <div style="display:flex; gap:6px;">
              <button id="vqPrevBtn" class="mini-cp-btn">← Anterior</button>
              <button id="vqNextBtn" class="mini-cp-btn">Próximo →</button>
            </div>
          </div>
          <p class="challenge-prompt">${item.question}</p>
          <div class="duo-options" id="vqOpts">
            ${item.options
              .map(
                (opt, i) => `
              <button class="duo-option" data-idx="${i}">
                <span class="opt-num">${i + 1}</span>
                <span>${opt}</span>
              </button>
            `
              )
              .join("")}
          </div>
          <div id="vqFb" class="blitz-feedback hidden"></div>
        </div>
      </div>
    `;

    const vid = document.getElementById("vqActiveVideo");
    if (vid) {
      vid.muted = true;
      vid.loop = true;
      vid.controls = false;
      vid.play().catch(() => {});
    }

    document.getElementById("vqPrevBtn").onclick = () => {
      SoundFX.click();
      vqIndex = (vqIndex - 1 + VIDEO_QUIZZES.length) % VIDEO_QUIZZES.length;
      renderVideoQuiz();
    };
    document.getElementById("vqNextBtn").onclick = () => {
      SoundFX.click();
      vqIndex = (vqIndex + 1) % VIDEO_QUIZZES.length;
      renderVideoQuiz();
    };

    const opts = area.querySelectorAll(".duo-option");
    opts.forEach((btn) => {
      btn.addEventListener("click", () => {
        const chosen = Number(btn.dataset.idx);
        const ok = chosen === item.correct;
        opts.forEach((b, i) => {
          b.disabled = true;
          if (i === item.correct) b.classList.add("correct");
          else if (i === chosen && !ok) b.classList.add("wrong");
        });
        const fb = document.getElementById("vqFb");
        fb.classList.remove("hidden", "ok", "bad");
        fb.classList.add(ok ? "ok" : "bad");

        if (ok) {
          Auth.markVideoSolved(item.id, 30);
          SoundFX.correct();
          fb.innerHTML = `<strong>✓ Acertou! +30 XP (Foguinho ativo!)</strong><br>${item.explanation}
            <div style="margin-top:10px; display:flex; gap:8px; flex-wrap:wrap;">
              <button id="vqOpen3dLesson" class="btn-duo btn-duo-white">🎯 Abrir Lição 3D desta Regra</button>
              <button id="vqAdvanceNext" class="btn-duo btn-duo-green">Próximo Vídeo →</button>
            </div>`;
        } else {
          Auth.loseHeart();
          SoundFX.wrong();
          fb.innerHTML = `<strong>✕ Quase! Perdeu 1 ❤️</strong><br>${item.explanation}
            <div style="margin-top:10px; display:flex; gap:8px; flex-wrap:wrap;">
              <button id="vqOpen3dLesson" class="btn-duo btn-duo-white">🎯 Ver Regra em 3D</button>
              <button id="vqAdvanceNext" class="btn-duo btn-duo-green">Próximo Vídeo →</button>
            </div>`;
        }
        syncHud();

        const openLessonBtn = document.getElementById("vqOpen3dLesson");
        if (openLessonBtn) {
          openLessonBtn.onclick = () => {
            SoundFX.click();
            startLesson(item.ruleId);
          };
        }
        const advBtn = document.getElementById("vqAdvanceNext");
        if (advBtn) {
          advBtn.onclick = () => {
            SoundFX.click();
            vqIndex = (vqIndex + 1) % VIDEO_QUIZZES.length;
            renderVideoQuiz();
          };
        }
      });
    });
  }

  document.getElementById("vqTabChallenge").addEventListener("click", () => {
    SoundFX.click();
    document.getElementById("vqTabChallenge").classList.add("active");
    document.getElementById("vqTabClips").classList.remove("active");
    document.getElementById("vqChallengeArea").classList.remove("hidden");
    document.getElementById("vqFreeClipsArea").classList.add("hidden");
  });
  document.getElementById("vqTabClips").addEventListener("click", () => {
    SoundFX.click();
    document.getElementById("vqTabClips").classList.add("active");
    document.getElementById("vqTabChallenge").classList.remove("active");
    document.getElementById("vqChallengeArea").classList.add("hidden");
    document.getElementById("vqFreeClipsArea").classList.remove("hidden");
    document.querySelectorAll("#vqFreeClipsArea video").forEach((v) => {
      v.muted = true;
      v.loop = true;
      v.controls = false;
      v.play().catch(() => {});
    });
  });

  // Inicializa sincronizando servidor + abrindo modal de nome na 1ª entrada
  setMode("trail");
  Auth.syncFromServer().then((p) => {
    syncHud();
    if (!p.profileName) {
      openProfileModal(true);
    }
  });

  // Loop de renderização 3D contínuo (ativo quando estiver em Lição com 3D visível ou Laboratório)
  function loop(now) {
    const dt = Math.min(0.05, (now - lastFrameTs) / 1000);
    lastFrameTs = now;

    const lessonNeeds3D =
      activeMode === "lesson" && !document.getElementById("lesson3DContainer").classList.contains("hidden");
    const labNeeds3D = activeMode === "lab";

    if (lessonNeeds3D || labNeeds3D) {
      if (playing) {
        simTime += dt * speed;
        if (simTime > renderRule.duration) simTime = 0;
        if (labNeeds3D) timeSlider.value = simTime;
      }
      if (labNeeds3D) timeReadout.textContent = `${simTime.toFixed(1)}s / ${renderRule.duration.toFixed(1)}s`;

      if (eng && renderRule) {
        const camPreset =
          renderCamOverride ||
          (renderRule.cameras[renderCamIdx] ? renderRule.cameras[renderCamIdx].cam : renderRule.cameras[0].cam);
        renderRule.render(eng, simTime, renderVariantId, camPreset);
      }
    }

    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
