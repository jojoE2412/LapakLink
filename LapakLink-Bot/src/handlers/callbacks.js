const { createSession } = require('../sessions');
const { parseThemeCallback } = require('../themes');
const { promptThemeSelection, saveBusinessToDatabase } = require('../services/business');

function registerCallbackHandler(bot, supabase, userSessions) {
  bot.on('callback_query', async (query) => {
    const chatId = query.message && query.message.chat.id;
    const data = query.data || '';

    await bot.answerCallbackQuery(query.id);

    if (chatId === undefined) {
      return;
    }

    if (!userSessions[chatId] && !data.startsWith('type_')) {
      await bot.sendMessage(
        chatId,
        '⚠️ Sesi sebelumnya sudah berakhir karena bot diperbarui. Silakan ketik /daftar untuk memulai dari awal.'
      );
      return;
    }

    if (!userSessions[chatId]) {
      userSessions[chatId] = createSession();
    }

    const session = userSessions[chatId];

    if (data.startsWith('type_')) {
      const businessType = data.split('_')[1];
      session.business_type = businessType;
      session.step = 'ASK_NAME';

      const promptText =
        businessType === 'product'
          ? '🛍️ Apa *Nama Toko / Brand* Anda?\n_(Contoh: Kopi Senja Official)_'
          : '🛠️ Apa *Nama Jasa / Studio* Anda?\n_(Contoh: Solusi Service AC)_';

      await bot.sendMessage(chatId, promptText, { parse_mode: 'Markdown' });
      return;
    }

    if (data === 'done_photos') {
      session.step = 'ASK_VIDEO';
      await bot.sendMessage(
        chatId,
        '🎥 Kirimkan *1 Video Pendek Promosi* (atau link video), atau tekan *Lewati Video*.',
        {
          parse_mode: 'Markdown',
          reply_markup: {
            inline_keyboard: [[{ text: '⏭️ Lewati Video', callback_data: 'skip_video' }]],
          },
        }
      );
      return;
    }

    if (data === 'skip_video') {
      session.video_url = null;
      await promptThemeSelection(bot, userSessions, chatId);
      return;
    }

    const selectedTheme = parseThemeCallback(data);
    if (selectedTheme) {
      if (session.step !== 'SELECT_THEME') {
        await bot.sendMessage(chatId, '⚠️ Silakan selesaikan data profil sebelum memilih tema.');
        return;
      }

      session.theme = selectedTheme;
      await saveBusinessToDatabase(bot, supabase, userSessions, chatId);
    }
  });
}

module.exports = { registerCallbackHandler };
