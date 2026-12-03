const { THEMES, createThemeKeyboard } = require('../themes');
const { getBusinessUrl } = require('../helpers');
const QRCode = require('qrcode');

async function promptThemeSelection(bot, userSessions, chatId) {
  const session = userSessions[chatId];
  if (!session) {
    await bot.sendMessage(
      chatId,
      'Sesi pembuatan profil sudah berakhir. Ketik /BuatWeb untuk memulai lagi.'
    );
    return;
  }

  session.step = 'SELECT_THEME';
  const themeList = THEMES.map(
    (theme) => `• ${theme.label} — ${theme.description}`
  ).join('\n');

  await bot.sendMessage(
    chatId,
    `Hampir selesai! Pilih tampilan untuk halaman usaha Anda:\n\n${themeList}`,
    { reply_markup: createThemeKeyboard() }
  );
}

async function saveBusinessToDatabase(bot, supabase, userSessions, chatId) {
  const session = userSessions[chatId];
  if (!session || !session.business_name || !session.slug || !session.theme) {
    await bot.sendMessage(
      chatId,
      'Data profil belum lengkap, jadi belum bisa disimpan. Ketik /BuatWeb untuk mengisi kembali.'
    );
    return;
  }

  try {
    const payload = {
      telegram_user_id: session.telegram_user_id || chatId,
      slug: session.slug,
      business_type: session.business_type,
      business_name: session.business_name,
      description: session.description,
      address: session.address,
      maps_url: session.maps_url || null,
      operating_hours: session.operating_hours,
      price_range: session.price_range,
      whatsapp_number: session.whatsapp_number,
      photo_urls: session.photo_urls || [],
      video_url: session.video_url || null,
      theme: session.theme,
    };

    const { error } = await supabase.from('businesses').insert([payload]);
    if (error) {
      throw error;
    }

    const fullUrl = getBusinessUrl(session.slug);

    await bot.sendMessage(
      chatId,
      `🎉 Profil usaha berhasil dibuat!\n\nNama: ${session.business_name}\nLink profil:\n${fullUrl}\n\nKetik /profil untuk melihat semua profil Anda, atau /edit untuk mengubah profil.`
    );

    try {
      const qrImage = await QRCode.toBuffer(fullUrl, {
        errorCorrectionLevel: 'M',
        width: 640,
        margin: 2,
      });
      await bot.sendPhoto(
        chatId,
        qrImage,
        { caption: `QR Code profil ${session.business_name}. Pindai untuk membuka halaman profil.` },
        { filename: 'lapaklink-profile-qr.png', contentType: 'image/png' }
      );
    } catch (qrError) {
      console.error('QR profil gagal dibuat/dikirim:', qrError);
      await bot.sendMessage(chatId, 'Profil berhasil dibuat, tetapi QR Code belum berhasil dikirim. Tautan profil di atas tetap bisa digunakan.');
    }

    delete userSessions[chatId];
  } catch (error) {
    console.error('Simpan ke database gagal:', error);
    const message =
      error.code === '42501'
        ? 'Bot belum memiliki izin untuk menyimpan profil. Jalankan sql/grant_businesses_bot_permissions.sql di Supabase SQL Editor.'
        : 'Profil belum berhasil disimpan. Periksa koneksi Supabase, lalu pilih tema lagi untuk mencoba kembali.';
    await bot.sendMessage(chatId, `❌ ${message}`);
  }
}

module.exports = { promptThemeSelection, saveBusinessToDatabase };
