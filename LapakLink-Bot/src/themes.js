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

const LAYOUT_BY_THEME = {
  'minimal-modern': 'tema-standar',
  'kuliner-hangat': 'tema-hangat',
  'natural-organik': 'tema-natural',
  nusantara: 'tema-rapi-grid',
  'fashion-editorial': 'tema-toko-online',
  'ceria-berani': 'tema-ramai-gaul',
  'premium-elegan': 'tema-elegan',
};

const COLORS = [
  { key: 'midnight-blue', label: 'Midnight Blue' },
  { key: 'burgundy-rose', label: 'Burgundy Rose' },
  { key: 'emerald-forest', label: 'Emerald Forest' },
  { key: 'lavender-night', label: 'Lavender Night' },
  { key: 'mocha-cream', label: 'Mocha Cream' },
  { key: 'sunset-orange', label: 'Sunset Orange' },
  { key: 'monochrome', label: 'Monochrome' },
];

const DEFAULT_COLOR_BY_THEME = {
  'minimal-modern': 'midnight-blue',
  'kuliner-hangat': 'sunset-orange',
  'natural-organik': 'emerald-forest',
  nusantara: 'mocha-cream',
  'fashion-editorial': 'burgundy-rose',
  'ceria-berani': 'lavender-night',
  'premium-elegan': 'monochrome',
};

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

function createColorKeyboard() {
  const buttons = COLORS.map((color) => ({
    text: color.label,
    callback_data: `color:${color.key}`,
  }));
  const rows = [];
  for (let index = 0; index < buttons.length; index += 2) rows.push(buttons.slice(index, index + 2));
  return { inline_keyboard: rows };
}

function parseColorCallback(data) {
  if (typeof data !== 'string' || !data.startsWith('color:')) return null;
  const colorKey = data.slice('color:'.length);
  return COLORS.some((color) => color.key === colorKey) ? colorKey : null;
}

module.exports = {
  THEMES,
  LAYOUT_BY_THEME,
  COLORS,
  DEFAULT_COLOR_BY_THEME,
  createThemeKeyboard,
  parseThemeCallback,
  createColorKeyboard,
  parseColorCallback,
};
