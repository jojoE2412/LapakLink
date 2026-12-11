const assert = require('node:assert/strict');
const test = require('node:test');
const { registerCallbackHandler } = require('../src/handlers/callbacks');

test('selecting an owned profile stores its database id in the edit session', async () => {
  const userId = 12345;
  const chatId = userId;
  const calls = [];
  const business = {
    id: 'profile-1',
    slug: 'warung',
    business_name: 'Warung',
    business_type: 'product',
    description: 'Kopi dan roti',
    address: 'Jl. Merdeka',
    operating_hours: 'Setiap hari 08.00-17.00',
    price_range: 'Rp 10.000',
    theme: 'minimal-modern',
  };
  const queryBuilder = {
    select(columns) {
      calls.push(['select', columns]);
      return this;
    },
    eq(column, value) {
      calls.push(['eq', column, value]);
      return this;
    },
    maybeSingle: async () => ({ data: business, error: null }),
  };
  const supabase = { from: () => queryBuilder };
  const sessions = {
    [chatId]: { mode: 'edit', step: 'SELECT_BUSINESS', telegram_user_id: userId },
  };
  let callbackHandler;
  const bot = {
    on(event, handler) {
      assert.equal(event, 'callback_query');
      callbackHandler = handler;
    },
    answerCallbackQuery: async () => {},
    sendMessage: async () => {},
  };

  registerCallbackHandler(bot, supabase, sessions);
  await callbackHandler({
    id: 'callback-id',
    from: { id: userId },
    message: { chat: { id: chatId } },
    data: 'edit_business:profile-1',
  });

  assert.equal(sessions[chatId].business_id, business.id);
  assert.equal(sessions[chatId].business_name, business.business_name);
  assert.deepEqual(sessions[chatId].edit_original_profile_text, {
    business_name: 'Warung',
    business_type: 'product',
    description: 'Kopi dan roti',
    address: 'Jl. Merdeka',
    operating_hours: 'Setiap hari 08.00-17.00',
    price_range: 'Rp 10.000',
  });
  assert.deepEqual(calls, [
    ['select', 'id, slug, business_name, business_type, description, address, operating_hours, price_range, theme'],
    ['eq', 'id', 'profile-1'],
    ['eq', 'telegram_user_id', userId],
  ]);
});
