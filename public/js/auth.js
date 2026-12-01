"use strict";
// ===== AUTENTICAÇÃO, PERFIL, FOGUINHO (STREAK), XP E VIDAS RÁPIDAS =====

(function (global) {
  const STORAGE_KEY = "citando_regra_3d_access_v1";
  const PROGRESS_KEY = "citando_regra_3d_progress_v1";
  const VALID_DEMO_CODES = ["CR3D-VIP", "CITANDO3D", "DEMO-2026"];
  const HEART_REGEN_MS = 20000; // 1 vida volta a cada 20 segundos!

  function todayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function dayDiff(dateA, dateB) {
    if (!dateA || !dateB) return 999;
    const a = new Date(dateA + "T00:00:00");
    const b = new Date(dateB + "T00:00:00");
    return Math.round((b - a) / 86400000);
  }

  function generateCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const part = (n) =>
      Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
    return `CR3D-${part(4)}-${part(4)}`;
  }

  function getAccess() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      return data && data.active && data.token ? data : null;
    } catch {
      return null;
    }
  }

  function saveAccess(payload) {
    const record = {
      active: true,
      name: payload.name || "",
      email: payload.email || "aluno@citandoregra.com.br",
      plan: payload.plan || "vitalicio",
      method: payload.method || "pix",
      token: payload.token || generateCode(),
      activatedAt: payload.activatedAt || new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
    return record;
  }

  function revokeAccess() {
    localStorage.removeItem(STORAGE_KEY);
  }

  async function processCheckout({ name, email, plan, method }) {
    const token = generateCode();
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, plan, method, token }),
      });
      if (res.ok) {
        const json = await res.json();
        return saveAccess(json.access || { name, email, plan, method, token });
      }
    } catch {}
    return saveAccess({ name, email, plan, method, token });
  }

  async function verifyCodeOrEmail(input) {
    const clean = (input || "").trim();
    if (!clean) return { ok: false, error: "Digite seu código de acesso ou e-mail." };
    const upper = clean.toUpperCase();
    if (VALID_DEMO_CODES.includes(upper) || /^CR3D-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(upper)) {
      const acc = saveAccess({ token: upper, email: "web@citandoregra.com.br" });
      return { ok: true, access: acc };
    }
    try {
      const res = await fetch("/api/verify-access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: clean }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.ok && data.access) return { ok: true, access: saveAccess(data.access) };
      }
    } catch {}
    const current = getAccess();
    if (current && current.email && current.email.toLowerCase() === clean.toLowerCase()) {
      return { ok: true, access: current };
    }
    return {
      ok: false,
      error: "Código não encontrado. Use o código recebido após o pagamento ou teste com CR3D-VIP.",
    };
  }

  function checkUrlToken() {
    const params = new URLSearchParams(window.location.search);
    const tok = params.get("token");
    if (tok && (tok.startsWith("CR3D-") || VALID_DEMO_CODES.includes(tok.toUpperCase()))) {
      const acc = saveAccess({ token: tok.toUpperCase() });
      if (window.history && window.history.replaceState) {
        params.delete("token");
        const newUrl = window.location.pathname + (params.toString() ? "?" + params.toString() : "");
        window.history.replaceState({}, "", newUrl);
      }
      return acc;
    }
    return getAccess();
  }

  // ===== PROGRESSO, PERFIL, FOGUINHO (STREAK) E VIDAS RÁPIDAS =====
  function getProgress() {
    const today = todayStr();
    let p = {};
    try {
      p = JSON.parse(localStorage.getItem(PROGRESS_KEY) || "{}");
    } catch {
      p = {};
    }

    const acc = getAccess();
    const state = {
      profileName: typeof p.profileName === "string" ? p.profileName : (acc && acc.name ? acc.name : ""),
      avatar: typeof p.avatar === "string" && p.avatar ? p.avatar : "⚽",
      completed: Array.isArray(p.completed) ? p.completed : [],
      quizzes: p.quizzes || {},
      videoSolved: Array.isArray(p.videoSolved) ? p.videoSolved : [],
      xp: typeof p.xp === "number" ? p.xp : 0,
      dailyXp: p.dailyXpDate === today && typeof p.dailyXp === "number" ? p.dailyXp : 0,
      dailyXpDate: today,
      hearts: typeof p.hearts === "number" ? p.hearts : 5,
      lastHeartLostAt: typeof p.lastHeartLostAt === "number" ? p.lastHeartLostAt : 0,
      streak: typeof p.streak === "number" ? p.streak : 0,
      lastStreakDate: typeof p.lastStreakDate === "string" ? p.lastStreakDate : "",
      soundMuted: Boolean(p.soundMuted),
    };

    // Verifica se perdeu o foguinho (> 1 dia sem atividade)
    if (state.lastStreakDate && dayDiff(state.lastStreakDate, today) > 1) {
      state.streak = 0;
    }

    // Regeneração rápida de vidas (1 vida a cada 20s)
    let nextHeartInSec = 0;
    if (state.hearts < 5 && state.lastHeartLostAt > 0) {
      const elapsed = Date.now() - state.lastHeartLostAt;
      const gained = Math.floor(elapsed / HEART_REGEN_MS);
      if (gained > 0) {
        state.hearts = Math.min(5, state.hearts + gained);
        state.lastHeartLostAt = state.hearts >= 5 ? 0 : state.lastHeartLostAt + gained * HEART_REGEN_MS;
        localStorage.setItem(PROGRESS_KEY, JSON.stringify(state));
      }
      if (state.hearts < 5) {
        nextHeartInSec = Math.max(1, Math.ceil((HEART_REGEN_MS - (Date.now() - state.lastHeartLostAt)) / 1000));
      }
    }

    state.streakTodayDone = state.lastStreakDate === today;
    state.nextHeartInSec = nextHeartInSec;
    return state;
  }

  let syncTimer = null;
  function syncToServer(state) {
    const acc = getAccess();
    if (!acc || !acc.token) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
      fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: acc.token, progress: state }),
      }).catch(() => {});
    }, 250);
  }

  async function syncFromServer() {
    const acc = getAccess();
    if (!acc || !acc.token) return getProgress();
    try {
      const res = await fetch(`/api/profile?token=${encodeURIComponent(acc.token)}`);
      if (res.ok) {
        const json = await res.json();
        if (json.ok && json.profile) {
          const local = getProgress();
          const remote = json.profile;
          // Faz merge mantendo maior XP / lições e nome preenchido
          const merged = Object.assign({}, local, remote, {
            xp: Math.max(local.xp || 0, remote.xp || 0),
            streak: Math.max(local.streak || 0, remote.streak || 0),
            completed: Array.from(new Set([...(local.completed || []), ...(remote.completed || [])])),
            videoSolved: Array.from(new Set([...(local.videoSolved || []), ...(remote.videoSolved || [])])),
            profileName: local.profileName || remote.profileName || "",
            avatar: local.profileName ? local.avatar : (remote.avatar || local.avatar),
          });
          localStorage.setItem(PROGRESS_KEY, JSON.stringify(merged));
        }
      }
    } catch {}
    return getProgress();
  }

  function saveProgressObj(p) {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
    syncToServer(p);
    return getProgress();
  }

  function touchStreak(p) {
    const today = todayStr();
    if (p.lastStreakDate !== today) {
      const diff = dayDiff(p.lastStreakDate, today);
      p.streak = diff === 1 ? (p.streak || 0) + 1 : 1;
      p.lastStreakDate = today;
    } else if (!p.streak) {
      p.streak = 1;
    }
  }

  function saveProfile({ name, avatar }) {
    const p = getProgress();
    p.profileName = (name || "").trim().slice(0, 32);
    if (avatar) p.avatar = avatar;
    return saveProgressObj(p);
  }

  function addXP(amount, activateStreak) {
    const p = getProgress();
    const gain = Math.max(0, amount || 0);
    p.xp += gain;
    p.dailyXp = (p.dailyXp || 0) + gain;
    p.dailyXpDate = todayStr();
    if (activateStreak !== false && gain > 0) touchStreak(p);
    return saveProgressObj(p);
  }

  function loseHeart() {
    const p = getProgress();
    p.hearts = Math.max(0, p.hearts - 1);
    if (p.hearts < 5 && !p.lastHeartLostAt) {
      p.lastHeartLostAt = Date.now();
    }
    return saveProgressObj(p);
  }

  function refillHearts() {
    const p = getProgress();
    p.hearts = 5;
    p.lastHeartLostAt = 0;
    return saveProgressObj(p);
  }

  function toggleMute() {
    const p = getProgress();
    p.soundMuted = !p.soundMuted;
    return saveProgressObj(p);
  }

  function markRuleCompleted(ruleId, bonusXp) {
    const p = getProgress();
    const firstTime = !p.completed.includes(ruleId);
    const gain = firstTime ? (bonusXp || 60) : 15;
    if (firstTime) p.completed.push(ruleId);
    p.xp += gain;
    p.dailyXp = (p.dailyXp || 0) + gain;
    p.dailyXpDate = todayStr();
    touchStreak(p);
    return saveProgressObj(p);
  }

  function saveQuizResult(ruleId, correct) {
    const p = getProgress();
    p.quizzes[ruleId] = Boolean(correct);
    if (correct) touchStreak(p);
    return saveProgressObj(p);
  }

  function markVideoSolved(videoId, gainXp) {
    const p = getProgress();
    if (!p.videoSolved.includes(videoId)) p.videoSolved.push(videoId);
    const gain = gainXp || 30;
    p.xp += gain;
    p.dailyXp = (p.dailyXp || 0) + gain;
    p.dailyXpDate = todayStr();
    touchStreak(p);
    return saveProgressObj(p);
  }

  global.CitandoAuth = {
    getAccess,
    saveAccess,
    revokeAccess,
    processCheckout,
    verifyCodeOrEmail,
    checkUrlToken,
    getProgress,
    syncFromServer,
    saveProfile,
    addXP,
    loseHeart,
    refillHearts,
    toggleMute,
    markRuleCompleted,
    saveQuizResult,
    markVideoSolved,
  };

  // Remove qualquer Service Worker antigo no navegador para garantir atualizações instantâneas
  if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
    navigator.serviceWorker.getRegistrations().then((regs) => {
      regs.forEach((r) => r.unregister());
    }).catch(() => {});
  }
  if (typeof caches !== "undefined") {
    caches.keys().then((keys) => keys.forEach((k) => caches.delete(k))).catch(() => {});
  }
})(window);
