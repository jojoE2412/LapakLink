const { listOwnedBusinesses } = require('../services/business-edit');
const { getBusinessUrl } = require('../helpers');

function registerProfileListHandler(bot, supabase) {
  bot.onText(/^\/profil(?:@\w+)?\s*$/i, async (msg) => {
    const chatId = msg.chat.id;

    try {
      const businesses = await listOwnedBusinesses(supabase, msg.from.id);
      if (businesses.length === 0) {
        await bot.sendMessage(
          chatId,
          'Belum ada profil usaha yang tersimpan untuk akun Anda. Ketik /BuatWeb untuk membuat profil pertama.'
        );
        return;
      }

      const profiles = businesses
        .map((business, index) => `${index + 1}. ${business.business_name}\n${getBusinessUrl(business.slug)}`)
        .join('\n\n');

      await bot.sendMessage(
        chatId,
        `Berikut profil usaha yang tersimpan untuk akun Anda:\n\n${profiles}\n\nUntuk mengubah salah satunya, ketik /edit.`
      );
    } catch (error) {
      console.error('Gagal mengambil daftar profil pengguna:', error);
      const message =
        error.code === '42501'
          ? 'Bot belum memiliki izin untuk membaca tabel profil. Jalankan sql/grant_businesses_bot_permissions.sql di Supabase SQL Editor.'
          : 'Daftar profil belum bisa dimuat. Periksa koneksi Supabase, lalu coba lagi.';
      await bot.sendMessage(chatId, `❌ ${message}`);
    }
  });
}

module.exports = { registerProfileListHandler };
