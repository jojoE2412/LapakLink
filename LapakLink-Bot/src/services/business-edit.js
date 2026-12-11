const { isMissingEnrichmentColumn, safeDiagnosticReason } = require('./profile-enrichment');
const { removeBusinessMedia, removeReplacedBusinessMedia } = require('./media');

const EDITABLE_FIELDS = [
  { key: 'business_name', label: 'Nama usaha', kind: 'text' },
  { key: 'description', label: 'Deskripsi', kind: 'text' },
  { key: 'address', label: 'Alamat', kind: 'text' },
  { key: 'maps_url', label: 'Link Google Maps', kind: 'text' },
  { key: 'operating_hours', label: 'Jam operasional', kind: 'text' },
  { key: 'price_range', label: 'Kisaran harga/tarif', kind: 'text' },
  { key: 'whatsapp_number', label: 'Nomor WhatsApp', kind: 'text' },
  { key: 'photo_urls', label: 'Foto / galeri', kind: 'photos' },
  { key: 'video_url', label: 'Video profil', kind: 'video' },
  { key: 'theme', label: 'Tema dan warna halaman', kind: 'theme' },
];

const TEXT_FIELDS = new Set([
  'business_name',
  'description',
  'address',
  'maps_url',
  'operating_hours',
  'price_range',
  'whatsapp_number',
  'video_url',
]);

const ENRICHMENT_TEXT_FIELDS = new Set([
  'business_name',
  'business_type',
  'description',
  'address',
  'operating_hours',
  'price_range',
]);

function normalizeTextValue(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .trim()
    .replace(/\s+/g, ' ');
}

async function listOwnedBusinesses(supabase, telegramUserId) {
  const { data, error } = await supabase
    .from('businesses')
    .select('id, slug, business_name, business_type, theme')
    .eq('telegram_user_id', telegramUserId)
    .order('business_name', { ascending: true });

  if (error) {
    throw error;
  }

  return data || [];
}

async function getOwnedBusiness(supabase, telegramUserId, businessId) {
  const { data, error } = await supabase
    .from('businesses')
    .select('id, slug, business_name, business_type, description, address, operating_hours, price_range, theme')
    .eq('id', businessId)
    .eq('telegram_user_id', telegramUserId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

async function updateOwnedBusiness(supabase, telegramUserId, businessId, field, value) {
  if (!TEXT_FIELDS.has(field) && field !== 'photo_urls' && field !== 'theme') {
    throw new Error(`Kolom profil tidak dapat diedit: ${field}`);
  }

  let previousMedia = null;
  let previousTextValue = null;
  if (field === 'photo_urls' || field === 'video_url') {
    const { data, error } = await supabase
      .from('businesses')
      .select('id, photo_urls, video_url')
      .eq('id', businessId)
      .eq('telegram_user_id', telegramUserId)
      .maybeSingle();
    if (error) throw error;
    if (!data) return false;
    previousMedia = data;
  } else if (ENRICHMENT_TEXT_FIELDS.has(field)) {
    const { data, error } = await supabase
      .from('businesses')
      .select(field)
      .eq('id', businessId)
      .eq('telegram_user_id', telegramUserId)
      .maybeSingle();
    if (error) throw error;
    if (!data) return false;
    previousTextValue = data[field];
  }

  const update = { [field]: value };
  const shouldInvalidateEnrichment = ENRICHMENT_TEXT_FIELDS.has(field) &&
    normalizeTextValue(previousTextValue) !== normalizeTextValue(value);
  if (shouldInvalidateEnrichment) update.ai_enriched_profile = null;
  console.info(
    `[ai-profile] Profile edit update starting: field=${field}, ` +
    `ai_enriched_profile=${shouldInvalidateEnrichment ? 'will be cleared' : 'unchanged'}.`,
  );

  let result = await supabase
    .from('businesses')
    .update(update)
    .eq('id', businessId)
    .eq('telegram_user_id', telegramUserId)
    .select('id')
    .maybeSingle();

  let enrichmentColumnAvailable = true;
  if (result.error && shouldInvalidateEnrichment && isMissingEnrichmentColumn(result.error)) {
    enrichmentColumnAvailable = false;
    console.warn('[ai-profile] Profile edit detected missing ai_enriched_profile column; retrying media/profile update without enrichment invalidation.');
    result = await supabase
      .from('businesses')
      .update({ [field]: value })
      .eq('id', businessId)
      .eq('telegram_user_id', telegramUserId)
      .select('id')
      .maybeSingle();
  }
  const { data, error } = result;

  if (error) {
    console.error(`[ai-profile] Profile edit UPDATE failed: field=${field}, code=${error.code || 'unknown'}, ${safeDiagnosticReason(error)}.`);
    throw error;
  }

  if (!data) {
    console.warn(`[ai-profile] Profile edit UPDATE returned no row: field=${field}; profile may not belong to this user.`);
    return false;
  }
  console.info(
    `[ai-profile] Profile edit UPDATE succeeded: field=${field}, ` +
    `ai_enriched_profile=${shouldInvalidateEnrichment && enrichmentColumnAvailable ? 'cleared to null' : shouldInvalidateEnrichment ? 'column unavailable' : 'unchanged'}.`,
  );
  if (previousMedia) {
    await removeReplacedBusinessMedia(
      supabase,
      previousMedia,
      { [field]: value },
      field,
    );
  }
  return true;
}

async function deleteOwnedBusiness(supabase, telegramUserId, businessId) {
  const { data: business, error: lookupError } = await supabase
    .from('businesses')
    .select('id, photo_urls, video_url')
    .eq('id', businessId)
    .eq('telegram_user_id', telegramUserId)
    .maybeSingle();

  if (lookupError) throw lookupError;
  if (!business) return false;

  await removeBusinessMedia(supabase, business);

  const { data, error } = await supabase
    .from('businesses')
    .delete()
    .eq('id', businessId)
    .eq('telegram_user_id', telegramUserId)
    .select('id')
    .maybeSingle();

  if (error) {
    throw error;
  }

  return Boolean(data);
}

module.exports = {
  EDITABLE_FIELDS,
  ENRICHMENT_TEXT_FIELDS,
  deleteOwnedBusiness,
  getOwnedBusiness,
  listOwnedBusinesses,
  updateOwnedBusiness,
};
