const { createSlug } = require('../helpers');
const { uploadTelegramMedia } = require('../services/media');
const { promptThemeSelection } = require('../services/business');

function registerMessageHandler(bot, supabase, axios, userSessions) {
  bot.on('message', async (msg) => {
    const chatId = msg.chat.id;
    const session = userSessions[chatId];

    if (!session || (msg.text && msg.text.startsWith('/'))) {
      return;
    }

    switch (session.step) {
      case 'ASK_NAME': {
        const name = (msg.text || '').trim();
        if (!name) {
          await bot.sendMessage(chatId, '⚠️ Nama usaha tidak boleh kosong. Silakan ketik ulang:');
          return;
        }

        session.business_name = name;
        session.slug = createSlug(name);
        session.step = 'ASK_DESC';

        const descPrompt =
          session.business_type === 'product'
            ? '📝 Tuliskan *Deskripsi & Keunggulan Produk* Anda:'
            : '📝 Tuliskan *Deskripsi & Cakupan Layanan* Anda:';

        await bot.sendMessage(chatId, descPrompt, { parse_mode: 'Markdown' });
        break;
      }

      case 'ASK_DESC': {
        const description = (msg.text || '').trim();
        if (!description) {
          await bot.sendMessage(chatId, '⚠️ Deskripsi tidak boleh kosong. Silakan tulis deskripsi:');
          return;
        }

        session.description = description;
        session.step = 'ASK_ADDRESS';
        await bot.sendMessage(
          chatId,
          '📍 Masukkan *Alamat Lengkap* toko atau area layanan Anda:\n_(Contoh: Jl. Slamet Riyadi No. 120, Surakarta)_',
          { parse_mode: 'Markdown' }
        );
        break;
      }

      case 'ASK_ADDRESS': {
        const address = (msg.text || '').trim();
        if (!address) {
          await bot.sendMessage(chatId, '⚠️ Alamat tidak boleh kosong. Silakan masukkan alamat:');
          return;
        }

        session.address = address;
        session.step = 'ASK_MAPS';
        await bot.sendMessage(
          chatId,
          '🗺️ Kirimkan *Link Google Maps* lokasi Anda (atau ketik *Lewati* jika tidak ada):',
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
            ? '🕒 Masukkan *Jam Operasional Toko*:\n_(Contoh: Senin - Minggu, 09.00 - 21.00 WIB)_'
            : '🕒 Masukkan *Jadwal Layanan / Sistem Booking*:\n_(Contoh: Senin - Sabtu, 08.00 - 16.00 WIB)_';

        await bot.sendMessage(chatId, hoursPrompt, { parse_mode: 'Markdown' });
        break;
      }

      case 'ASK_HOURS': {
        const hours = (msg.text || '').trim();
        if (!hours) {
          await bot.sendMessage(chatId, '⚠️ Jam operasional tidak boleh kosong. Silakan isi:');
          return;
        }

        session.operating_hours = hours;
        session.step = 'ASK_PRICE';

        const pricePrompt =
          session.business_type === 'product'
            ? '💰 Masukkan *Kisaran Harga Produk*:\n_(Contoh: Mulai Rp15.000 - Rp150.000)_'
            : '💰 Masukkan *Kisaran Tarif Jasa*:\n_(Contoh: Mulai Rp50.000 / kunjungan)_';

        await bot.sendMessage(chatId, pricePrompt, { parse_mode: 'Markdown' });
        break;
      }

      case 'ASK_PRICE': {
        const price = (msg.text || '').trim();
        if (!price) {
          await bot.sendMessage(chatId, '⚠️ Kisaran harga/tarif tidak boleh kosong. Silakan isi:');
          return;
        }

        session.price_range = price;
        session.step = 'ASK_WHATSAPP';
        await bot.sendMessage(
          chatId,
          '📱 Masukkan *Nomor WhatsApp Aktif* untuk tombol pesanan:\n_(Contoh: 6281234567890)_',
          { parse_mode: 'Markdown' }
        );
        break;
      }

      case 'ASK_WHATSAPP': {
        const cleanedWa = (msg.text || '').replace(/\D/g, '');
        if (cleanedWa.length < 8) {
          await bot.sendMessage(
            chatId,
            '⚠️ Nomor WhatsApp kurang valid. Masukkan nomor aktif (contoh: 6281234567890):'
          );
          return;
        }

        session.whatsapp_number = cleanedWa;
        session.step = 'ASK_PHOTOS';
        await bot.sendMessage(
          chatId,
          '📸 Kirimkan *1 hingga 5 Foto Produk / Portofolio* satu per satu.\nJika sudah selesai, tekan tombol *Selesai Kirim Foto*:',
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
              '⚠️ Batas maksimal 5 foto tercapai. Tekan *Selesai Kirim Foto* untuk lanjut.'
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
              `✅ Foto ke-${session.photo_urls.length} tersimpan. Kirim foto lagi atau tekan *Selesai Kirim Foto*.`,
              {
                parse_mode: 'Markdown',
                reply_markup: {
                  inline_keyboard: [[{ text: '✅ Selesai Kirim Foto', callback_data: 'done_photos' }]],
                },
              }
            );
          } catch (error) {
            console.error('Upload foto gagal:', error);
            await bot.sendMessage(chatId, '❌ Gagal mengunggah foto ke storage. Coba kirim ulang foto.');
          }
        } else {
          await bot.sendMessage(chatId, '⚠️ Kirimkan file foto atau tekan tombol *Selesai Kirim Foto*.');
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
            console.error('Upload video gagal:', error);
            await bot.sendMessage(
              chatId,
              '❌ Gagal mengunggah video. Coba kirim ulang, kirim link video, atau ketik *Lewati*.'
            );
          }
        } else if (msg.text) {
          const textValue = msg.text.trim();
          session.video_url = textValue.toLowerCase() === 'lewati' ? null : textValue;
          await promptThemeSelection(bot, userSessions, chatId);
        } else {
          await bot.sendMessage(
            chatId,
            '⚠️ Kirim file video, link video, ketik *Lewati*, atau tekan *Lewati Video*.'
          );
        }
        break;
      }

      case 'SELECT_THEME': {
        await bot.sendMessage(chatId, '🎨 Silakan pilih salah satu tema menggunakan tombol di atas.');
        break;
      }
    }
  });
}

module.exports = { registerMessageHandler };
