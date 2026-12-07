const assert = require('node:assert/strict');
const test = require('node:test');
const { registerProfileListHandler } = require('../src/handlers/profiles');

test('/profil lists profile names and links for the Telegram user', async () => {
  const telegramUserId = 12345;
  const calls = [];
  const query = {
    select(columns) {
      calls.push(['select', columns]);
      return this;
    },
    eq(column, value) {
      calls.push(['eq', column, value]);
      return this;
    },
    order: async () => ({
      data: [{ id: 'one', business_name: 'Warung Senja', slug: 'warung-senja' }],
      error: null,
    }),
  };
  const supabase = { from: () => query };
  const replies = [];
  let commandHandler;
  const bot = {
    onText(pattern, handler) {
      if (pattern.test('/profil')) {
        commandHandler = handler;
      }
    },
    sendMessage: async (...args) => {
      replies.push(args);
    },
    sendPhoto: async (...args) => {
      replies.push(args);
    },
  };

  registerProfileListHandler(bot, supabase);
  await commandHandler({
    chat: { id: telegramUserId },
    from: { id: telegramUserId },
    text: '/profil',
  });

  assert.deepEqual(calls, [
    ['select', 'id, slug, business_name, business_type, theme'],
    ['eq', 'telegram_user_id', telegramUserId],
  ]);
  assert.match(replies[1][2].caption, /Warung Senja/);
  assert.ok(replies[1][2].caption.includes('http://localhost:3000/u/warung-senja?layout=tema-standar&color=midnight-blue'));
});
