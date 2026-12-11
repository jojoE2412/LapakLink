const { getProfileEnricher } = require('./profile-enrichment-context');

const BOT_REWRITE_INSTRUCTIONS = [
  'Gunakan tepat skema JSON dengan key enriched_tagline (maksimal 8 kata), description (2-3 kalimat lengkap), address, operating_hours, price_range, dan section_summaries berisi information, photo_captions (array), video. Jangan mengganti nama key atau menambah key.',
  'Untuk profil yang diproses lewat Telegram, tulis ulang deskripsi mentah menjadi kalimat promosi yang rapi dan berbeda susunannya, bukan sekadar mengubah kapitalisasi/tanda baca.',
  'Kalimat pertama description menyebut nama usaha dan produk atau layanan utama. Kalimat berikutnya merangkum detail input seperti jadwal, harga, atau patokan lokasi. Gunakan Bahasa Indonesia yang natural dan persuasif tanpa menambah fakta.',
  'section_summaries.information adalah versi lebih lengkap untuk halaman informasi, terdiri dari 5-6 kalimat lengkap dan tidak sekadar mengulang description. Kalimat pertama menjelaskan usaha dan layanan atau produk utamanya; kalimat berikutnya mengembangkan jadwal, harga, alamat, atau detail lain yang tersedia tanpa mengarang.',
  'Rapikan address tanpa menebak bagian yang tidak tersedia. Tulis operating_hours sebagai satu baris hari dan rentang waktu yang ringkas seperti Senin, Rabu, Jumat: 09.00 - 21.00 WIB atau Senin-Sabtu: 08.00 - 17.00 WIB; jangan gunakan frasa seperti sisanya tutup atau bukanya setiap jam.',
  'Batasi price_range sekitar 3-6 kata, tanpa penjelasan panjang, gunakan pemisah ribuan titik, dan pertahankan nilai sumber. Contoh: Mulai Rp 35.000 atau Rp 35.000 - Rp 45.000.',
  'Ringkasan information harus berdasarkan fakta; photo_captions berupa array caption netral tanpa klaim melihat foto; video kosong jika profil tidak memiliki video.',
  'Ikuti satu contoh konversi Before -> After pada system prompt utama dan jangan mengembalikan salinan teks mentah.',
].join(' ');

function getOpenRouterModel() {
  return process.env.OPENROUTER_MODEL?.trim() || 'openrouter/free';
}

function safeDiagnosticReason(error) {
  let message = error instanceof Error ? `${error.name}: ${error.message}` : String(error?.message || error || 'Unknown error');
  for (const secret of [
    process.env.OPENROUTER_API_KEY,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    process.env.SUPABASE_KEY,
    process.env.TELEGRAM_BOT_TOKEN,
  ]) {
    if (secret) message = message.split(secret).join('[redacted]');
  }
  return message.replace(/Bearer\s+\S+/gi, 'Bearer [redacted]').slice(0, 700);
}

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

function normalizeComparableText(value) {
  return sourceText(value).normalize('NFKC').replace(/\s+/g, ' ');
}

function hasAiRelevantTextChanged(previousProfile, currentProfile) {
  if (!previousProfile || typeof previousProfile !== 'object') return false;
  return [
    'business_name',
    'business_type',
    'description',
    'address',
    'operating_hours',
    'price_range',
  ].some((field) =>
    normalizeComparableText(previousProfile[field]) !== normalizeComparableText(currentProfile[field]),
  );
}

function isUsableText(value) {
  const withoutStructuredNumbers = typeof value === 'string'
    ? value
      .replace(/\b\d{1,2}[.:]\d{2}(?:\s*(?:-|–|—|sampai|hingga|s\/d)\s*\d{1,2}[.:]\d{2})?(?:\s*(?:WIB|WITA|WIT))?\b/gi, '')
      .replace(/\bRp\.?\s*\d[\d.,]*(?:\s*(?:-|–|—)\s*Rp?\.?\s*\d[\d.,]*)?/gi, '')
    : '';
  return typeof value === 'string' &&
    value.trim().length > 0 &&
    !/(?:https?:\/\/|www\.)|(?:\+?62|0)[\d\s().-]{7,}/i.test(withoutStructuredNumbers);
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
    .slice(0, 900);
}

