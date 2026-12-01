# Como ativar o Checkout Sync Payments + Entrega por E-mail

1. Crie um arquivo `.env` na pasta `c:\Users\fabricio\Desktop\regras` copiando o modelo `.env.example`.
2. No painel da **Sync Payments**, gere seu `client_id` e `client_secret` e cole em `SYNCPAY_CLIENT_ID` e `SYNCPAY_CLIENT_SECRET`.
3. Configure o envio de e-mail no `.env`:
   - **Via Resend** (recomendado): preencha `RESEND_API_KEY` e `MAIL_FROM`.
   - **Via SMTP** (Gmail/Hostinger/Zoho): preencha `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` e `MAIL_FROM`.
   - Enquanto nenhum provedor de e-mail estiver no `.env`, os e-mails ficam salvos localmente em `data/sent_emails.json` para você testar.
4. Quando subir para seu domínio (`APP_URL=https://seusite.com`), as cobranças Pix geradas em `POST /api/syncpay/cash-in` já enviam automaticamente `webhook_url: https://seusite.com/api/syncpay/webhook`.
5. Quando o cliente paga o Pix:
   - A SyncPay envia o webhook `cashin.updated` (`status: "completed"`) para `/api/syncpay/webhook`.
   - O servidor ativa o código `CR3D-XXXX-XXXX`, envia o e-mail para o cliente com o código + link direto, e libera a tela do checkout na hora!
