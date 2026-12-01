"use strict";
// ===== SERVIÇO DE ENTREGA DO CÓDIGO DE ACESSO POR E-MAIL (ZERO DEPENDÊNCIAS) =====
// Suporta: 1) Resend API (RESEND_API_KEY)  2) SMTP nativo TLS/STARTTLS (SMTP_HOST/USER/PASS)  3) Outbox local (data/sent_emails.json)

const fs = require("fs");
const path = require("path");
const net = require("net");
const tls = require("tls");

const OUTBOX_FILE = process.env.VERCEL
  ? path.join("/tmp", "citando-regra-data", "sent_emails.json")
  : path.join(__dirname, "..", "data", "sent_emails.json");

function buildAccessEmail({ name, email, token, plan, appBaseUrl }) {
  const base = (appBaseUrl || process.env.APP_URL || "http://localhost:3040").replace(/\/$/, "");
  const directLink = `${base}/app.html?token=${encodeURIComponent(token)}`;
  const planName = plan === "essencial" ? "Acesso Essencial 3D (Pagamento Único)" : "Citando Regra 3D Pro (Pagamento Único)";
  const safeName = (name || "Campeão").replace(/[<>]/g, "");

  const subject = `✅ Seu acesso ao Citando Regra 3D chegou! Código: ${token}`;
  const html = `
  <div style="font-family:Arial,sans-serif;background:#050507;color:#fafafa;padding:28px;border-radius:16px;max-width:560px;margin:0 auto;">
    <h2 style="color:#58cc02;margin-top:0;">Pagamento confirmado, ${safeName}!</h2>
    <p style="color:#d4d4d8;line-height:1.5;">
      Seu acesso web ao <strong>${planName}</strong> já está liberado — sem precisar baixar APK nem instalar nada.
    </p>
    <div style="background:#12141a;border:2px dashed #ffd21f;border-radius:12px;padding:18px;text-align:center;margin:20px 0;">
      <div style="font-size:12px;color:#a1a1aa;letter-spacing:1px;">SEU CÓDIGO PESSOAL DE ACESSO</div>
      <div style="font-size:26px;font-weight:900;color:#ffd21f;font-family:monospace;margin-top:6px;">${token}</div>
    </div>
    <p style="text-align:center;margin:24px 0;">
      <a href="${directLink}" style="display:inline-block;background:#58cc02;color:#052e05;font-weight:800;text-decoration:none;padding:14px 26px;border-radius:12px;font-size:16px;">
        Entrar no Web App 3D Agora →
      </a>
    </p>
    <p style="font-size:12px;color:#a1a1aa;">
      Ou acesse manualmente: <a href="${directLink}" style="color:#1cb0f6;">${directLink}</a>
    </p>
  </div>`;

  const text = `Pagamento confirmado, ${safeName}!\n\nPlano: ${planName}\nSeu código de acesso: ${token}\nEntre direto pelo navegador (sem APK): ${directLink}\n`;

  return { to: email, subject, html, text, directLink };
}

function logToOutbox(record) {
  const dir = path.dirname(OUTBOX_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  let list = [];
  try {
    if (fs.existsSync(OUTBOX_FILE)) list = JSON.parse(fs.readFileSync(OUTBOX_FILE, "utf8"));
  } catch {}
  list.push(Object.assign({}, record, { sentAt: new Date().toISOString() }));
  fs.writeFileSync(OUTBOX_FILE, JSON.stringify(list, null, 2));
}

async function sendViaResend({ to, subject, html, text }) {
  const from = process.env.MAIL_FROM || "Citando Regra 3D <onboarding@resend.dev>";
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to: [to], subject, html, text }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Resend erro ${res.status}`);
  return { provider: "resend", id: data.id };
}

function sendViaSmtp({ to, subject, html }) {
  return new Promise((resolve, reject) => {
    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT || 465);
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    const from = process.env.MAIL_FROM || user;

    let socket = port === 465
      ? tls.connect({ host, port, servername: host })
      : net.connect({ host, port });

    let step = 0;
    let buf = "";

    const sendLine = (line) => socket.write(line + "\r\n");

    const onData = (chunk) => {
      buf += chunk.toString();
      const lines = buf.split("\r\n");
      buf = lines.pop() || "";
      for (const line of lines) {
        if (!line || /^\d{3}-/.test(line)) continue; // espera última linha da resposta
        const code = Number(line.slice(0, 3));
        if (code >= 400) {
          socket.destroy();
          return reject(new Error(`SMTP ${line}`));
        }
        if (step === 0 && code === 220) {
          step = 1;
          sendLine(`EHLO citandoregra.local`);
        } else if (step === 1 && code === 250) {
          if (port !== 465) {
            step = 10;
            sendLine("STARTTLS");
          } else {
            step = 2;
            sendLine("AUTH LOGIN");
          }
        } else if (step === 10 && code === 220) {
          socket.removeListener("data", onData);
          socket = tls.connect({ socket, servername: host }, () => {
            step = 11;
            sendLine("EHLO citandoregra.local");
          });
          socket.on("data", onData);
          socket.on("error", reject);
        } else if (step === 11 && code === 250) {
          step = 2;
          sendLine("AUTH LOGIN");
        } else if (step === 2 && code === 334) {
          step = 3;
          sendLine(Buffer.from(user).toString("base64"));
        } else if (step === 3 && code === 334) {
          step = 4;
          sendLine(Buffer.from(pass).toString("base64"));
        } else if (step === 4 && code === 235) {
          step = 5;
          sendLine(`MAIL FROM:<${from.match(/<(.+)>/)?.[1] || from}>`);
        } else if (step === 5 && code === 250) {
          step = 6;
          sendLine(`RCPT TO:<${to}>`);
        } else if (step === 6 && (code === 250 || code === 251)) {
          step = 7;
          sendLine("DATA");
        } else if (step === 7 && code === 354) {
          step = 8;
          const msg = [
            `From: ${from}`,
            `To: ${to}`,
            `Subject: =?UTF-8?B?${Buffer.from(subject).toString("base64")}?=`,
            "MIME-Version: 1.0",
            "Content-Type: text/html; charset=UTF-8",
            "",
            html,
            ".",
          ].join("\r\n");
          sendLine(msg);
        } else if (step === 8 && code === 250) {
          step = 9;
          sendLine("QUIT");
          socket.end();
          resolve({ provider: "smtp" });
        }
      }
    };

    socket.on("data", onData);
    socket.on("error", reject);
  });
}

async function deliverAccessEmail(order, appBaseUrl) {
  const mail = buildAccessEmail({
    name: order.name,
    email: order.email,
    token: order.token,
    plan: order.plan,
    appBaseUrl,
  });

  if (process.env.RESEND_API_KEY) {
    const res = await sendViaResend(mail);
    logToOutbox({ to: mail.to, token: order.token, subject: mail.subject, provider: res.provider, directLink: mail.directLink });
    return res;
  }

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    const res = await sendViaSmtp(mail);
    logToOutbox({ to: mail.to, token: order.token, subject: mail.subject, provider: res.provider, directLink: mail.directLink });
    return res;
  }

  // Fallback local para testes sem credenciais SMTP/Resend configuradas
  logToOutbox({
    to: mail.to,
    token: order.token,
    subject: mail.subject,
    provider: "local-outbox",
    directLink: mail.directLink,
  });
  console.log(`[EMAIL-OUTBOX] Para: ${mail.to} | Código: ${order.token} | Link: ${mail.directLink}`);
  return { provider: "local-outbox" };
}

module.exports = {
  deliverAccessEmail,
  buildAccessEmail,
};