function mergeProfileTextWithSource(profileText, profile) {
  if (!profileText || typeof profileText !== 'object' || Array.isArray(profileText)) return null;

  const sectionSummaries = profileText.section_summaries && typeof profileText.section_summaries === 'object'
    ? profileText.section_summaries
    : {};
  const description = sourceText(profile.description);
  const businessName = sourceText(profile.business_name);
  const photoFallback = description || businessName;
  const videoFallback = description || businessName;
  const photoCount = Math.max(0, Math.min(5, Array.isArray(profile.photo_urls) ? profile.photo_urls.length : 0));
  const captions = Array.isArray(profileText.photoCaptions)
    ? profileText.photoCaptions
    : Array.isArray(sectionSummaries.photo_captions)
      ? sectionSummaries.photo_captions
      : [];
  const pickText = (value, fallback, limit) => (isUsableText(value) ? value.trim().slice(0, limit) : fallback.slice(0, limit));
  const generatedSchedule = [
    profileText.operating_hours,
    profileText.formatted_schedule,
    profileText.operatingHours,
  ].find(isUsableText);
  const operatingHours = pickText(generatedSchedule, sourceText(profile.operating_hours), 240);
  const generatedInformation = profileText.informationSummary ?? sectionSummaries.information;
  const generatedPriceRange = profileText.priceRange ?? profileText.price_range;
  const generatedVideoSummary = profileText.videoSummary ?? sectionSummaries.video;
  const generatedTagline = profileText.tagline ?? profileText.enriched_tagline;

  const mergedProfileText = {
    ...profileText,
    description: pickText(profileText.description, description, 700),
    address: pickText(profileText.address, sourceText(profile.address) || sourceText(profile.location), 320),
    location: pickText(profileText.location, sourceText(profile.location) || sourceText(profile.address), 320),
    operatingHours,
    priceRange: pickText(generatedPriceRange, sourceText(profile.price_range), 180),
    informationSummary: pickText(generatedInformation, sourceInformationSummary(profile), 900),
    photoCaptions: Array.from({ length: photoCount }, (_, index) =>
      pickText(captions[index], photoFallback, 100),
    ),
    videoSummary: profile.video_url
      ? pickText(generatedVideoSummary, videoFallback, 240)
      : '',
    tagline: pickText(generatedTagline, photoFallback, 160),
  };
  if ('operating_hours' in profileText || 'formatted_schedule' in profileText) {
    mergedProfileText.operating_hours = operatingHours;
    mergedProfileText.formatted_schedule = operatingHours;
  }
  return mergedProfileText;
}

function getChangedPrimaryFields(profileText, profile) {
  const normalize = (value, field) => {
    const normalized = sourceText(value).normalize('NFKC').replace(/\s+/g, ' ').toLocaleLowerCase('id-ID');
    return field === 'description'
      ? normalized.replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
      : normalized;
  };
  const candidates = [
    ['description', profileText.description, profile.description, true],
    ['address', profileText.address, sourceText(profile.address) || sourceText(profile.location), false],
    ['operatingHours', profileText.operatingHours, profile.operating_hours, false],
    ['priceRange', profileText.priceRange, profile.price_range, false],
  ];

  return candidates
    .filter(([field, generated, source, allowEmptySource]) =>
      isUsableText(generated) &&
      (allowEmptySource || sourceText(source).length > 0) &&
      normalize(generated, field) !== normalize(source, field),
    )
    .map(([field]) => field);
}

function isMissingEnrichmentColumn(error) {
  return error?.code === '42703' ||
    error?.code === 'PGRST204' ||
    /ai_enriched_profile/i.test(error?.message || '');
}

function isValidStoredEnrichment(profile) {
  const stored = profile?.ai_enriched_profile;
  if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return false;

  const hasRequiredText = [
    stored.description,
    stored.address,
    stored.operatingHours ?? stored.operating_hours ?? stored.formatted_schedule,
    stored.priceRange ?? stored.price_range,
  ].every((value) => typeof value === 'string' && value.trim().length > 0);
  if (!hasRequiredText) return false;

  const merged = mergeProfileTextWithSource(stored, profile);
  return Boolean(merged && getChangedPrimaryFields(merged, profile).length > 0);
}

async function generateProfileEnrichment(bot, chatId, profile) {
  const enrichProfileText = getProfileEnricher();
  if (typeof enrichProfileText !== 'function') {
    console.warn('[ai-profile] Telegram enrichment tidak tersedia; profil akan disimpan tanpa ai_enriched_profile.');
    return null;
  }

  console.info(
    `[ai-profile] Telegram enrichment starting: model="${getOpenRouterModel()}", ` +
    `OPENROUTER_API_KEY=${process.env.OPENROUTER_API_KEY ? 'available' : 'missing'}, timeoutMs=20000.`,
  );

  if (process.env.OPENROUTER_API_KEY) {
    try {
      await bot.sendMessage(chatId, 'Sedang merapikan deskripsi dan jadwal usaha Anda...');
    } catch (error) {
      console.warn(`[ai-profile] Gagal mengirim status Telegram: ${safeDiagnosticReason(error)}`);
    }
  }

  try {
    const result = await enrichProfileText(toProfileTextInput(profile), {
      timeoutMs: 20000,
      additionalInstructions: BOT_REWRITE_INSTRUCTIONS,
    });
    if (!result?.enriched) {
      console.warn('[ai-profile] Telegram enrichment returned fallback; ai_enriched_profile will remain null.');
      return null;
    }

    const merged = mergeProfileTextWithSource(result.profileText, profile);
    if (!merged) {
      console.warn('[ai-profile] Telegram enrichment result was invalid; ai_enriched_profile will remain null.');
      return null;
    }
    const changedFields = getChangedPrimaryFields(merged, profile);
    if (changedFields.length === 0) {
      console.warn('[ai-profile] Hasil enrichment Bot sama dengan teks sumber pada semua field utama; hasil fallback tidak akan disimpan.');
      return null;
    }
    console.info(`[ai-profile] Telegram enrichment accepted; changedFields=${changedFields.join(', ')}.`);
    return merged;
  } catch (error) {
    console.error(`[ai-profile] Pengayaan profil Telegram gagal: ${safeDiagnosticReason(error)}`);
    return null;
  }
}

