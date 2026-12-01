const { THEMES, createThemeKeyboard } = require('../themes');
const { escapeMarkdown } = require('../helpers');

async function promptThemeSelection(bot, userSessions, chatId) {
  const session = userSessions[chatId];
  if (!session) {
    await bot.sendMessage(
      chatId,
      '⚠️ Sesi pembuatan profil tidak ditemukan. Silakan ketik /daftar untuk memulai lagi.'
    );
    return;
  }

  session.step = 'SELECT_THEME';
  const themeList = THEMES.map(
    (theme) => `• ${theme.label} — ${theme.description}`
  ).join('\n');

  await bot.sendMessage(
    chatId,
    `🎨 Data profil hampir selesai. Pilih tema untuk halaman usaha Anda:\n\n${themeList}`,
    { reply_markup: createThemeKeyboard() }
  );
}

async function saveBusinessToDatabase(bot, supabase, userSessions, chatId) {
  const session = userSessions[chatId];
  if (!session || !session.business_name || !session.slug || !session.theme) {
    await bot.sendMessage(
      chatId,
      '⚠️ Data usaha atau pilihan tema belum lengkap. Silakan ketik /daftar untuk mengulang dari awal.'
    );
    return;
  }

  try {
    const payload = {
      telegram_user_id: chatId,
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

    const baseUrl = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
    const fullUrl = `${baseUrl}/u/${session.slug}`;
    const selectedTheme = THEMES.find((theme) => theme.key === session.theme);

    await bot.sendMessage(
      chatId,
      `🎉 *Profil Berhasil Dibuat!*\n\nNama Usaha: *${escapeMarkdown(session.business_name)}*\nTema: *${escapeMarkdown(selectedTheme.label)}*\nLink Halaman:\n${fullUrl}\n\nKetik /daftar untuk membuat profil usaha lain.`,
      { parse_mode: 'Markdown' }
    );

    delete userSessions[chatId];
  } catch (error) {
    console.error('Simpan ke database gagal:', error);
    await bot.sendMessage(chatId, '❌ Terjadi kesalahan saat menyimpan data ke database. Coba ketik /daftar ulang.');
  }
}

module.exports = { promptThemeSelection, saveBusinessToDatabase };
