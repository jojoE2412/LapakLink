const assert = require('node:assert/strict');
const test = require('node:test');
const { registerEditHandler } = require('../src/handlers/edit');

test('/edit responds with a useful message when the user has no profiles', async () => {
  let commandPattern;
  let commandHandler;
  const replies = [];
  const query = {
    select() {
      return this;
    },
    eq() {
      return this;
    },
    order: async () => ({ data: [], error: null }),
  };
  const supabase = { from: () => query };
  const bot = {
    onText(pattern, handler) {
      if (pattern.test('/edit')) {
        commandPattern = pattern;
        commandHandler = handler;
      }
    },
    sendMessage: async (...args) => {
      replies.push(args);
    },
  };

  registerEditHandler(bot, supabase, {});
  assert.ok(commandPattern);

  await commandHandler({ chat: { id: 123 }, from: { id: 123 }, text: '/edit' });

  assert.match(replies[0][1], /Saya belum menemukan profil usaha untuk akun Anda/);
});
