const { THEMES, createThemeKeyboard, createColorKeyboard } = require('../themes');
const { getBusinessUrl } = require('../helpers');
const { sendProfileQr } = require('./profile-qr');
const {
  getOpenRouterModel,
  generateProfileEnrichment,
  insertBusinessWithEnrichment,
  safeDiagnosticReason,
} = require('./profile-enrichment');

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

async function promptColorSelection(bot, session, chatId) {
  if (!session || !session.theme || !session.layout) {
    await bot.sendMessage(chatId, 'Pilih layout profil terlebih dahulu. Ketik /BuatWeb jika sesi sudah berakhir.');
    return;
  }

  session.step = 'SELECT_COLOR';
  await bot.sendMessage(
    chatId,
    '🎨 Pilih warna dominan untuk website Anda. Warna dapat diganti lagi dari panel Tampilan di halaman profil:',
    { reply_markup: createColorKeyboard() }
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

    console.info(`[ai-profile] New profile flow started: model="${getOpenRouterModel()}", OPENROUTER_API_KEY=${process.env.OPENROUTER_API_KEY ? 'available' : 'missing'}.`);
    const aiEnrichedProfile = await generateProfileEnrichment(bot, chatId, payload);
    console.info(`[ai-profile] New profile enrichment decision: ${aiEnrichedProfile ? 'accepted; INSERT will include ai_enriched_profile' : 'fallback/null; INSERT will omit ai_enriched_profile'}.`);
    await insertBusinessWithEnrichment(supabase, payload, aiEnrichedProfile);

    const fullUrl = getBusinessUrl(session.slug, undefined, session);

    await bot.sendMessage(
      chatId,
      `🎉 Profil usaha berhasil dibuat!\n\nNama: ${session.business_name}\nLink profil:\n${fullUrl}\n\nKetik /profil untuk melihat semua profil Anda, atau /edit untuk mengubah profil.`
    );

    try {
      await sendProfileQr(bot, chatId, session);
    } catch (qrError) {
      console.error('QR profil gagal dibuat/dikirim:', qrError);
      await bot.sendMessage(chatId, 'Profil berhasil dibuat, tetapi QR Code belum berhasil dikirim. Tautan profil di atas tetap bisa digunakan.');
    }

    delete userSessions[chatId];
  } catch (error) {
    console.error(`[ai-profile] New profile persistence failed: ${safeDiagnosticReason(error)}`);
    const message =
      error.code === '42501'
        ? 'Bot belum memiliki izin untuk menyimpan profil. Jalankan sql/grant_businesses_bot_permissions.sql di Supabase SQL Editor.'
        : 'Profil belum berhasil disimpan. Periksa koneksi Supabase, lalu pilih tema lagi untuk mencoba kembali.';
    await bot.sendMessage(chatId, `❌ ${message}`);
  }
}

module.exports = { promptThemeSelection, promptColorSelection, saveBusinessToDatabase };
