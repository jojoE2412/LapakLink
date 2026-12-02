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
const bot = new TelegramBot(botToken, {
  polling: {
    autoStart: false,
    interval: 3000,
  },
});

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

console.log('🤖 Bot LapakLink berjalan; menghubungkan polling Telegram...');
bot.setMyCommands(COMMANDS).catch((error) => {
  console.error('Gagal memperbarui menu perintah Telegram:', error.message);
});
bot.startPolling().catch((error) => {
  console.error('Gagal memulai polling Telegram:', error.message);
});
