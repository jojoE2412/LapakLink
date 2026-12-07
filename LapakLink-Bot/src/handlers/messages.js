const { createSlug } = require('../helpers');
const {
  getMediaUploadFailureMessage,
  logMediaUploadFailure,
  uploadTelegramMedia,
} = require('../services/media');
const { promptThemeSelection } = require('../services/business');
const { saveEditField, showEditFields } = require('./edit');

function registerMessageHandler(bot, supabase, axios, userSessions) {
  bot.on('message', async (msg) => {
    const chatId = msg.chat.id;
    const session = userSessions[chatId];

    if (session?.mode === 'edit') {
      if (session.telegram_user_id !== msg.from.id) {
        await bot.sendMessage(chatId, 'Proses edit ini dimulai oleh pengguna lain. Minta pemiliknya untuk menyelesaikan atau membatalkannya.');
        return;
      }

      await handleEditMessage(bot, supabase, axios, userSessions, msg, session);
      return;
    }

    if (!session || (msg.text && msg.text.startsWith('/'))) {
      return;
    }

    switch (session.step) {
      case 'ASK_NAME': {
        const name = (msg.text || '').trim();
        if (!name) {
          await bot.sendMessage(chatId, 'Nama usaha belum terisi. Silakan kirim nama toko, brand, atau jasa Anda.');
          return;
        }

        session.business_name = name;
        session.slug = createSlug(name);
        session.step = 'ASK_DESC';

        const descPrompt =
          session.business_type === 'product'
            ? '📝 Ceritakan produk Anda dan apa yang membuatnya menarik.'
            : '📝 Ceritakan layanan yang Anda tawarkan dan keunggulannya.';

        await bot.sendMessage(chatId, descPrompt, { parse_mode: 'Markdown' });
        break;
      }

      case 'ASK_DESC': {
        const description = (msg.text || '').trim();
        if (!description) {
          await bot.sendMessage(chatId, 'Deskripsi masih kosong. Tuliskan beberapa kalimat tentang usaha Anda, lalu kirim lagi.');
          return;
        }

        session.description = description;
        session.step = 'ASK_ADDRESS';
        await bot.sendMessage(
          chatId,
          '📍 Di mana lokasi toko atau area layanan Anda?\nContoh: Jl. Slamet Riyadi No. 120, Surakarta'
        );
        break;
      }

      case 'ASK_ADDRESS': {
        const address = (msg.text || '').trim();
        if (!address) {
          await bot.sendMessage(chatId, 'Alamat belum terisi. Silakan kirim alamat toko atau area layanan Anda.');
          return;
        }

        session.address = address;
        session.step = 'ASK_MAPS';
        await bot.sendMessage(
          chatId,
          '🗺️ Kirim tautan Google Maps lokasi usaha Anda. Jika tidak ada, ketik *Lewati*.',
          { parse_mode: 'Markdown' }
        );
        break;
      }

      case 'ASK_MAPS': {
        const rawMaps = (msg.text || '').trim();
        session.maps_url = !rawMaps || rawMaps.toLowerCase() === 'lewati' ? null : rawMaps;
        session.step = 'ASK_HOURS';

        const hoursPrompt =
          session.business_type === 'product'
            ? '🕒 Kapan toko Anda buka?\nContoh: Senin–Minggu, 09.00–21.00 WIB'
            : '🕒 Kapan layanan Anda tersedia?\nContoh: Senin–Sabtu, 08.00–16.00 WIB';

        await bot.sendMessage(chatId, hoursPrompt);
        break;
      }

      case 'ASK_HOURS': {
        const hours = (msg.text || '').trim();
        if (!hours) {
          await bot.sendMessage(chatId, 'Jam operasional belum terisi. Silakan kirim jadwal usaha Anda.');
          return;
        }

        session.operating_hours = hours;
        session.step = 'ASK_PRICE';

        const pricePrompt =
          session.business_type === 'product'
            ? '💰 Berapa kisaran harga produk Anda?\nContoh: Rp15.000–Rp150.000'
            : '💰 Berapa kisaran tarif layanan Anda?\nContoh: Mulai Rp50.000 per kunjungan';

        await bot.sendMessage(chatId, pricePrompt);
        break;
      }

      case 'ASK_PRICE': {
        const price = (msg.text || '').trim();
        if (!price) {
          await bot.sendMessage(chatId, 'Kisaran harga atau tarif belum terisi. Silakan kirim nilainya.');
          return;
        }

        session.price_range = price;
        session.step = 'ASK_WHATSAPP';
        await bot.sendMessage(
          chatId,
          '📱 Kirim nomor WhatsApp aktif yang akan menerima pesanan.\nContoh: 6281234567890'
        );
        break;
      }

      case 'ASK_WHATSAPP': {
        const cleanedWa = (msg.text || '').replace(/\D/g, '');
        if (cleanedWa.length < 8) {
          await bot.sendMessage(
            chatId,
            'Nomor WhatsApp tampaknya belum valid. Kirim nomor aktif dengan minimal 8 angka, misalnya 6281234567890.'
          );
          return;
        }

        session.whatsapp_number = cleanedWa;
        session.step = 'ASK_PHOTOS';
        await bot.sendMessage(
          chatId,
          '📸 Kirim 1–5 foto produk atau portofolio, satu per satu. Kalau sudah selesai, tekan tombol *Selesai kirim foto*.',
          {
            parse_mode: 'Markdown',
            reply_markup: {
              inline_keyboard: [[{ text: '✅ Selesai Kirim Foto', callback_data: 'done_photos' }]],
            },
          }
        );
        break;
      }

      case 'ASK_PHOTOS': {
        if (msg.photo && msg.photo.length > 0) {
          if (session.photo_urls.length >= 5) {
            await bot.sendMessage(
              chatId,
              'Anda sudah mengirim 5 foto, yaitu batas maksimal. Tekan *Selesai kirim foto* untuk lanjut.'
            );
            return;
          }

          try {
            const photo = msg.photo[msg.photo.length - 1];
            const publicUrl = await uploadTelegramMedia({
              bot,
              axios,
              supabase,
              fileId: photo.file_id,
              fileName: `photos/photo_${chatId}_${Date.now()}_${session.photo_urls.length + 1}.jpg`,
              contentType: 'image/jpeg',
            });

            session.photo_urls.push(publicUrl);
            await bot.sendMessage(
              chatId,
              `✅ Foto ${session.photo_urls.length} berhasil disimpan. Kirim foto berikutnya atau tekan *Selesai kirim foto*.`,
              {
                parse_mode: 'Markdown',
                reply_markup: {
                  inline_keyboard: [[{ text: '✅ Selesai Kirim Foto', callback_data: 'done_photos' }]],
                },
              }
            );
          } catch (error) {
            logMediaUploadFailure('Upload foto gagal:', error);
            await bot.sendMessage(
              chatId,
              getMediaUploadFailureMessage(error)
            );
          }
        } else {
          await bot.sendMessage(chatId, 'Kirim foto, atau tekan *Selesai kirim foto* jika sudah selesai.');
        }
        break;
      }

      case 'ASK_VIDEO': {
        if (msg.video || (msg.document && msg.document.mime_type?.startsWith('video/'))) {
          try {
            const videoMedia = msg.video || msg.document;
            session.video_url = await uploadTelegramMedia({
              bot,
              axios,
              supabase,
              fileId: videoMedia.file_id,
              fileName: `videos/video_${chatId}_${Date.now()}.mp4`,
              contentType: videoMedia.mime_type || 'video/mp4',
            });

            await promptThemeSelection(bot, userSessions, chatId);
          } catch (error) {
            logMediaUploadFailure('Upload video gagal:', error);
            await bot.sendMessage(
              chatId,
              '❌ Video belum berhasil disimpan. Coba kirim ulang, kirim tautannya, atau tekan *Lewati video*.'
            );
          }
        } else if (msg.text) {
          const textValue = msg.text.trim();
          session.video_url = textValue.toLowerCase() === 'lewati' ? null : textValue;
          await promptThemeSelection(bot, userSessions, chatId);
        } else {
          await bot.sendMessage(
            chatId,
            'Kirim file atau tautan video. Jika tidak ada, ketik *Lewati* atau tekan *Lewati video*.'
          );
        }
        break;
      }

      case 'SELECT_THEME': {
        await bot.sendMessage(chatId, 'Silakan pilih tema menggunakan salah satu tombol di atas.');
        break;
      }

      case 'SELECT_COLOR': {
        await bot.sendMessage(chatId, 'Silakan pilih warna dominan menggunakan salah satu tombol di atas.');
        break;
      }
    }
  });
}

