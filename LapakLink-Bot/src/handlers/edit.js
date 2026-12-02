const {
  listOwnedBusinesses,
  EDITABLE_FIELDS,
  updateOwnedBusiness,
} = require('../services/business-edit');
const { escapeMarkdown } = require('../helpers');

function createBusinessKeyboard(businesses) {
  const buttons = businesses.map((business) => ({
    text: business.business_name,
    callback_data: `edit_business:${business.id}`,
  }));
  const rows = [];

  for (let index = 0; index < buttons.length; index += 2) {
    rows.push(buttons.slice(index, index + 2));
  }

  return { inline_keyboard: rows };
}

function createFieldsKeyboard() {
  const buttons = EDITABLE_FIELDS.map((field) => ({
    text: field.label,
    callback_data: `edit_field:${field.key}`,
  }));
  const rows = [];

  for (let index = 0; index < buttons.length; index += 2) {
    rows.push(buttons.slice(index, index + 2));
  }

  rows.push([{ text: 'Selesai edit', callback_data: 'edit_finish' }]);
  return { inline_keyboard: rows };
}

async function showEditFields(bot, session, chatId, notice) {
  session.step = 'SELECT_FIELD';
  const prefix = notice ? `${notice}\n\n` : '';

  await bot.sendMessage(
    chatId,
    `${prefix}✏️ Profil: *${escapeMarkdown(session.business_name)}*\nPilih bagian yang ingin diubah. Anda bisa mengubah beberapa bagian, lalu tekan *Selesai edit*.\n\nKetik /batal jika ingin membatalkan.`,
    {
      parse_mode: 'Markdown',
      reply_markup: createFieldsKeyboard(),
    }
  );
}

async function saveEditField(bot, supabase, sessions, chatId, field, value) {
  const session = sessions[chatId];
  if (!session || session.mode !== 'edit' || !session.business_id) {
    await bot.sendMessage(chatId, '⚠️ Sesi edit tidak ditemukan. Silakan mulai lagi dengan /edit.');
    return false;
  }

  try {
    const updated = await updateOwnedBusiness(
      supabase,
      session.telegram_user_id || chatId,
      session.business_id,
      field,
      value
    );

    if (!updated) {
      delete sessions[chatId];
      await bot.sendMessage(chatId, '⚠️ Profil tidak ditemukan atau Anda tidak memiliki akses untuk mengeditnya.');
      return false;
    }

    session[field] = value;
    return true;
  } catch (error) {
    console.error(`Gagal memperbarui ${field}:`, error);
    const message =
      error.code === '42501'
        ? '❌ Supabase belum memberi bot izin untuk memperbarui profil. Jalankan sql/grant_businesses_bot_permissions.sql di Supabase SQL Editor; jangan memberi izin UPDATE ke role anon.'
        : '❌ Perubahan belum tersimpan. Periksa koneksi, lalu kirim nilai baru sekali lagi.';
    await bot.sendMessage(chatId, message);
    return false;
  }
}

function registerEditHandler(bot, supabase, sessions) {
  bot.onText(/^\/edit(?:@\w+)?\s*$/i, async (msg) => {
    const chatId = msg.chat.id;

    try {
      const telegramUserId = msg.from.id;
      const businesses = await listOwnedBusinesses(supabase, telegramUserId);
      if (businesses.length === 0) {
        await bot.sendMessage(
          chatId,
          'Saya belum menemukan profil usaha untuk akun Anda. Ketik /BuatWeb untuk membuat profil terlebih dahulu.'
        );
        return;
      }

      sessions[chatId] = {
        step: 'SELECT_BUSINESS',
        mode: 'edit',
        telegram_user_id: telegramUserId,
      };
      await bot.sendMessage(chatId, 'Profil mana yang ingin Anda ubah? Pilih dari daftar berikut:', {
        reply_markup: createBusinessKeyboard(businesses),
      });
    } catch (error) {
      console.error('Gagal mengambil daftar profil untuk diedit:', error);
      const message =
        error.code === '42501'
          ? 'Bot belum memiliki izin untuk membaca tabel profil. Jalankan sql/grant_businesses_bot_permissions.sql di Supabase SQL Editor.'
          : 'Daftar profil belum bisa dimuat. Periksa koneksi Supabase, lalu coba lagi.';
      await bot.sendMessage(chatId, `❌ ${message}`);
    }
  });

  bot.onText(/^\/batal(?:@\w+)?\s*$/i, async (msg) => {
    const chatId = msg.chat.id;
    if (!sessions[chatId]) {
      await bot.sendMessage(chatId, 'Saat ini tidak ada proses yang perlu dibatalkan.');
      return;
    }

    if (
      sessions[chatId].mode === 'edit' &&
      sessions[chatId].telegram_user_id !== msg.from.id
    ) {
      await bot.sendMessage(chatId, 'Proses ini dimulai oleh pengguna lain. Minta pemiliknya untuk membatalkan atau menyelesaikannya.');
      return;
    }

    delete sessions[chatId];
    await bot.sendMessage(chatId, 'Proses dibatalkan. Ketik /BuatWeb untuk membuat profil atau /edit untuk mengubah profil.');
  });
}

module.exports = {
  createBusinessKeyboard,
  createFieldsKeyboard,
  registerEditHandler,
  saveEditField,
  showEditFields,
};
