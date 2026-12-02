const { listOwnedBusinesses, deleteOwnedBusiness } = require('../services/business-edit');

function createDeleteProfileKeyboard(businesses) {
  const rows = businesses.map((business) => [{
    text: business.business_name,
    callback_data: `delete_profile:${business.id}`,
  }]);
  return { inline_keyboard: rows };
}

function registerDeleteProfileHandler(bot, supabase, userSessions) {
  bot.onText(/^\/hapusprofile(?:@\w+)?\s*$/i, async (msg) => {
    const chatId = msg.chat.id;
    const telegramUserId = msg.from.id;

    try {
      const businesses = await listOwnedBusinesses(supabase, telegramUserId);
      if (businesses.length === 0) {
        await bot.sendMessage(chatId, 'Anda belum memiliki profil usaha yang bisa dihapus.');
        return;
      }

      userSessions[chatId] = {
        mode: 'delete_profile',
        step: 'SELECT_PROFILE_TO_DELETE',
        telegram_user_id: telegramUserId,
      };
      await bot.sendMessage(chatId, 'Pilih profil yang ingin dihapus. Bot akan meminta konfirmasi sebelum menghapusnya:', {
        reply_markup: createDeleteProfileKeyboard(businesses),
      });
    } catch (error) {
      console.error('Gagal mengambil profil untuk dihapus:', error);
      await bot.sendMessage(chatId, 'Daftar profil belum bisa dimuat. Periksa koneksi Supabase, lalu coba lagi.');
    }
  });

  bot.on('callback_query', async (query) => {
    const data = query.data || '';
    if (!data.startsWith('delete_profile:') && !data.startsWith('confirm_delete_profile:') && data !== 'cancel_delete_profile') {
      return;
    }

    const chatId = query.message && query.message.chat.id;
    const session = chatId === undefined ? null : userSessions[chatId];
    if (!session || session.mode !== 'delete_profile' || session.telegram_user_id !== query.from.id) {
      return;
    }

    if (data === 'cancel_delete_profile') {
      delete userSessions[chatId];
      await bot.sendMessage(chatId, 'Penghapusan dibatalkan.');
      return;
    }

    if (data.startsWith('delete_profile:')) {
      if (session.step !== 'SELECT_PROFILE_TO_DELETE') return;
      const businessId = data.slice('delete_profile:'.length);
      try {
        const business = (await listOwnedBusinesses(supabase, query.from.id))
          .find((item) => String(item.id) === businessId);
        if (!business) {
          delete userSessions[chatId];
          await bot.sendMessage(chatId, 'Profil tidak ditemukan atau bukan milik akun Anda. Jalankan /hapusprofile lagi.');
          return;
        }

        session.step = 'CONFIRM_DELETE_PROFILE';
        session.business_id = businessId;
        session.business_name = business.business_name;
        await bot.sendMessage(chatId, `Yakin ingin menghapus profil "${business.business_name}"? Tindakan ini tidak dapat dibatalkan.`, {
          reply_markup: {
            inline_keyboard: [[
              { text: 'Ya, hapus profil', callback_data: `confirm_delete_profile:${businessId}` },
              { text: 'Batalkan', callback_data: 'cancel_delete_profile' },
            ]],
          },
        });
      } catch (error) {
        console.error('Gagal memeriksa profil sebelum dihapus:', error);
        await bot.sendMessage(chatId, 'Profil belum bisa diperiksa. Periksa koneksi Supabase, lalu coba lagi.');
      }
      return;
    }

    if (data.startsWith('confirm_delete_profile:')) {
      if (session.step !== 'CONFIRM_DELETE_PROFILE' || session.business_id !== data.slice('confirm_delete_profile:'.length)) return;
      try {
        const deleted = await deleteOwnedBusiness(supabase, query.from.id, session.business_id);
        delete userSessions[chatId];
        await bot.sendMessage(chatId, deleted
          ? `Profil "${session.business_name}" berhasil dihapus.`
          : 'Profil tidak ditemukan atau bukan milik akun Anda.');
      } catch (error) {
        console.error('Gagal menghapus profil:', error);
        await bot.sendMessage(chatId, error.code === '42501'
          ? 'Bot belum memiliki izin menghapus profil. Jalankan sql/grant_businesses_bot_permissions.sql di Supabase SQL Editor.'
          : 'Profil belum berhasil dihapus. Periksa koneksi Supabase, lalu coba lagi.');
      }
    }
  });
}

module.exports = { createDeleteProfileKeyboard, registerDeleteProfileHandler };
