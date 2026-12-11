async function uploadTelegramMedia({
  bot,
  axios,
  supabase,
  fileId,
  fileName,
  contentType,
}) {
  let stage = 'telegram_file_info';
  try {
    const fileInfoResponse = await fetch(
      `https://api.telegram.org/bot${bot.token}/getFile?file_id=${encodeURIComponent(fileId)}`,
      { signal: AbortSignal.timeout(20000) }
    );
    const fileInfo = await fileInfoResponse.json();
    if (!fileInfoResponse.ok || !fileInfo.ok || !fileInfo.result?.file_path) {
      const telegramError = new Error(fileInfo.description || 'Telegram tidak dapat memberikan file foto.');
      telegramError.code = fileInfoResponse.status;
      throw telegramError;
    }

    stage = 'telegram_file_download';
    const fileResponse = await fetch(
      `https://api.telegram.org/file/bot${bot.token}/${fileInfo.result.file_path}`,
      { signal: AbortSignal.timeout(20000) }
    );
    if (!fileResponse.ok) {
      const telegramError = new Error('Telegram gagal mengirim file foto.');
      telegramError.code = fileResponse.status;
      throw telegramError;
    }
    const fileBuffer = Buffer.from(await fileResponse.arrayBuffer());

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

function getStorageObjectPath(value, supabaseUrl, bucket = 'portfolio-images') {
  if (typeof value !== 'string' || !value.trim() || !supabaseUrl) return null;

  try {
    const mediaUrl = new URL(value);
    const projectUrl = new URL(supabaseUrl);
    if (mediaUrl.origin !== projectUrl.origin) return null;

    const segments = mediaUrl.pathname.split('/').filter(Boolean).map((segment) => decodeURIComponent(segment));
    const objectIndex = segments.indexOf('object');
    if (objectIndex < 0 || !['public', 'sign', 'authenticated'].includes(segments[objectIndex + 1])) return null;
    if (segments[objectIndex + 2] !== bucket) return null;

    const path = segments.slice(objectIndex + 3).join('/');
    if (!path || path.split('/').some((segment) => !segment || segment === '.' || segment === '..' || segment.includes('\\'))) {
      return null;
    }
    return path;
  } catch {
    return null;
  }
}

function getProfileMediaUrls(profile) {
  let photoUrls = profile?.photo_urls;
  if (typeof photoUrls === 'string') {
    try {
      const parsed = JSON.parse(photoUrls);
      photoUrls = Array.isArray(parsed) ? parsed : photoUrls.split(',');
    } catch {
      photoUrls = photoUrls.split(',');
    }
  }

  return [
    ...(Array.isArray(photoUrls) ? photoUrls : []),
    profile?.video_url,
  ].filter((url) => typeof url === 'string' && url.trim());
}

async function removeBusinessMedia(supabase, profile) {
  const supabaseUrl = process.env.SUPABASE_URL || supabase?.supabaseUrl;
  const paths = [...new Set(
    getProfileMediaUrls(profile)
      .map((url) => getStorageObjectPath(url, supabaseUrl))
      .filter(Boolean),
  )];
  if (paths.length === 0) return;

  try {
    const { error } = await supabase.storage.from('portfolio-images').remove(paths);
    if (error) throw error;
  } catch (error) {
    console.error('[media-cleanup] Gagal menghapus file Storage profil; profil tidak dihapus.', {
      bucket: 'portfolio-images',
      fileCount: paths.length,
      reason: error?.message || String(error),
    });
    throw new Error('Supabase Storage media cleanup failed');
  }
}

async function removeReplacedBusinessMedia(supabase, previousProfile, updatedProfile, field) {
  const includePhotos = field === 'photo_urls';
  const includeVideo = field === 'video_url';
  const selectPaths = (profile) => {
    const urls = [
      ...(includePhotos ? (Array.isArray(profile?.photo_urls) ? profile.photo_urls : getProfileMediaUrls({ photo_urls: profile?.photo_urls })) : []),
      ...(includeVideo ? [profile?.video_url] : []),
    ];
    return [...new Set(
      urls
        .map((url) => getStorageObjectPath(url, process.env.SUPABASE_URL || supabase?.supabaseUrl))
        .filter(Boolean),
    )];
  };
  const previousPaths = selectPaths(previousProfile);
  const retainedPaths = new Set(selectPaths(updatedProfile));
  const removedPaths = previousPaths.filter((path) => !retainedPaths.has(path));
  if (removedPaths.length === 0) return;

  try {
    const { data, error } = await supabase.storage.from('portfolio-images').remove(removedPaths);
    if (error) throw error;
    if (!Array.isArray(data) || data.length < removedPaths.length) {
      console.warn('[media-cleanup] Sebagian file media lama tidak ditemukan atau status penghapusannya tidak dapat dipastikan.', {
        bucket: 'portfolio-images',
        requestedCount: removedPaths.length,
        removedCount: Array.isArray(data) ? data.length : null,
      });
    }
  } catch (error) {
    console.warn('[media-cleanup] Gagal menghapus file media lama; perubahan profil tetap tersimpan.', {
      bucket: 'portfolio-images',
      fileCount: removedPaths.length,
      reason: error?.message || String(error),
    });
  }
}

function getMediaUploadFailureMessage(error) {
  const code = String(error?.uploadCode || '').toUpperCase();
  const details = String(error?.uploadMessage || '').toLowerCase();

  if (String(error?.uploadStage || '').startsWith('telegram')) {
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

module.exports = {
  getMediaUploadFailureMessage,
  getProfileMediaUrls,
  getStorageObjectPath,
  logMediaUploadFailure,
  removeBusinessMedia,
  removeReplacedBusinessMedia,
  uploadTelegramMedia,
};
