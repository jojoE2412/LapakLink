const { createSession } = require('../sessions');
const { createThemeKeyboard, createColorKeyboard, parseThemeCallback, parseColorCallback, LAYOUT_BY_THEME } = require('../themes');
const { promptThemeSelection, promptColorSelection, saveBusinessToDatabase } = require('../services/business');
const { getBusinessUrl } = require('../helpers');
const {
  getOwnedBusiness,
  updateOwnedBusiness,
  EDITABLE_FIELDS,
} = require('../services/business-edit');
const { showEditFields } = require('./edit');
const { sendProfileQr } = require('../services/profile-qr');
const {
  getOpenRouterModel,
  refreshStoredBusinessEnrichment,
  safeDiagnosticReason,
} = require('../services/profile-enrichment');

function registerCallbackHandler(bot, supabase, userSessions) {
  bot.on('callback_query', async (query) => {
    const chatId = query.message && query.message.chat.id;
    const data = query.data || '';

    // Do not let a stale/expired Telegram callback acknowledgement prevent
    // the actual button action from being handled.
    try {
      await bot.answerCallbackQuery(query.id);
    } catch (error) {
      console.warn('Gagal mengakui callback Telegram:', error?.response?.body?.description || error?.message || 'unknown error');
    }

    if (chatId === undefined) {
      return;
    }

    if (!userSessions[chatId] && !data.startsWith('type_')) {
      await bot.sendMessage(
        chatId,
        'Sesi sebelumnya sudah berakhir karena bot dimulai ulang. Ketik /BuatWeb untuk memulai lagi.'
      );
      return;
    }

    if (!userSessions[chatId] && data.startsWith('type_')) {
      userSessions[chatId] = {
        ...createSession(),
        telegram_user_id: query.from.id,
      };
    }

    const session = userSessions[chatId];
    console.info('[telegram-callback]', data.split(':', 1)[0], 'step:', session?.step || 'none');
    if (session?.mode === 'edit' && session.telegram_user_id !== query.from.id) {
      await bot.sendMessage(chatId, 'Proses edit ini dimulai oleh pengguna lain. Minta pemiliknya untuk menyelesaikan atau membatalkannya.');
      return;
    }

    if (data.startsWith('edit_business:')) {
      if (session?.mode !== 'edit' || session.step !== 'SELECT_BUSINESS') {
        await bot.sendMessage(chatId, 'Sesi edit sudah tidak aktif. Ketik /edit untuk memulai lagi.');
        return;
      }

      const businessId = data.slice('edit_business:'.length);
      try {
        const business = await getOwnedBusiness(supabase, query.from.id, businessId);
        if (!business) {
          await bot.sendMessage(chatId, 'Profil tidak ditemukan atau bukan milik akun Anda. Ketik /edit untuk memilih profil lagi.');
          return;
        }

        userSessions[chatId] = {
          ...session,
          ...business,
          edit_original_profile_text: {
            business_name: business.business_name,
            business_type: business.business_type,
            description: business.description,
            address: business.address,
            operating_hours: business.operating_hours,
            price_range: business.price_range,
          },
          mode: 'edit',
          step: 'SELECT_FIELD',
          telegram_user_id: query.from.id,
          business_id: business.id,
          edit_photo_urls: [],
        };
        await showEditFields(bot, userSessions[chatId], chatId);
      } catch (error) {
        console.error('Gagal memilih profil untuk diedit:', error);
        const message =
          error.code === '42501'
            ? 'Bot belum memiliki izin untuk membaca profil. Jalankan sql/grant_businesses_bot_permissions.sql di Supabase SQL Editor.'
            : 'Profil belum bisa dibuka. Periksa koneksi Supabase, lalu coba /edit lagi.';
        await bot.sendMessage(chatId, `❌ ${message}`);
      }
      return;
    }

    if (data.startsWith('edit_field:')) {
      if (session?.mode !== 'edit' || session.step !== 'SELECT_FIELD') {
        await bot.sendMessage(chatId, 'Sesi edit sudah tidak aktif. Ketik /edit untuk memulai lagi.');
        return;
      }

      const fieldKey = data.slice('edit_field:'.length);
      const field = EDITABLE_FIELDS.find((item) => item.key === fieldKey);
      if (!field) {
        await bot.sendMessage(chatId, 'Pilihan bagian profil tidak dikenali. Kembali ke menu /edit dan pilih lagi.');
        return;
      }

      session.edit_field = field.key;
      if (field.kind === 'theme') {
        session.step = 'EDIT_THEME';
        await bot.sendMessage(chatId, '🎨 Pilih tema baru untuk profil Anda:', {
          reply_markup: createThemeKeyboard(),
        });
      } else if (field.kind === 'photos') {
        session.step = 'EDIT_PHOTOS';
        session.edit_photo_urls = [];
        await bot.sendMessage(
          chatId,
          '📸 Kirim 1–5 foto baru. Foto ini akan menggantikan seluruh galeri setelah Anda menekan Selesai. Ketik /batal jika ingin membatalkan.',
          {
            reply_markup: {
              inline_keyboard: [
                [{ text: 'Selesai', callback_data: 'edit_photos_done' }],
                [{ text: 'Hapus semua foto', callback_data: 'edit_photos_clear' }],
              ],
            },
          }
        );
      } else if (field.kind === 'video') {
        session.step = 'EDIT_VIDEO';
        await bot.sendMessage(
          chatId,
          '🎥 Kirim video atau tautan video yang baru. Untuk menghapus video, ketik *hapus*. Ketik /batal jika ingin membatalkan.',
          { parse_mode: 'Markdown' }
        );
      } else {
        session.step = 'EDIT_VALUE';
        const clearHint = field.key === 'maps_url' ? '\nKetik *hapus* untuk mengosongkan tautan.' : '';
        await bot.sendMessage(
          chatId,
          `Silakan kirim nilai baru untuk *${field.label}*.${clearHint}\nKetik /batal jika ingin membatalkan.`,
          { parse_mode: 'Markdown' }
        );
      }
      return;
    }

    if (data === 'edit_photos_done' || data === 'edit_photos_clear') {
      if (session?.mode !== 'edit' || session.step !== 'EDIT_PHOTOS') {
        await bot.sendMessage(chatId, 'Sesi edit foto sudah tidak aktif. Ketik /edit untuk memulai lagi.');
        return;
      }

      if (data === 'edit_photos_done' && session.edit_photo_urls.length === 0) {
        await bot.sendMessage(chatId, 'Kirim setidaknya satu foto baru, atau pilih Hapus semua foto.');
        return;
      }

      const photoUrls = data === 'edit_photos_clear' ? [] : session.edit_photo_urls;
      try {
        const updated = await updateOwnedBusiness(
          supabase,
          query.from.id,
          session.business_id,
          'photo_urls',
          photoUrls
        );

        if (!updated) {
          delete userSessions[chatId];
          await bot.sendMessage(chatId, 'Profil tidak ditemukan atau bukan milik akun Anda. Ketik /edit untuk memilih profil lagi.');
          return;
        }

        session.edit_photo_urls = [];
        session.photo_urls = photoUrls;
        const notice = data === 'edit_photos_clear'
          ? '✅ Semua foto profil berhasil dihapus.'
          : `✅ Galeri berhasil diperbarui dengan ${photoUrls.length} foto.`;
        await showEditFields(bot, session, chatId, notice);
      } catch (error) {
        console.error('Gagal memperbarui galeri foto:', error);
        const message =
          error.code === '42501'
            ? 'Bot belum memiliki izin untuk memperbarui profil. Jalankan sql/grant_businesses_bot_permissions.sql di Supabase SQL Editor.'
            : 'Foto belum tersimpan. Periksa koneksi dan izin bucket portfolio-images, lalu coba lagi.';
        await bot.sendMessage(chatId, `❌ ${message}`);
      }
      return;
    }

    if (data === 'edit_finish') {
      if (session?.mode !== 'edit') {
        await bot.sendMessage(chatId, 'Sesi edit sudah tidak aktif. Ketik /edit untuk memulai lagi.');
        return;
      }

      try {
        console.info(
          `[ai-profile] Telegram edit_finish received: model="${getOpenRouterModel()}", ` +
          `OPENROUTER_API_KEY=${process.env.OPENROUTER_API_KEY ? 'available' : 'missing'}.`,
        );
        const refreshed = await refreshStoredBusinessEnrichment(
          bot,
          supabase,
          chatId,
          query.from.id,
          session.business_id,
          session.edit_original_profile_text
        );
        console.info(`[ai-profile] Telegram edit_finish enrichment status=${refreshed}.`);
      } catch (error) {
        console.error(`[ai-profile] Gagal memperbarui hasil AI setelah edit profil: ${safeDiagnosticReason(error)}`);
      }

      await bot.sendMessage(
        chatId,
        `✅ Selesai, perubahan profil sudah disimpan.\n\nLink profil:\n${getBusinessUrl(session.slug, undefined, session)}\n\nUntuk melihat profil lain, ketik /profil.`
      );
      try {
        await sendProfileQr(bot, chatId, session, 'QR PROFIL TERBARU');
      } catch (error) {
        console.error('QR profil setelah edit gagal dikirim:', error);
      }
      delete userSessions[chatId];
      return;
    }

    if (data.startsWith('type_')) {
      if (session?.mode === 'edit') {
        await bot.sendMessage(chatId, 'Selesaikan proses edit terlebih dahulu, atau ketik /batal untuk membatalkannya.');
        return;
      }

      const businessType = data.split('_')[1];
      session.business_type = businessType;
      session.step = 'ASK_NAME';

      const promptText =
        businessType === 'product'
          ? '🛍️ Baik, kita mulai dari nama toko atau brand Anda.\nContoh: Kopi Senja Official'
          : '🛠️ Baik, kita mulai dari nama jasa atau studio Anda.\nContoh: Solusi Service AC';

      await bot.sendMessage(chatId, promptText, { parse_mode: 'Markdown' });
      return;
    }

    if (data === 'done_photos') {
      if (session?.mode === 'edit') {
        await bot.sendMessage(chatId, 'Tombol ini untuk pembuatan profil baru. Untuk menyelesaikan edit foto, gunakan tombol Selesai di menu edit.');
        return;
      }

      if (session?.step !== 'ASK_PHOTOS') {
        const nextStepMessage = session?.step === 'ASK_VIDEO'
          ? 'Foto sudah selesai diproses. Kirim video profil atau tekan tombol Lewati Video untuk lanjut.'
          : session?.step === 'SELECT_THEME'
            ? 'Foto sudah selesai diproses. Pilih tema profil dari tombol yang tersedia untuk menyimpan usaha Anda.'
            : 'Sesi pengiriman foto sudah tidak aktif. Ketik /BuatWeb untuk memulai profil baru.';
        await bot.sendMessage(chatId, nextStepMessage);
        return;
      }

      session.step = 'ASK_VIDEO';
      await bot.sendMessage(
        chatId,
        `✅ ${session.photo_urls?.length || 0} foto berhasil tersimpan.\n\n🎥 Kirim video promosi singkat atau tautan video. Jika belum ada, tekan *Lewati video*.` ,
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
      if (session?.mode === 'edit' || session?.step !== 'ASK_VIDEO') {
        await bot.sendMessage(chatId, 'Sesi pengiriman video sudah berakhir. Ketik /BuatWeb untuk memulai profil baru.');
        return;
      }

      session.video_url = null;
      await promptThemeSelection(bot, userSessions, chatId);
      return;
    }

    const selectedColor = parseColorCallback(data);
    if (selectedColor) {
      if (session?.mode === 'edit' && session.step === 'EDIT_COLOR') {
        session.color = selectedColor;
        await showEditFields(
          bot,
          session,
          chatId,
          '✅ Warna tampilan dipilih. Tautan dan QR dengan warna ini akan dikirim saat Anda menekan Selesai edit.'
        );
        return;
      }

      if (session?.mode === 'edit' || session?.step !== 'SELECT_COLOR') {
        await bot.sendMessage(chatId, 'Pilih warna setelah memilih layout pada proses BuatWeb. Ketik /BuatWeb untuk memulai profil baru.');
        return;
      }

      session.color = selectedColor;
      await saveBusinessToDatabase(bot, supabase, userSessions, chatId);
      return;
    }

    const selectedTheme = parseThemeCallback(data);
    if (selectedTheme) {
      if (session?.mode === 'edit') {
        if (session.step !== 'EDIT_THEME') {
          await bot.sendMessage(chatId, 'Bot belum meminta pilihan tema. Kembali ke proses profil atau mulai lagi dengan /BuatWeb.');
          return;
        }

        try {
          const updated = await updateOwnedBusiness(
            supabase,
            query.from.id,
            session.business_id,
            'theme',
            selectedTheme
          );
          if (!updated) {
            delete userSessions[chatId];
            await bot.sendMessage(chatId, 'Profil tidak ditemukan atau bukan milik akun Anda. Ketik /edit untuk memilih profil lagi.');
            return;
          }

          session.theme = selectedTheme;
          session.layout = LAYOUT_BY_THEME[selectedTheme] || 'tema-standar';
          session.step = 'EDIT_COLOR';
          await bot.sendMessage(
            chatId,
            '✅ Tema berhasil diperbarui. Sekarang pilih warna dominan untuk tautan dan QR profil:',
            { reply_markup: createColorKeyboard() }
          );
          return;
        } catch (error) {
          console.error('Gagal memperbarui tema:', error);
          const message =
            error.code === '42501'
              ? 'Bot belum memiliki izin untuk memperbarui profil. Jalankan sql/grant_businesses_bot_permissions.sql di Supabase SQL Editor.'
              : 'Tema belum tersimpan. Periksa koneksi Supabase, lalu coba lagi.';
          await bot.sendMessage(chatId, `❌ ${message}`);
        }
        return;
      }

      if (session.step !== 'SELECT_THEME') {
        await bot.sendMessage(chatId, 'Selesaikan data profil terlebih dahulu, lalu pilih tema dari tombol yang tersedia.');
        return;
      }

      session.theme = selectedTheme;
      session.layout = LAYOUT_BY_THEME[selectedTheme] || 'tema-standar';
      await promptColorSelection(bot, session, chatId);
      return;
    }
  });
}

module.exports = { registerCallbackHandler };
