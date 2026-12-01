const { createSession } = require('../sessions');

function registerStartHandler(bot, userSessions) {
  bot.onText(/\/start|\/daftar/, async (msg) => {
    const chatId = msg.chat.id;
    userSessions[chatId] = createSession();

    await bot.sendMessage(
      chatId,
      '👋 Selamat datang di *LapakLink Bot*!\n\nMari buat halaman profil web untuk usaha Anda.\nPilih jenis usaha Anda:',
      {
        parse_mode: 'Markdown',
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
