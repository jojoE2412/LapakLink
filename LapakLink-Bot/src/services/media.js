async function uploadTelegramMedia({
  bot,
  axios,
  supabase,
  fileId,
  fileName,
  contentType,
}) {
  let stage = 'telegram';
  try {
    const fileLink = await bot.getFileLink(fileId);
    const response = await axios.get(fileLink, {
      responseType: 'arraybuffer',
      timeout: 20000,
    });
    const fileBuffer = Buffer.from(response.data);

    stage = 'storage';
    const { error: uploadError } = await supabase.storage
      .from('portfolio-images')
      .upload(fileName, fileBuffer, {
        contentType,
        upsert: true,
      });

    if (uploadError) throw uploadError;

    const { data: publicData } = supabase.storage
      .from('portfolio-images')
      .getPublicUrl(fileName);

    return publicData.publicUrl;
  } catch (error) {
    const safeError = new Error('Media upload failed');
    safeError.name = 'MediaUploadError';
    safeError.uploadStage = stage;
    safeError.uploadCode = error?.code || error?.statusCode || error?.status || error?.response?.status || null;
    safeError.uploadMessage = String(error?.message || 'Unknown upload error').slice(0, 180);
    throw safeError;
  }
}

function getMediaUploadFailureMessage(error) {
  const code = String(error?.uploadCode || '').toUpperCase();
  const details = String(error?.uploadMessage || '').toLowerCase();

  if (error?.uploadStage === 'telegram') {
    if (code === '404' || details.includes('file_id') || details.includes('file is too old')) {
      return 'Foto tidak dapat diambil dari Telegram. Silakan kirim ulang fotonya.';
    }
    return 'Koneksi ke Telegram sedang terganggu. Tunggu sebentar, lalu kirim ulang foto.';
  }

  if (details.includes('bucket not found') || details.includes('bucket does not exist')) {
    return 'Penyimpanan foto belum tersedia. Foto belum tersimpan; silakan hubungi admin LapakLink.';
  }
  if (code === '413' || details.includes('payload too large') || details.includes('file size')) {
    return 'Ukuran foto terlalu besar. Coba kirim foto dengan ukuran lebih kecil.';
  }
  if (code === '401' || code === '403' || details.includes('row-level security') || details.includes('unauthorized')) {
    return 'Penyimpanan menolak foto ini. Silakan coba lagi nanti; jika berulang, hubungi admin LapakLink.';
  }
  return 'Foto belum tersimpan karena penyimpanan sedang bermasalah. Silakan coba kirim ulang beberapa saat lagi.';
}

function logMediaUploadFailure(label, error) {
  console.error(label, {
    stage: error?.uploadStage || 'unknown',
    code: error?.uploadCode || null,
    message: error?.uploadMessage || String(error?.message || 'Unknown error').slice(0, 180),
  });
}

module.exports = { getMediaUploadFailureMessage, logMediaUploadFailure, uploadTelegramMedia };
