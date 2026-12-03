require('dotenv').config();

async function main() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || process.env.BASE_URL || '').replace(/\/+$/, '');
  const pathToken = process.env.TELEGRAM_WEBHOOK_PATH;
  const secretToken = process.env.TELEGRAM_WEBHOOK_SECRET;

  if (!token || !baseUrl || !/^https:\/\//i.test(baseUrl)) {
    throw new Error('Atur TELEGRAM_BOT_TOKEN dan URL produksi HTTPS pada NEXT_PUBLIC_SITE_URL atau BASE_URL.');
  }
  if (!/^[A-Za-z0-9_-]{24,200}$/.test(pathToken || '')) {
    throw new Error('TELEGRAM_WEBHOOK_PATH harus token acak 24–200 karakter (huruf, angka, _ atau -).');
  }
  if (!/^[A-Za-z0-9_-]{24,200}$/.test(secretToken || '')) {
    throw new Error('TELEGRAM_WEBHOOK_SECRET harus token acak terpisah dengan format yang sama.');
  }

  const response = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      url: `${baseUrl}/api/telegram/${pathToken}`,
      secret_token: secretToken,
      allowed_updates: ['message', 'callback_query'],
      max_connections: 1,
    }),
  });
  const result = await response.json();
  if (!response.ok || !result.ok) throw new Error(result.description || `Telegram API HTTP ${response.status}`);
  console.log(`Webhook aktif: ${baseUrl}/api/telegram/${pathToken}`);
}

main().catch((error) => {
  console.error('Gagal mendaftarkan webhook:', error.message);
  process.exitCode = 1;
});
