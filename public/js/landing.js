"use strict";

(function () {
  const RULES = window.RULES_DATA || [];
  const Auth = window.CitandoAuth;

  // 1) Se já tem acesso, ajusta botão do topo
  const existing = Auth.getAccess();
  if (existing) {
    const loginBtn = document.getElementById("btnOpenLogin");
    if (loginBtn) {
      loginBtn.textContent = "Abrir Meu App 3D ✓";
      loginBtn.classList.remove("btn-ghost");
      loginBtn.classList.add("btn-outline");
      loginBtn.onclick = () => {
        window.location.href = "app.html";
      };
    }
  }

  // 2) Live 3D Hero Stage
  const stageEl = document.getElementById("heroStage");
  const glCanvas = document.getElementById("heroGl");
  const outCanvas = document.getElementById("heroOut");
  const badgeEl = document.getElementById("heroRuleBadge");
  const descEl = document.getElementById("heroRuleDesc");

  const HERO_MAP = {
    football: {
      ruleId: "fb-impedimento",
      variantId: "offside",
      badge: "⚽ Lei 11 · Impedimento em 3D",
      desc: "Arraste para girar a câmera e ver a linha do penúltimo defensor!",
    },
    basketball: {
      ruleId: "bb-3seg",
      variantId: "violation",
      badge: "🏀 Regra 26 · 3 Segundos no Garrafão",
      desc: "Gire a quadra de basquete 3D e acompanhe o cronômetro no garrafão!",
    },
    volleyball: {
      ruleId: "vb-rede",
      variantId: "net-touch",
      badge: "🏐 Regra 11 · Toque na Rede e Antena",
      desc: "Explore a rede de vôlei em 3D, antenas e linha central!",
    },
  };

  let activeSport = "football";
  let eng = null;
  let startTs = performance.now();

  try {
    eng = new window.ToonEngine3D(glCanvas, outCanvas);
    const resizeHero = () => {
      if (!stageEl || !eng) return;
      eng.resize(stageEl.clientWidth, stageEl.clientHeight);
    };
    resizeHero();
    window.addEventListener("resize", resizeHero);

    // Orbit drag + zoom no Hero
    let dragging = false,
      lastX = 0,
      lastY = 0;
    stageEl.addEventListener("pointerdown", (e) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      stageEl.setPointerCapture(e.pointerId);
    });
    stageEl.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      eng.orbit.yaw -= dx * 0.008;
      eng.orbit.pitch = window.ToonUtils.clamp(eng.orbit.pitch + dy * 0.006, -0.45, 0.75);
    });
    const endDrag = () => {
      dragging = false;
    };
    stageEl.addEventListener("pointerup", endDrag);
    stageEl.addEventListener("pointercancel", endDrag);
    stageEl.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        eng.orbit.zoom = window.ToonUtils.clamp(eng.orbit.zoom + e.deltaY * 0.0008, 0.55, 1.75);
      },
      { passive: false }
    );

    document.getElementById("heroResetCam").addEventListener("click", () => {
      eng.orbit.yaw = 0;
      eng.orbit.pitch = 0;
      eng.orbit.zoom = 1;
    });

    const tick = (now) => {
      const cfg = HERO_MAP[activeSport];
      const rule = RULES.find((r) => r.id === cfg.ruleId);
      if (rule && eng) {
        const elapsed = ((now - startTs) / 1000) % rule.duration;
        rule.render(eng, elapsed, cfg.variantId, rule.cameras[0].cam);
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  } catch (err) {
    console.warn("WebGL hero fallback:", err);
  }

  document.querySelectorAll(".sport-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".sport-pill").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeSport = btn.dataset.sport;
      startTs = performance.now();
      if (eng) {
        eng.orbit.yaw = 0;
        eng.orbit.pitch = 0;
        eng.orbit.zoom = 1;
      }
      const cfg = HERO_MAP[activeSport];
      badgeEl.textContent = cfg.badge;
      descEl.textContent = cfg.desc;
    });
  });

  // 3) Catálogo de Regras por Esporte (mostra 4 destaques + aviso de desbloqueio das 20/60)
  const catalogGrid = document.getElementById("catalogGrid");
  const catalogLockBanner = document.getElementById("catalogLockBanner");
  const SPORT_LABELS = { football: "Futebol", basketball: "Basquete", volleyball: "Vôlei" };

  function renderCatalog(sport) {
    const fullList = RULES.filter((r) => r.sport === sport);
    const previewList = fullList.slice(0, 4);
    const remaining = Math.max(0, fullList.length - previewList.length);

    catalogGrid.innerHTML = previewList
      .map(
        (r) => `
      <article class="rule-preview-card">
        <div class="rule-preview-top">
          <span class="law-chip">${r.law}</span>
          <span class="variant-count">${r.variants.length} cenários 3D</span>
        </div>
        <h3>${r.title}</h3>
        <p>${r.subtitle}</p>
        <div class="variant-pills">
          ${r.variants.map((v) => `<span>${v.label}</span>`).join("")}
        </div>
      </article>
    `
      )
      .join("");

    if (catalogLockBanner) {
      catalogLockBanner.innerHTML = `
        <div>
          <h4>🔒 +${remaining} lições 3D exclusivas de ${SPORT_LABELS[sport]} (${fullList.length} no total)</h4>
          <p>Para liberar todas as 60 lições em 3D (20 de cada esporte), Quiz Blitz, Vídeo Quiz e 60 P&amp;R, desbloqueie seu acesso web.</p>
        </div>
        <button type="button" class="btn btn-green js-lock-buy-btn">Desbloquear Todas as 60 Lições →</button>
      `;
      catalogLockBanner.querySelector(".js-lock-buy-btn").addEventListener("click", () => {
        openCheckout("vitalicio");
      });
    }
  }
  renderCatalog("football");

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderCatalog(btn.dataset.tab);
    });
  });

  // 4) Checkout Modal — Sync Payments Pix + Confirmação + E-mail
  const checkoutModal = document.getElementById("checkoutModal");
  const checkoutStepForm = document.getElementById("checkoutStepForm");
  const checkoutStepPix = document.getElementById("checkoutStepPix");
  const checkoutStepSuccess = document.getElementById("checkoutStepSuccess");
  const checkoutPlanTitle = document.getElementById("checkoutPlanTitle");
  const checkoutError = document.getElementById("checkoutError");
  let selectedPlan = "vitalicio";
  let currentTxId = null;
  let currentTxMeta = "";
  let pollTimer = null;

  function stopPolling() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  function openCheckout(plan) {
    stopPolling();
    currentTxId = null;
    currentTxMeta = "";
    selectedPlan = plan === "essencial" ? "essencial" : "vitalicio";
    checkoutPlanTitle.textContent =
      selectedPlan === "essencial"
        ? "Acesso Essencial 3D (Pagamento Único) — R$ 29,90"
        : "Citando Regra 3D Pro (Pagamento Único) — R$ 47,00";
    checkoutError.classList.add("hidden");
    checkoutStepForm.classList.remove("hidden");
    checkoutStepPix.classList.add("hidden");
    checkoutStepSuccess.classList.add("hidden");
    checkoutModal.classList.remove("hidden");
    checkoutModal.setAttribute("aria-hidden", "false");
  }

  function closeCheckout() {
    stopPolling();
    checkoutModal.classList.add("hidden");
    checkoutModal.setAttribute("aria-hidden", "true");
  }

  function showUnlockedSuccess(access) {
    stopPolling();
    Auth.saveAccess(access);
    document.getElementById("unlockedTokenText").textContent = access.token;
    document.getElementById("goToAppBtn").href = `app.html?token=${encodeURIComponent(access.token)}`;
    const noteEl = document.getElementById("emailDeliveryNote");
    if (noteEl && access.email) {
      noteEl.innerHTML = `Seu código pessoal foi enviado para <strong>${access.email}</strong> e já está ativo na web:`;
    }
    checkoutStepForm.classList.add("hidden");
    checkoutStepPix.classList.add("hidden");
    checkoutStepSuccess.classList.remove("hidden");
  }

  document.querySelectorAll(".js-buy-btn").forEach((btn) => {
    btn.addEventListener("click", () => openCheckout(btn.dataset.plan));
  });
  document.getElementById("closeCheckout").addEventListener("click", closeCheckout);
  checkoutModal.querySelector(".modal-backdrop").addEventListener("click", closeCheckout);

  // Máscaras simples para CPF e Telefone
  document.getElementById("buyerDoc").addEventListener("input", (e) => {
    let v = e.target.value.replace(/\D/g, "").slice(0, 11);
    v = v.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");
    e.target.value = v;
  });
  document.getElementById("buyerPhone").addEventListener("input", (e) => {
    let v = e.target.value.replace(/\D/g, "").slice(0, 11);
    v = v.replace(/^(\d{2})(\d)/g, "($1) $2").replace(/(\d{5})(\d)/, "$1-$2");
    e.target.value = v;
  });

  document.getElementById("checkoutForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    checkoutError.classList.add("hidden");
    const btn = document.getElementById("btnGeneratePix");
    btn.disabled = true;
    btn.textContent = "Gerando Pix na Sync Payments...";

    try {
      const payload = {
        plan: selectedPlan,
        name: document.getElementById("buyerName").value.trim(),
        email: document.getElementById("buyerEmail").value.trim(),
        document: document.getElementById("buyerDoc").value.trim(),
        phone: document.getElementById("buyerPhone").value.trim(),
      };
      const res = await fetch("/api/syncpay/cash-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Não foi possível gerar o Pix.");

      currentTxId = data.identifier;
      currentTxMeta = data.meta || "";
      document.getElementById("pixAmountTitle").textContent = `Valor: R$ ${Number(data.amount).toFixed(2).replace(".", ",")}`;
      document.getElementById("pixCodeBox").value = data.pix_code;
      document.getElementById("pixQrImg").src = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(data.pix_code)}`;
      document.getElementById("sandboxNotice").classList.toggle("hidden", data.mode !== "sandbox");

      checkoutStepForm.classList.add("hidden");
      checkoutStepPix.classList.remove("hidden");

      // Polling leve a cada 3s para liberar automaticamente assim que o webhook da SyncPay confirmar
      pollTimer = setInterval(async () => {
        if (!currentTxId) return;
        try {
          const stRes = await fetch(`/api/syncpay/status?identifier=${encodeURIComponent(currentTxId)}&meta=${encodeURIComponent(currentTxMeta)}`);
          const stData = await stRes.json();
          if (stData.ok && stData.status === "completed" && stData.access) {
            showUnlockedSuccess(stData.access);
          }
        } catch {}
      }, 3000);
    } catch (err) {
      checkoutError.textContent = err.message;
      checkoutError.classList.remove("hidden");
    } finally {
      btn.disabled = false;
      btn.textContent = "⚡ Gerar Pix Instantâneo →";
    }
  });

  document.getElementById("btnCopyPix").addEventListener("click", async () => {
    const code = document.getElementById("pixCodeBox").value;
    try {
      await navigator.clipboard.writeText(code);
      document.getElementById("btnCopyPix").textContent = "✓ Código Pix Copiado!";
      setTimeout(() => {
        document.getElementById("btnCopyPix").textContent = "📋 Copiar Código Pix";
      }, 2500);
    } catch {}
  });

  document.getElementById("btnSimulateWebhookPaid").addEventListener("click", async () => {
    if (!currentTxId) return;
    const res = await fetch("/api/syncpay/simulate-paid", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: currentTxId, meta: currentTxMeta }),
    });
    const data = await res.json();
    if (data.ok && data.access) showUnlockedSuccess(data.access);
  });

  // 5) Login / Já comprei Modal
  const loginModal = document.getElementById("loginModal");
  const openLoginBtn = document.getElementById("btnOpenLogin");
  if (openLoginBtn && !existing) {
    openLoginBtn.addEventListener("click", () => {
      loginModal.classList.remove("hidden");
      loginModal.setAttribute("aria-hidden", "false");
    });
  }
  const closeLogin = () => {
    loginModal.classList.add("hidden");
    loginModal.setAttribute("aria-hidden", "true");
  };
  document.getElementById("closeLogin").addEventListener("click", closeLogin);
  loginModal.querySelector(".modal-backdrop").addEventListener("click", closeLogin);

  document.getElementById("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const val = document.getElementById("accessCodeInput").value;
    const errEl = document.getElementById("loginError");
    const res = await Auth.verifyCodeOrEmail(val);
    if (res.ok) {
      window.location.href = "app.html";
    } else {
      errEl.textContent = res.error;
      errEl.classList.remove("hidden");
    }
  });

  // 6) Garante vídeos em loop contínuo, sem som e sem controles
  document.querySelectorAll("video").forEach((v) => {
    v.muted = true;
    v.loop = true;
    v.controls = false;
    v.play().catch(() => {});
  });
})();
