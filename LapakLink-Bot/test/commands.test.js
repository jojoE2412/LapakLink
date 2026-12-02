const assert = require('node:assert/strict');
const test = require('node:test');
const { registerCommandHandler } = require('../src/commands');

test('unknown commands receive the help list while known commands are ignored', async () => {
  const replies = [];
  let messageHandler;
  const bot = {
    onText() {},
    on(event, handler) {
      if (event === 'message') {
        messageHandler = handler;
      }
    },
    sendMessage: async (...args) => {
      replies.push(args);
    },
  };

  registerCommandHandler(bot, {});
  await messageHandler({ chat: { id: 1 }, text: '/wat' });
  await messageHandler({ chat: { id: 1 }, text: '/profil' });

  assert.equal(replies.length, 1);
  assert.match(replies[0][1], /\/profil/);
  assert.match(replies[0][1], /\/edit/);
});

test('plain text while idle receives the command list, but text during a process does not', async () => {
  const replies = [];
  let messageHandler;
  const bot = {
    onText() {},
    on(event, handler) {
      if (event === 'message') {
        messageHandler = handler;
      }
    },
    sendMessage: async (...args) => {
      replies.push(args);
    },
  };
  const userSessions = { 2: { step: 'ASK_NAME' } };

  registerCommandHandler(bot, userSessions);
  await messageHandler({ chat: { id: 1 }, text: 'halo' });
  await messageHandler({ chat: { id: 2 }, text: 'Toko saya' });

  assert.equal(replies.length, 1);
  assert.match(replies[0][1], /\/buatweb/);
  assert.match(replies[0][1], /\/profil/);
});