async function insertBusinessWithEnrichment(supabase, payload, aiEnrichedProfile) {
  const row = aiEnrichedProfile
    ? { ...payload, ai_enriched_profile: aiEnrichedProfile }
    : payload;
  const { error } = await supabase.from('businesses').insert([row]);
  if (!error) {
    console.info(`[ai-profile] New profile Supabase INSERT succeeded; ai_enriched_profile=${aiEnrichedProfile ? 'stored' : 'null'}.`);
    return;
  }

  console.error(
    `[ai-profile] New profile Supabase INSERT failed: code=${error.code || 'unknown'}, ${safeDiagnosticReason(error)}.`,
  );

  if (!aiEnrichedProfile || !isMissingEnrichmentColumn(error)) throw error;

  console.error('[ai-profile] Kolom businesses.ai_enriched_profile belum tersedia; profil disimpan tanpa hasil AI. Jalankan migrasi SQL.');
  const retry = await supabase.from('businesses').insert([payload]);
  if (retry.error) {
    console.error(`[ai-profile] New profile retry INSERT failed: code=${retry.error.code || 'unknown'}, ${safeDiagnosticReason(retry.error)}.`);
    throw retry.error;
  }
  console.info('[ai-profile] New profile retry INSERT succeeded; ai_enriched_profile=null.');
}

async function refreshStoredBusinessEnrichment(bot, supabase, chatId, telegramUserId, businessId, originalProfileText) {
  console.info(`[ai-profile] Edit finish checking stored enrichment: businessId=${businessId}, model="${getOpenRouterModel()}".`);
  const { data: profile, error } = await supabase
    .from('businesses')
    .select('*')
    .eq('id', businessId)
    .eq('telegram_user_id', telegramUserId)
    .maybeSingle();

  if (error) {
    console.error(`[ai-profile] Edit finish profile lookup failed: code=${error.code || 'unknown'}, ${safeDiagnosticReason(error)}.`);
    throw error;
  }
  if (!profile) {
    console.warn('[ai-profile] Edit finish found no owned profile; enrichment update skipped.');
    return 'not-found';
  }

  const textChanged = hasAiRelevantTextChanged(originalProfileText, profile);
  if (!textChanged && isValidStoredEnrichment(profile)) {
    console.info('[ai-profile] Existing valid enrichment preserved; no AI-relevant text changed.');
    return 'preserved';
  }

  const aiEnrichedProfile = await generateProfileEnrichment(bot, chatId, profile);
  if (!aiEnrichedProfile) {
    console.warn('[ai-profile] Edit finish has no accepted AI result; ai_enriched_profile was not updated.');
    return 'skipped';
  }

  const { error: updateError } = await supabase
    .from('businesses')
    .update({ ai_enriched_profile: aiEnrichedProfile })
    .eq('id', businessId)
    .eq('telegram_user_id', telegramUserId);

  if (updateError && isMissingEnrichmentColumn(updateError)) {
    console.error('[ai-profile] Kolom businesses.ai_enriched_profile belum tersedia; hasil AI tidak disimpan. Jalankan migrasi SQL.');
    return 'skipped';
  }
  if (updateError) {
    console.error(`[ai-profile] Edit finish UPDATE ai_enriched_profile failed: code=${updateError.code || 'unknown'}, ${safeDiagnosticReason(updateError)}.`);
    throw updateError;
  }
  console.info('[ai-profile] Edit finish UPDATE ai_enriched_profile succeeded.');
  return 'refreshed';
}

module.exports = {
  generateProfileEnrichment,
  getOpenRouterModel,
  insertBusinessWithEnrichment,
  isMissingEnrichmentColumn,
  refreshStoredBusinessEnrichment,
  safeDiagnosticReason,
};
