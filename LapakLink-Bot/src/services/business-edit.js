const { isMissingEnrichmentColumn } = require('./profile-enrichment');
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
    .select('id, slug, business_name, business_type, theme')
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
  }

  const update = { [field]: value };
  const shouldInvalidateEnrichment = !['theme', 'maps_url', 'whatsapp_number'].includes(field);
  if (shouldInvalidateEnrichment) update.ai_enriched_profile = null;

  let result = await supabase
    .from('businesses')
    .update(update)
    .eq('id', businessId)
    .eq('telegram_user_id', telegramUserId)
    .select('id')
    .maybeSingle();

  if (result.error && shouldInvalidateEnrichment && isMissingEnrichmentColumn(result.error)) {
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
    throw error;
  }

  if (!data) return false;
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
  deleteOwnedBusiness,
  getOwnedBusiness,
  listOwnedBusinesses,
  updateOwnedBusiness,
};
