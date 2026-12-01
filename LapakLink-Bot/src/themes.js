const THEMES = [
  {
    key: 'minimal-modern',
    label: 'Minimal Modern',
    description: 'Bersih dan fokus pada informasi usaha.',
  },
  {
    key: 'kuliner-hangat',
    label: 'Kuliner Hangat',
    description: 'Warna hangat untuk makanan dan minuman.',
  },
  {
    key: 'natural-organik',
    label: 'Natural Organik',
    description: 'Nuansa alami untuk produk kebun dan kerajinan.',
  },
  {
    key: 'nusantara',
    label: 'Tradisional Nusantara',
    description: 'Aksen lokal untuk produk khas dan kerajinan.',
  },
  {
    key: 'fashion-editorial',
    label: 'Fashion Editorial',
    description: 'Tampilan katalog yang menonjolkan foto produk.',
  },
  {
    key: 'ceria-berani',
    label: 'Ceria & Berani',
    description: 'Warna cerah dan ekspresif.',
  },
  {
    key: 'premium-elegan',
    label: 'Premium Elegan',
    description: 'Tampilan berkelas dengan warna yang tenang.',
  },
];

function createThemeKeyboard() {
  const buttons = THEMES.map((theme) => ({
    text: theme.label,
    callback_data: `theme:${theme.key}`,
  }));
  const rows = [];

  for (let index = 0; index < buttons.length; index += 2) {
    rows.push(buttons.slice(index, index + 2));
  }

  return { inline_keyboard: rows };
}

function parseThemeCallback(data) {
  if (typeof data !== 'string' || !data.startsWith('theme:')) {
    return null;
  }

  const themeKey = data.slice('theme:'.length);
  return THEMES.some((theme) => theme.key === themeKey) ? themeKey : null;
}

module.exports = { THEMES, createThemeKeyboard, parseThemeCallback };
