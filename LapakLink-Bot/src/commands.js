const COMMANDS = [
  { command: 'start', description: 'Mulai dan lihat menu bantuan' },
  { command: 'buatweb', description: 'Buat profil usaha baru' },
  { command: 'profil', description: 'Lihat profil usaha milik Anda' },
  { command: 'edit', description: 'Ubah profil usaha' },
  { command: 'hapusprofile', description: 'Hapus profil usaha' },
  { command: 'batal', description: 'Batalkan proses yang berjalan' },
  { command: 'help', description: 'Lihat daftar perintah' },
];

const KNOWN_COMMANDS = new Set(COMMANDS.map(({ command }) => command));

function formatCommandList() {
  return COMMANDS
    .map(({ command, description }) => `/${command} — ${description}`)
    .join('\n');
}

function parseCommand(text) {
  const match = text.match(/^\/([a-z0-9_]+)(?:@\w+)?(?:\s+(.*))?$/i);
  return match
    ? { name: match[1].toLowerCase(), hasArguments: Boolean(match[2]) }
    : null;
}

function registerCommandHandler(bot, userSessions = {}) {
  bot.onText(/^\/help(?:@\w+)?\s*$/i, async (msg) => {
    await bot.sendMessage(
      msg.chat.id,
      `Berikut perintah yang bisa Anda gunakan:\n\n${formatCommandList()}\n\nJika proses sedang berlangsung, ikuti pertanyaan bot atau gunakan /batal untuk membatalkannya.`
    );
  });

  bot.on('message', async (msg) => {
    if (typeof msg.text !== 'string' || !msg.text.trim()) {
      return;
    }

    const text = msg.text.trim();
    if (!text.startsWith('/')) {
      if (!userSessions[msg.chat.id]) {
        await bot.sendMessage(
          msg.chat.id,
          `Saya belum mengenali pesan itu. Berikut perintah yang bisa Anda gunakan:\n\n${formatCommandList()}`
        );
      }
      return;
    }

    const parsedCommand = parseCommand(text);
    if (!parsedCommand) {
      return;
    }

    if (
      KNOWN_COMMANDS.has(parsedCommand.name) &&
      (!parsedCommand.hasArguments || parsedCommand.name === 'start')
    ) {
      return;
    }

    await bot.sendMessage(
      msg.chat.id,
      `Maaf, saya belum mengenali perintah itu.\n\nBerikut perintah yang tersedia:\n${formatCommandList()}`
    );
  });
}

module.exports = {
  COMMANDS,
  formatCommandList,
  parseCommand,
  registerCommandHandler,
};
