const { listOwnedBusinesses } = require('../services/business-edit');
const { getBusinessUrl } = require('../helpers');
const { sendProfileQr } = require('../services/profile-qr');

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

      await bot.sendMessage(
        chatId,
        `📚 Profil usaha Anda (${businesses.length})\nBerikut tautan dan QR Code untuk setiap profil. Pindai QR untuk membuka halaman usaha.\n\nUntuk mengubah profil, ketik /edit.`
      );

      for (const [index, business] of businesses.entries()) {
        const captionPrefix = `PROFIL ${index + 1} DARI ${businesses.length}`;
        try {
          await sendProfileQr(bot, chatId, business, captionPrefix);
        } catch (qrError) {
          console.error(`Gagal mengirim QR profil ${business.slug}:`, qrError);
          await bot.sendMessage(
            chatId,
            `${index + 1}. ${business.business_name}\n${getBusinessUrl(business.slug)}\n(QR belum berhasil dikirim)`
          );
        }
      }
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
