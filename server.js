"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

// Carrega variáveis do arquivo .env em desenvolvimento local (sem dependência externa)
(function loadEnv() {
  const envPath = path.join(__dirname, ".env");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
})();

const syncpay = require("./services/syncpay");
const mailer = require("./services/mailer");

const PORT = process.env.PORT || 3040;
const ROOT = path.join(__dirname, "public");
const DATA_DIR = process.env.VERCEL ? path.join("/tmp", "citando-regra-data") : path.join(__dirname, "data");
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");
const PROFILES_FILE = path.join(DATA_DIR, "profiles.json");

const PLAN_PRICES = {
  essencial: 29.9,
  vitalicio: 47.0,
};

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4",
};

function hmacSecret() {
  return process.env.SYNCPAY_CLIENT_SECRET || process.env.SESSION_SECRET || "citando-regra-dev-secret";
}

function tokenForIdentifier(identifier) {
  const hex = crypto.createHmac("sha256", hmacSecret()).update(String(identifier)).digest("hex").toUpperCase();
  return `CR3D-${hex.slice(0, 4)}-${hex.slice(4, 8)}`;
}

function signMeta(obj) {
  const b64 = Buffer.from(JSON.stringify(obj), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", hmacSecret()).update(b64).digest("base64url");
  return `${b64}.${sig}`;
}

function verifyMeta(metaStr) {
  if (!metaStr || typeof metaStr !== "string" || !metaStr.includes(".")) return null;
  const [b64, sig] = metaStr.split(".");
  const expected = crypto.createHmac("sha256", hmacSecret()).update(b64).digest("base64url");
  if (sig !== expected) return null;
  try {
    return JSON.parse(Buffer.from(b64, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

function generateAccessCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let a = "", b = "";
  for (let i = 0; i < 4; i++) {
    a += chars[crypto.randomInt(chars.length)];
    b += chars[crypto.randomInt(chars.length)];
  }
  return `CR3D-${a}-${b}`;
}

function readOrders() {
  try {
    if (!fs.existsSync(ORDERS_FILE)) return [];
    return JSON.parse(fs.readFileSync(ORDERS_FILE, "utf8"));
  } catch {
    return [];
  }
}

function writeOrders(list) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(ORDERS_FILE, JSON.stringify(list, null, 2));
  } catch {}
}

function upsertOrder(matchFn, createOrUpdateFn) {
  const list = readOrders();
  const idx = list.findIndex(matchFn);
  if (idx >= 0) {
    list[idx] = createOrUpdateFn(list[idx]);
    writeOrders(list);
    return list[idx];
  }
  const created = createOrUpdateFn(null);
  list.push(created);
  writeOrders(list);
  return created;
}

async function activateOrderAndSendEmail(order, appBaseUrl) {
  let updated = upsertOrder(
    (o) => o.identifier === order.identifier || o.token === order.token,
    (cur) => {
      const base = cur || order;
      return Object.assign({}, base, {
        active: true,
        status: "completed",
        paidAt: base.paidAt || new Date().toISOString(),
      });
    }
  );

  if (!updated.emailSent && updated.email) {
    try {
      const mailRes = await mailer.deliverAccessEmail(updated, appBaseUrl);
      updated = upsertOrder(
        (o) => o.identifier === updated.identifier || o.token === updated.token,
        (cur) => Object.assign({}, cur, { emailSent: true, emailProvider: mailRes.provider })
      );
    } catch (err) {
      console.error("[EMAIL ERROR]", err.message);
    }
  }
  return updated;
}

function readProfiles() {
  try {
    if (!fs.existsSync(PROFILES_FILE)) return {};
    return JSON.parse(fs.readFileSync(PROFILES_FILE, "utf8"));
  } catch {
    return {};
  }
}

function saveProfileRecord(token, data) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    const all = readProfiles();
    all[token] = Object.assign({}, all[token] || {}, data, { updatedAt: new Date().toISOString() });
    fs.writeFileSync(PROFILES_FILE, JSON.stringify(all, null, 2));
    return all[token];
  } catch {
    return data;
  }
}

