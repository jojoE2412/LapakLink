async function uploadTelegramMedia({
  bot,
  axios,
  supabase,
  fileId,
  fileName,
  contentType,
}) {
  const fileLink = await bot.getFileLink(fileId);
  const response = await axios.get(fileLink, { responseType: 'arraybuffer' });
  const fileBuffer = Buffer.from(response.data);
  const { error: uploadError } = await supabase.storage
    .from('portfolio-images')
    .upload(fileName, fileBuffer, {
      contentType,
      upsert: true,
    });

  if (uploadError) {
    throw uploadError;
  }

  const { data: publicData } = supabase.storage
    .from('portfolio-images')
    .getPublicUrl(fileName);

  return publicData.publicUrl;
}

module.exports = { uploadTelegramMedia };
