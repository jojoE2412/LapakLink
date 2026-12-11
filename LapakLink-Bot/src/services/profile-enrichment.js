const { getProfileEnricher } = require('./profile-enrichment-context');

function toProfileTextInput(profile) {
  return {
    businessName: profile.business_name || '',
    businessType: profile.business_type || '',
    description: profile.description || '',
    address: profile.address || '',
    location: profile.location || '',
    operatingHours: profile.operating_hours || '',
    priceRange: profile.price_range || '',
    photoCount: Array.isArray(profile.photo_urls) ? profile.photo_urls.length : 0,
    hasVideo: Boolean(profile.video_url),
  };
}

function isMissingEnrichmentColumn(error) {
  return error?.code === '42703' ||
    error?.code === 'PGRST204' ||
    /ai_enriched_profile/i.test(error?.message || '');
}

async function generateProfileEnrichment(bot, chatId, profile) {
  const enrichProfileText = getProfileEnricher();
  if (typeof enrichProfileText !== 'function') return null;

  if (process.env.OPENROUTER_API_KEY) {
    try {
      await bot.sendMessage(chatId, 'Sedang merapikan deskripsi dan jadwal usaha Anda...');
    } catch (error) {
      console.warn('[ai-profile] Gagal mengirim pesan status Telegram:', error?.message || error);
    }
  }

  try {
    const result = await enrichProfileText(toProfileTextInput(profile), { timeoutMs: 20000 });
    return result?.enriched ? result.profileText : null;
  } catch (error) {
    console.error('[ai-profile] Pengayaan profil saat proses Telegram gagal:', error);
    return null;
  }
}

async function insertBusinessWithEnrichment(supabase, payload, aiEnrichedProfile) {
  const row = aiEnrichedProfile
    ? { ...payload, ai_enriched_profile: aiEnrichedProfile }
    : payload;
  const { error } = await supabase.from('businesses').insert([row]);
  if (!error) return;

  if (!aiEnrichedProfile || !isMissingEnrichmentColumn(error)) throw error;

  console.error('[ai-profile] Kolom businesses.ai_enriched_profile belum tersedia; profil disimpan tanpa hasil AI. Jalankan migrasi SQL.');
  const retry = await supabase.from('businesses').insert([payload]);
  if (retry.error) throw retry.error;
}

async function refreshStoredBusinessEnrichment(bot, supabase, chatId, telegramUserId, businessId) {
  const { data: profile, error } = await supabase
    .from('businesses')
    .select('*')
    .eq('id', businessId)
    .eq('telegram_user_id', telegramUserId)
    .maybeSingle();

  if (error) throw error;
  if (!profile) return false;

  const aiEnrichedProfile = await generateProfileEnrichment(bot, chatId, profile);
  if (!aiEnrichedProfile) return false;

  const { error: updateError } = await supabase
    .from('businesses')
    .update({ ai_enriched_profile: aiEnrichedProfile })
    .eq('id', businessId)
    .eq('telegram_user_id', telegramUserId);

  if (updateError && isMissingEnrichmentColumn(updateError)) {
    console.error('[ai-profile] Kolom businesses.ai_enriched_profile belum tersedia; hasil AI tidak disimpan. Jalankan migrasi SQL.');
    return false;
  }
  if (updateError) throw updateError;
  return true;
}

module.exports = {
  generateProfileEnrichment,
  insertBusinessWithEnrichment,
  isMissingEnrichmentColumn,
  refreshStoredBusinessEnrichment,
};
