require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');
const { createClient } = require('@supabase/supabase-js');
const axios = require('axios');
const { userSessions } = require('./src/sessions');
const { registerStartHandler } = require('./src/handlers/start');
const { registerCallbackHandler } = require('./src/handlers/callbacks');
const { registerMessageHandler } = require('./src/handlers/messages');
const { registerEditHandler } = require('./src/handlers/edit');
const { registerProfileListHandler } = require('./src/handlers/profiles');
const { registerDeleteProfileHandler } = require('./src/handlers/delete-profile');
const { isServiceRoleKey } = require('./src/services/supabase-key');
const { createRetryFetch } = require('./src/services/retry-fetch');
const { COMMANDS, registerCommandHandler } = require('./src/commands');
const { createWebhookServer } = require('./src/webhook-server');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const botToken = process.env.TELEGRAM_BOT_TOKEN;

if (!supabaseUrl || !supabaseServiceRoleKey || !botToken) {
  console.error(
    '❌ Pastikan TELEGRAM_BOT_TOKEN, SUPABASE_URL, dan SUPABASE_SERVICE_ROLE_KEY sudah dikonfigurasi.'
  );
  process.exit(1);
}

if (!isServiceRoleKey(supabaseServiceRoleKey)) {
  console.error(
    '❌ SUPABASE_SERVICE_ROLE_KEY harus berupa service_role JWT atau sb_secret_ key. Key anon/publishable tidak dapat mengedit profil.'
  );
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
  global: { fetch: createRetryFetch() },
});
const bot = new TelegramBot(botToken, { polling: false });

bot.on('polling_error', (error) => {
  console.error('Polling error (akan dicoba lagi):', error.message);
});

registerStartHandler(bot, userSessions);
registerEditHandler(bot, supabase, userSessions);
registerProfileListHandler(bot, supabase);
registerDeleteProfileHandler(bot, supabase, userSessions);
registerCommandHandler(bot, userSessions);
registerCallbackHandler(bot, supabase, userSessions);
registerMessageHandler(bot, supabase, axios, userSessions);

bot.on('message', (message) => {
  if (typeof message.text === 'string' && /^\/edit(?:@\w+)?(?:\s|$)/i.test(message.text)) {
    console.log('Perintah /edit diterima dari Telegram.');
  }
});

async function startPolling() {
  console.log('Bot LapakLink berjalan dalam mode polling...');
  bot.setMyCommands(COMMANDS).catch((error) => {
    console.error('Gagal memperbarui menu perintah Telegram:', error.message);
  });
  await bot.startPolling();
}

async function startWebhook() {
  const publicUrl = (process.env.WEBHOOK_BASE_URL || process.env.RENDER_EXTERNAL_URL || '').replace(/\/+$/, '');
  const pathToken = process.env.TELEGRAM_WEBHOOK_PATH;
  const secretToken = process.env.TELEGRAM_WEBHOOK_SECRET;
  const port = Number(process.env.PORT || 3000);

  if (!/^https:\/\//i.test(publicUrl)) throw new Error('WEBHOOK_BASE_URL harus berupa URL publik HTTPS.');
  if (!/^[A-Za-z0-9_-]{24,200}$/.test(pathToken || '')) {
    throw new Error('TELEGRAM_WEBHOOK_PATH harus token acak 24–200 karakter (huruf, angka, _ atau -).');
  }
  if (!/^[A-Za-z0-9_-]{24,200}$/.test(secretToken || '')) {
    throw new Error('TELEGRAM_WEBHOOK_SECRET harus token acak 24–200 karakter (huruf, angka, _ atau -).');
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT tidak valid.');

  const webhookPath = `/telegram/${pathToken}`;
  const server = createWebhookServer({ bot, webhookPath, secretToken });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '0.0.0.0', resolve);
  });

  try {
    bot.setMyCommands(COMMANDS).catch((error) => {
      console.error('Gagal memperbarui menu perintah Telegram:', error.message);
    });
    await bot.setWebHook(`${publicUrl}${webhookPath}`, {
      secret_token: secretToken,
      allowed_updates: ['message', 'callback_query'],
    });
  } catch (error) {
    await new Promise((resolve) => server.close(resolve));
    throw error;
  }

  console.log(`Bot LapakLink aktif dalam mode webhook. Health check: ${publicUrl}/healthz`);
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => server.close(() => process.exit(0)));
  }
}

if (process.env.BOT_MODE === 'webhook') {
  startWebhook().catch((error) => {
    console.error('Gagal memulai webhook Telegram:', error.message);
    process.exit(1);
  });
} else {
  startPolling().catch((error) => {
    console.error('Gagal memulai polling Telegram:', error.message);
    process.exit(1);
  });
}
