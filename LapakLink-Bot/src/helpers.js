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

function getBusinessUrl(slug) {
  const baseUrl = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
  return `${baseUrl}/u/${encodeURIComponent(slug)}`;
}

module.exports = { createSlug, escapeMarkdown, getBusinessUrl };