async function handleEditMessage(bot, supabase, axios, userSessions, msg, session) {
  const chatId = msg.chat.id;

  if (msg.text && msg.text.startsWith('/')) {
    return;
  }

  if (session.step === 'SELECT_BUSINESS') {
    await bot.sendMessage(chatId, 'Pilih profil usaha dari tombol di atas untuk melanjutkan.');
    return;
  }

  if (session.step === 'SELECT_FIELD') {
    await bot.sendMessage(chatId, 'Pilih bagian yang ingin diubah dari tombol di atas.');
    return;
  }

  if (session.step === 'EDIT_COLOR') {
    await bot.sendMessage(chatId, 'Pilih warna tampilan melalui salah satu tombol di atas.');
    return;
  }

  if (session.step === 'EDIT_VALUE') {
    if (!msg.text || !msg.text.trim()) {
      await bot.sendMessage(chatId, 'Kirim nilai pengganti dalam bentuk teks agar profil bisa diperbarui.');
      return;
    }

    const rawValue = msg.text.trim();
    const field = session.edit_field;
    let value = rawValue;

    if (field === 'whatsapp_number') {
      value = rawValue.replace(/\D/g, '');
      if (value.length < 8) {
        await bot.sendMessage(chatId, 'Nomor WhatsApp belum valid. Gunakan minimal 8 angka, misalnya 6281234567890.');
        return;
      }
    } else if (field === 'maps_url' && rawValue.toLowerCase() === 'hapus') {
      value = null;
    } else if (['business_name', 'description', 'address', 'operating_hours', 'price_range'].includes(field) && !rawValue) {
      await bot.sendMessage(chatId, 'Bagian ini tidak boleh kosong. Silakan kirim nilai baru.');
      return;
    }

    const updated = await saveEditField(bot, supabase, userSessions, chatId, field, value);
    if (updated) {
      await showEditFields(bot, session, chatId, '✅ Perubahan berhasil disimpan.');
    }
    return;
  }

  if (session.step === 'EDIT_VIDEO') {
    if (msg.video || (msg.document && msg.document.mime_type?.startsWith('video/'))) {
      try {
        const videoMedia = msg.video || msg.document;
        const videoUrl = await uploadTelegramMedia({
          bot,
          axios,
          supabase,
          fileId: videoMedia.file_id,
          fileName: `videos/video_${chatId}_${Date.now()}.mp4`,
          contentType: videoMedia.mime_type || 'video/mp4',
        });
        const updated = await saveEditField(
          bot,
          supabase,
          userSessions,
          chatId,
          'video_url',
          videoUrl
        );
        if (updated) {
          await showEditFields(bot, session, chatId, '✅ Video profil berhasil diperbarui.');
        }
      } catch (error) {
        logMediaUploadFailure('Gagal mengunggah video profil baru:', error);
        await bot.sendMessage(chatId, '❌ Video gagal diunggah. Silakan coba lagi atau kirim tautan video.');
      }
      return;
    }

    if (msg.text) {
      const rawValue = msg.text.trim();
      if (!rawValue) {
        await bot.sendMessage(
          chatId,
          'Kirim tautan video, atau ketik *hapus* jika video ingin dihilangkan.',
          { parse_mode: 'Markdown' }
        );
        return;
      }

      const value = rawValue.toLowerCase() === 'hapus' ? null : rawValue;
      const updated = await saveEditField(
        bot,
        supabase,
        userSessions,
        chatId,
        'video_url',
        value
      );
      if (updated) {
        await showEditFields(
          bot,
          session,
          chatId,
          value ? '✅ Tautan video berhasil diperbarui.' : '✅ Video profil berhasil dihapus.'
        );
      }
      return;
    }

    await bot.sendMessage(chatId, 'Kirim file atau tautan video. Ketik *hapus* jika ingin menghilangkan video.', {
      parse_mode: 'Markdown',
    });
    return;
  }

  if (session.step === 'EDIT_PHOTOS') {
    if (!msg.photo || msg.photo.length === 0) {
      await bot.sendMessage(chatId, 'Kirim foto baru, atau gunakan tombol Selesai / Hapus semua foto.');
      return;
    }

    if (session.edit_photo_urls.length >= 5) {
      await bot.sendMessage(chatId, 'Batas galeri adalah 5 foto. Tekan Selesai untuk menyimpan galeri baru.');
      return;
    }

    try {
      const photo = msg.photo[msg.photo.length - 1];
      const photoUrl = await uploadTelegramMedia({
        bot,
        axios,
        supabase,
        fileId: photo.file_id,
        fileName: `photos/photo_${chatId}_${Date.now()}_${session.edit_photo_urls.length + 1}.jpg`,
        contentType: 'image/jpeg',
      });
      session.edit_photo_urls.push(photoUrl);
      await bot.sendMessage(
        chatId,
        `✅ Foto ${session.edit_photo_urls.length}/5 diterima. Kirim foto berikutnya atau tekan Selesai untuk mengganti galeri.`
      );
    } catch (error) {
      logMediaUploadFailure('Gagal mengunggah foto profil baru:', error);
      await bot.sendMessage(chatId, getMediaUploadFailureMessage(error));
    }
  }
}

module.exports = { registerMessageHandler };
