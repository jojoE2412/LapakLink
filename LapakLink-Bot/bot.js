require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');
const { createClient } = require('@supabase/supabase-js');
const axios = require('axios');
const { userSessions } = require('./src/sessions');
const { registerStartHandler } = require('./src/handlers/start');
const { registerCallbackHandler } = require('./src/handlers/callbacks');
const { registerMessageHandler } = require('./src/handlers/messages');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const botToken = process.env.TELEGRAM_BOT_TOKEN;

if (!supabaseUrl || !supabaseKey || !botToken) {
  console.error('❌ Pastikan TELEGRAM_BOT_TOKEN, SUPABASE_URL, dan SUPABASE_KEY sudah terisi di file .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);
const bot = new TelegramBot(botToken, { polling: true });

console.log('🤖 Bot LapakLink siap digunakan...');

bot.on('polling_error', (error) => {
  console.error('Polling error:', error.message);
});

registerStartHandler(bot, userSessions);
registerCallbackHandler(bot, supabase, userSessions);
registerMessageHandler(bot, supabase, axios, userSessions);