function readJsonBody(req) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === "object") return Promise.resolve(req.body);
    try {
      return Promise.resolve(JSON.parse(String(req.body) || "{}"));
    } catch {
      return Promise.resolve({});
    }
  }
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1e6) req.destroy();
    });
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        reject(e);
      }
    });
  });
}

function getAppBaseUrl(req) {
  if (process.env.APP_URL && !process.env.APP_URL.includes("seudominio")) {
    return process.env.APP_URL.replace(/\/$/, "");
  }
  const host = req.headers["x-forwarded-host"] || req.headers.host || `localhost:${PORT}`;
  const proto = req.headers["x-forwarded-proto"] || (String(host).includes("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

async function handleRequest(req, res) {
  const urlPath = (req.url || "/").split("?")[0];
  const appBaseUrl = getAppBaseUrl(req);

  // Kill-switch para limpar qualquer Service Worker antigo no navegador
  if (urlPath === "/sw.js") {
    res.writeHead(200, {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate",
    });
    res.end(`
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", async () => {
  const keys = await caches.keys();
  await Promise.all(keys.map((k) => caches.delete(k)));
  await self.registration.unregister();
  const cs = await self.clients.matchAll({ type: "window" });
  cs.forEach((c) => c.navigate(c.url));
});
`);
    return;
  }

  // =========================================================================
  // 1) SYNC PAYMENTS — CRIAR COBRANÇA PIX (CASH-IN)
  // =========================================================================
  if (urlPath === "/api/syncpay/cash-in" && req.method === "POST") {
    try {
      const body = await readJsonBody(req);
      const plan = body.plan === "essencial" ? "essencial" : "vitalicio";
      const amount = PLAN_PRICES[plan];
      const name = String(body.name || "").trim();
      const email = String(body.email || "").trim();
      const doc = String(body.document || "").replace(/\D/g, "");
      const phone = String(body.phone || "").replace(/\D/g, "");

      if (!name || !email || doc.length < 11 || phone.length < 10) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false, error: "Preencha nome, e-mail, CPF (11 dígitos) e telefone com DDD." }));
        return;
      }

      const webhookUrl = process.env.SYNCPAY_WEBHOOK_URL || `${appBaseUrl}/api/syncpay/webhook`;

      let identifier, pixCode, mode;
      if (syncpay.isConfigured()) {
        const cashin = await syncpay.createPixCashIn({
          amount,
          description: `Citando Regra 3D (${plan === "essencial" ? "Essencial" : "Pro"})`,
          webhookUrl,
          client: { name, email, document: doc, phone },
        });
        identifier = cashin.identifier;
        pixCode = cashin.pix_code;
        mode = "live";
      } else {
        identifier = `sandbox-${crypto.randomUUID()}`;
        pixCode = `00020126580014br.gov.bcb.pix0136syncpay-sandbox-${identifier.slice(0, 12)}5204000053039865405${amount.toFixed(2)}5802BR5913CITANDO REGRA6009SAO PAULO62070503***6304ABCD`;
        mode = "sandbox";
      }

      const token = tokenForIdentifier(identifier);
      const meta = signMeta({ identifier, name, email, plan, amount });

      const pendingOrder = upsertOrder(
        (o) => o.identifier === identifier,
        () => ({
          identifier,
          token,
          active: false,
          status: "pending",
          plan,
          amount,
          method: "pix-syncpay",
          name,
          email,
          pix_code: pixCode,
          mode,
          emailSent: false,
          createdAt: new Date().toISOString(),
        })
      );

      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          ok: true,
          mode,
          identifier: pendingOrder.identifier,
          pix_code: pendingOrder.pix_code,
          amount: pendingOrder.amount,
          meta,
        })
      );
    } catch (err) {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: false, error: err.message || "Erro ao gerar Pix." }));
    }
    return;
  }

  // =========================================================================
  // 2) SYNC PAYMENTS — WEBHOOK DE PAGAMENTO (cashin.updated -> status: completed)
  // =========================================================================
  if (urlPath === "/api/syncpay/webhook" && req.method === "POST") {
    try {
      const raw = await readJsonBody(req);
      const payload = raw.data || raw;
      const txId = payload.id || payload.identifier;
      const status = String(payload.status || "").toLowerCase();

      if (txId && (status === "completed" || status === "paid")) {
        const list = readOrders();
        let found = list.find((o) => o.identifier === txId);
        if (!found && payload.client && payload.client.email) {
          found = {
            identifier: txId,
            token: tokenForIdentifier(txId),
            name: payload.client.name || "Assinante",
            email: payload.client.email,
            plan: Number(payload.amount) >= 40 ? "vitalicio" : "essencial",
            amount: Number(payload.amount) || 47,
            method: "pix-syncpay",
          };
        }
        if (found) {
          await activateOrderAndSendEmail(found, appBaseUrl);
        }
      }

      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: true }));
    } catch {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: false }));
    }
    return;
  }

  // =========================================================================
  // 3) SYNC PAYMENTS — CONSULTA DE STATUS (STATELESS PARA VERCEL + LOCAL)
  // =========================================================================
  if (urlPath === "/api/syncpay/status" && req.method === "GET") {
    const u = new URL(req.url, appBaseUrl);
    const identifier = u.searchParams.get("identifier") || "";
    const metaRaw = u.searchParams.get("meta") || "";
    const metaObj = verifyMeta(metaRaw);

    const list = readOrders();
    let order = list.find((o) => o.identifier === identifier);

    if (!order && metaObj && metaObj.identifier === identifier) {
      order = {
        identifier,
        token: tokenForIdentifier(identifier),
        active: false,
        status: "pending",
        plan: metaObj.plan,
        amount: metaObj.amount,
        name: metaObj.name,
        email: metaObj.email,
        emailSent: false,
      };
    }

    if (!order) {
      res.writeHead(404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: false, error: "Transação não encontrada" }));
      return;
    }

    if (!order.active && syncpay.isConfigured()) {
      const remote = await syncpay.getTransaction(identifier);
      const rData = (remote && (remote.data || remote)) || {};
      const remoteStatus = String(rData.status || "").toLowerCase();
      if (remoteStatus === "completed" || remoteStatus === "paid") {
        if (!order.email && rData.client && rData.client.email) {
          order.email = rData.client.email;
          order.name = rData.client.name || order.name;
        }
        order = await activateOrderAndSendEmail(order, appBaseUrl);
      }
    }

    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        ok: true,
        status: order.active ? "completed" : "pending",
        access: order.active
          ? {
              active: true,
              name: order.name,
              email: order.email,
              plan: order.plan,
              token: order.token,
              emailSent: Boolean(order.emailSent),
              emailProvider: order.emailProvider || null,
            }
          : null,
      })
    );
    return;
  }

  // =========================================================================
  // 4) SIMULAÇÃO DE WEBHOOK PAGO (MODO SANDBOX LOCAL SEM CHAVES LIVE)
  // =========================================================================
  if (urlPath === "/api/syncpay/simulate-paid" && req.method === "POST") {
    try {
      if (syncpay.isConfigured() && process.env.ALLOW_SANDBOX_SIM !== "1") {
        res.writeHead(403, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false, error: "Desabilitado em produção." }));
        return;
      }
      const body = await readJsonBody(req);
      const list = readOrders();
      let found = list.find((o) => o.identifier === body.identifier);
      if (!found && body.meta) {
        const m = verifyMeta(body.meta);
        if (m && m.identifier === body.identifier) {
          found = {
            identifier: m.identifier,
            token: tokenForIdentifier(m.identifier),
            name: m.name,
            email: m.email,
            plan: m.plan,
            amount: m.amount,
          };
        }
      }
      if (!found) {
        res.writeHead(404, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false, error: "Pedido não encontrado." }));
        return;
      }
      const activated = await activateOrderAndSendEmail(found, appBaseUrl);
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: true, access: activated }));
    } catch {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: false }));
    }
    return;
  }

  // API: Checkout direto
  if (urlPath === "/api/checkout" && req.method === "POST") {
    try {
      const body = await readJsonBody(req);
      const order = {
        identifier: `demo-${crypto.randomUUID()}`,
        active: true,
        status: "completed",
        name: String(body.name || "Assinante").slice(0, 80),
        email: String(body.email || "aluno@citandoregra.com.br").slice(0, 120),
        plan: body.plan === "essencial" ? "essencial" : "vitalicio",
        method: body.method || "pix",
        token: String(body.token || generateAccessCode()).toUpperCase(),
        activatedAt: new Date().toISOString(),
      };
      const saved = await activateOrderAndSendEmail(order, appBaseUrl);
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: true, access: saved }));
    } catch {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: false }));
    }
    return;
  }

  // API: Verificar código ou e-mail já pago
  if (urlPath === "/api/verify-access" && req.method === "POST") {
    try {
      const body = await readJsonBody(req);
      const q = String(body.query || "").trim().toLowerCase();
      const orders = readOrders();
      const found = orders.find(
        (o) => o.active && (o.token.toLowerCase() === q || o.email.toLowerCase() === q)
      );
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(found ? { ok: true, access: found } : { ok: false }));
    } catch {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: false }));
    }
    return;
  }

  // API: Perfil, Foguinho (Streak), XP e Vidas
  if (urlPath === "/api/profile" && req.method === "GET") {
    const u = new URL(req.url, appBaseUrl);
    const token = (u.searchParams.get("token") || "").toUpperCase();
    const all = readProfiles();
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, profile: token ? all[token] || null : null }));
    return;
  }

  if (urlPath === "/api/profile" && req.method === "POST") {
    try {
      const body = await readJsonBody(req);
      const token = String(body.token || "").trim().toUpperCase();
      if (!token) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false }));
        return;
      }
      const saved = saveProfileRecord(token, body.progress || {});
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: true, profile: saved }));
    } catch {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: false }));
    }
    return;
  }

  // Static files (local server; na Vercel a CDN já entrega direto)
  const safePath = path.normalize(urlPath === "/" ? "/index.html" : urlPath).replace(/^(\.\.[/\\])+/, "");
  const fullPath = path.join(ROOT, safePath);

  if (!fullPath.startsWith(ROOT) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("404 Not Found");
    return;
  }

  const ext = path.extname(fullPath).toLowerCase();
  const mime = MIME[ext] || "application/octet-stream";
  const stat = fs.statSync(fullPath);

  if (req.headers.range && ext === ".mp4") {
    const parts = req.headers.range.replace(/bytes=/, "").split("-");
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
    const chunkSize = end - start + 1;
    res.writeHead(206, {
      "Content-Range": `bytes ${start}-${end}/${stat.size}`,
      "Accept-Ranges": "bytes",
      "Content-Length": chunkSize,
      "Content-Type": mime,
    });
    fs.createReadStream(fullPath, { start, end }).pipe(res);
    return;
  }

  const headers = {
    "Content-Type": mime,
    "Content-Length": stat.size,
    "Accept-Ranges": "bytes",
  };
  if (ext === ".html" || ext === ".css" || ext === ".js") {
    headers["Cache-Control"] = "no-store, no-cache, must-revalidate";
  }
  res.writeHead(200, headers);
  fs.createReadStream(fullPath).pipe(res);
}

if (require.main === module) {
  const server = http.createServer(handleRequest);
  server.listen(PORT, () => {
    console.log(`Citando Regra 3D rodando em http://localhost:${PORT} (SyncPay: ${syncpay.isConfigured() ? "LIVE" : "SANDBOX"})`);
  });
}

module.exports = handleRequest;
