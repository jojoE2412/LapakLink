function createSlug(name) {
  const baseSlug =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'usaha';
  const uniquePart = `${Math.floor(100 + Math.random() * 900)}-${Date.now().toString().slice(-4)}`;
  return `${baseSlug}-${uniquePart}`;
}

function escapeMarkdown(value = '') {
  return String(value).replace(/([_*[\]()~`>#+\-=|{}.!])/g, '\\$1');
}

module.exports = { createSlug, escapeMarkdown };
