"use strict";
// ===== INTEGRAÇÃO OFICIAL SYNC PAYMENTS (https://docs.syncpayments.com.br/) =====

const BASE_URL = "https://api.syncpayments.com.br/api/partner/v1";

let cachedToken = null;
let cachedExpiresAt = 0;

function isConfigured() {
  return Boolean(process.env.SYNCPAY_CLIENT_ID && process.env.SYNCPAY_CLIENT_SECRET);
}

async function getAccessToken() {
  if (!isConfigured()) {
    throw new Error("SYNCPAY_CLIENT_ID e SYNCPAY_CLIENT_SECRET não configurados.");
  }

  // Reaproveita o token dentro da validade (1 hora), renovando 2 min antes de expirar
  if (cachedToken && Date.now() < cachedExpiresAt) {
    return cachedToken;
  }

  const res = await fetch(`${BASE_URL}/auth-token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      client_id: process.env.SYNCPAY_CLIENT_ID,
      client_secret: process.env.SYNCPAY_CLIENT_SECRET,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new Error(data.message || `Falha na autenticação SyncPay (${res.status})`);
  }

  cachedToken = data.access_token;
  const ttlMs = Math.max(60, (Number(data.expires_in) || 3600) - 120) * 1000;
  cachedExpiresAt = Date.now() + ttlMs;
  return cachedToken;
}

async function createPixCashIn({ amount, description, webhookUrl, client }) {
  const token = await getAccessToken();
  const payload = {
    amount: Number(amount),
    description: String(description || "Citando Regra 3D").slice(0, 120),
    client: {
      name: String(client.name || "Cliente").slice(0, 80),
      document: String(client.document || "").replace(/\D/g, ""),
      email: String(client.email || "").trim(),
      phone: String(client.phone || "").replace(/\D/g, ""),
    },
  };
  if (webhookUrl) payload.webhook_url = webhookUrl;

  const res = await fetch(`${BASE_URL}/cash-in`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.pix_code) {
    throw new Error(data.message || `Erro ao gerar Pix SyncPay (${res.status})`);
  }

  return {
    identifier: data.identifier,
    pix_code: data.pix_code,
    message: data.message,
  };
}

async function getTransaction(identifier) {
  if (!isConfigured() || !identifier) return null;
  const token = await getAccessToken();
  const res = await fetch(`${BASE_URL}/transaction/${encodeURIComponent(identifier)}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
  });
  if (!res.ok) return null;
  return res.json().catch(() => null);
}

module.exports = {
  isConfigured,
  getAccessToken,
  createPixCashIn,
  getTransaction,
};
