const QRCode = require('qrcode');
const { getBusinessUrl } = require('../helpers');

async function sendProfileQr(bot, chatId, business, captionPrefix = '') {
  const profileUrl = getBusinessUrl(business.slug, undefined, business);
  const qrImage = await QRCode.toBuffer(profileUrl, {
    errorCorrectionLevel: 'M',
    width: 640,
    margin: 2,
  });

  const heading = captionPrefix ? `${captionPrefix}\n` : '';
  await bot.sendPhoto(
    chatId,
    qrImage,
    {
      caption: `${heading}${business.business_name}\n${profileUrl}\nPindai QR untuk membuka profil ini.`,
    },
    { filename: 'lapaklink-profile-qr.png', contentType: 'image/png' }
  );
}

module.exports = { sendProfileQr };
