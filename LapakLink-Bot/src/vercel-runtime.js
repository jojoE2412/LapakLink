const { AsyncLocalStorage } = require('node:async_hooks');
const TelegramBot = require('node-telegram-bot-api');
const { createClient } = require('@supabase/supabase-js');
const axios = require('axios');
const { userSessions } = require('./sessions');
const { registerStartHandler } = require('./handlers/start');
const { registerCallbackHandler } = require('./handlers/callbacks');
const { registerMessageHandler } = require('./handlers/messages');
const { registerEditHandler } = require('./handlers/edit');
const { registerProfileListHandler } = require('./handlers/profiles');
const { registerDeleteProfileHandler } = require('./handlers/delete-profile');
const { isServiceRoleKey } = require('./services/supabase-key');
const { createRetryFetch } = require('./services/retry-fetch');
const { runWithProfileEnricher } = require('./services/profile-enrichment-context');
const { COMMANDS, registerCommandHandler } = require('./commands');

const pendingHandlers = new AsyncLocalStorage();
let runtime;
let commandsReady;

function wrapHandler(handler) {
  return (...args) => {
    const result = handler(...args);
    const pending = pendingHandlers.getStore();
    if (pending && result && typeof result.then === 'function') pending.push(result);
    return result;
  };
}

function createTrackedBot(bot) {
  return new Proxy(bot, {
    get(target, property) {
      if (property === 'on' || property === 'onText') {
        return (event, handler) => target[property](event, wrapHandler(handler));
      }
      const value = target[property];
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}

function getRuntime() {
  if (runtime) return runtime;
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!supabaseUrl || !serviceRoleKey || !botToken) {
    throw new Error('TELEGRAM_BOT_TOKEN, SUPABASE_URL, dan SUPABASE_SERVICE_ROLE_KEY wajib diatur.');
  }
  if (!isServiceRoleKey(serviceRoleKey)) throw new Error('SUPABASE_SERVICE_ROLE_KEY tidak valid untuk operasi bot.');

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    global: { fetch: createRetryFetch() },
  });
  const bot = new TelegramBot(botToken, { polling: false });
  const trackedBot = createTrackedBot(bot);
  registerStartHandler(trackedBot, userSessions);
  registerEditHandler(trackedBot, supabase, userSessions);
  registerProfileListHandler(trackedBot, supabase);
  registerDeleteProfileHandler(trackedBot, supabase, userSessions);
  registerCommandHandler(trackedBot, userSessions);
  registerCallbackHandler(trackedBot, supabase, userSessions);
  registerMessageHandler(trackedBot, supabase, axios, userSessions);

  runtime = { bot, supabase };
  return runtime;
}

async function processTelegramUpdate(update, enrichProfileText) {
  const chatId = update?.message?.chat?.id ?? update?.callback_query?.message?.chat?.id;
  if (chatId === undefined || chatId === null) return;

  const { bot, supabase } = getRuntime();
  if (!commandsReady) {
    commandsReady = bot.setMyCommands(COMMANDS).catch((error) => {
      commandsReady = undefined;
      throw error;
    });
  }
  await commandsReady;
  const key = String(chatId);
  const { data, error } = await supabase
    .from('bot_sessions')
    .select('session')
    .eq('chat_id', key)
    .maybeSingle();
  if (error) throw error;

  if (data?.session) userSessions[key] = data.session;
  else delete userSessions[key];

  const pending = [];
  await runWithProfileEnricher(enrichProfileText, () =>
    pendingHandlers.run(pending, async () => {
      bot.processUpdate(update);
      const results = await Promise.allSettled(pending);
      const failed = results.find((result) => result.status === 'rejected');
      if (failed) throw failed.reason;
    })
  );

  if (userSessions[key]) {
    const { error: saveError } = await supabase.from('bot_sessions').upsert({
      chat_id: key,
      session: userSessions[key],
      updated_at: new Date().toISOString(),
    });
    if (saveError) throw saveError;
  } else {
    const { error: deleteError } = await supabase.from('bot_sessions').delete().eq('chat_id', key);
    if (deleteError) throw deleteError;
  }
}

async function setTelegramCommands() {
  const { bot } = getRuntime();
  await bot.setMyCommands(COMMANDS);
}

module.exports = { processTelegramUpdate, setTelegramCommands };
