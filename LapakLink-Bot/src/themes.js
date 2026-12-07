const THEMES = [
  {
    key: 'minimal-modern',
    label: 'Tema Standar',
    description: 'Tampilan simpel mewah dengan susunan yang terstruktur.',
  },
  {
    key: 'premium-elegan',
    label: 'Tema Elegan',
    description: 'Gaya editorial berkelas dengan bingkai foto artistik.',
  },
  {
    key: 'kuliner-hangat',
    label: 'Tema Hangat',
    description: 'Gaya editorial cozy dengan nuansa hangat.',
  },
  {
    key: 'natural-organik',
    label: 'Tema Natural',
    description: 'Gaya segar dan organik dengan bentuk yang mengalir.',
  },
  {
    key: 'fashion-editorial',
    label: 'Toko Online',
    description: 'Etalase produk bergaya e-commerce modern.',
  },
  {
    key: 'ceria-berani',
    label: 'Ramai & Gaul',
    description: 'Tampilan playful dengan pola dan aksen berani.',
  },
  {
    key: 'nusantara',
    label: 'Rapi Grid',
    description: 'Tata letak simetris untuk informasi yang mudah dipindai.',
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
