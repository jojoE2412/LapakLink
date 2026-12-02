const { createSession } = require('../sessions');
const { formatCommandList } = require('../commands');

function registerStartHandler(bot, userSessions) {
  bot.onText(/^\/(?:start(?:@\w+)?(?:\s+\S+)?|buatweb(?:@\w+)?)\s*$/i, async (msg) => {
    const chatId = msg.chat.id;
    userSessions[chatId] = {
      ...createSession(),
      telegram_user_id: msg.from.id,
    };

    await bot.sendMessage(
      chatId,
      `👋 Halo! Saya LapakLink Bot. Saya akan membantu membuat profil usaha Anda.\n\nPerintah yang tersedia:\n${formatCommandList()}\n\nPilih jenis usaha untuk mulai mengisi profil:`,
      {
        reply_markup: {
          inline_keyboard: [
            [{ text: '🛍️ Produk / Barang', callback_data: 'type_product' }],
            [{ text: '🛠️ Jasa / Layanan', callback_data: 'type_service' }],
          ],
        },
      }
    );
  });
}

module.exports = { registerStartHandler };
