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

function sourceText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function isUsableText(value) {
  return typeof value === 'string' &&
    value.trim().length > 0 &&
    !/(?:https?:\/\/|www\.)|(?:\+?62|0)[\d\s().-]{7,}/i.test(value);
}

function sourceInformationSummary(profile) {
  const address = sourceText(profile.address) || sourceText(profile.location);
  return [
    sourceText(profile.description) || sourceText(profile.business_name),
    sourceText(profile.operating_hours) && `Jam operasional: ${sourceText(profile.operating_hours)}`,
    sourceText(profile.price_range) && `Kisaran harga: ${sourceText(profile.price_range)}`,
    address && `Lokasi: ${address}`,
  ]
    .filter(Boolean)
    .join(' · ')
    .slice(0, 320);
}

function mergeProfileTextWithSource(profileText, profile) {
  if (!profileText || typeof profileText !== 'object' || Array.isArray(profileText)) return null;

  const description = sourceText(profile.description);
  const businessName = sourceText(profile.business_name);
  const photoFallback = description || businessName;
  const videoFallback = description || businessName;
  const photoCount = Math.max(0, Math.min(5, Array.isArray(profile.photo_urls) ? profile.photo_urls.length : 0));
  const captions = Array.isArray(profileText.photoCaptions) ? profileText.photoCaptions : [];
  const pickText = (value, fallback, limit) => (isUsableText(value) ? value.trim().slice(0, limit) : fallback.slice(0, limit));

  return {
    ...profileText,
    description: pickText(profileText.description, description, 700),
    address: pickText(profileText.address, sourceText(profile.address) || sourceText(profile.location), 320),
    location: pickText(profileText.location, sourceText(profile.location) || sourceText(profile.address), 320),
    operatingHours: pickText(profileText.operatingHours, sourceText(profile.operating_hours), 240),
    priceRange: pickText(profileText.priceRange, sourceText(profile.price_range), 180),
    informationSummary: pickText(profileText.informationSummary, sourceInformationSummary(profile), 320),
    photoCaptions: Array.from({ length: photoCount }, (_, index) =>
      pickText(captions[index], photoFallback, 100),
    ),
    videoSummary: profile.video_url
      ? pickText(profileText.videoSummary, videoFallback, 240)
      : '',
    tagline: pickText(profileText.tagline, photoFallback, 160),
  };
}

function hasChangedPrimaryField(profileText, profile) {
  const normalize = (value) => sourceText(value).replace(/\s+/g, ' ').toLocaleLowerCase('id-ID');
  const candidates = [
    ['description', profileText.description, profile.description, true],
    ['address', profileText.address, sourceText(profile.address) || sourceText(profile.location), false],
    ['operatingHours', profileText.operatingHours, profile.operating_hours, false],
    ['priceRange', profileText.priceRange, profile.price_range, false],
  ];

  return candidates.some(([, generated, source, allowEmptySource]) =>
    isUsableText(generated) &&
    (allowEmptySource || sourceText(source).length > 0) &&
    normalize(generated) !== normalize(source),
  );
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
    if (!result?.enriched) return null;

    const merged = mergeProfileTextWithSource(result.profileText, profile);
    if (!merged || !hasChangedPrimaryField(merged, profile)) {
      console.warn('[ai-profile] Hasil enrichment Bot sama dengan teks sumber pada semua field utama; hasil fallback tidak akan disimpan.');
      return null;
    }
    return merged;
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
