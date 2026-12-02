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

function getBaseUrl(req) {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.BASE_URL;
  if (configuredUrl) {
    return configuredUrl.replace(/\/+$/, '');
  }

  if (req) {
    const getHeader = (name) => {
      if (typeof req.headers?.get === 'function') return req.headers.get(name);
      return req.headers?.[name] || req.headers?.[name.toLowerCase()];
    };
    const host = getHeader('x-forwarded-host') || getHeader('host');
    const proto = getHeader('x-forwarded-proto') || 'https';
    if (host) return `${proto}://${host}`.replace(/\/+$/, '');
  }

  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`.replace(/\/+$/, '');
  }

  return 'http://localhost:3000';
}

function getProfileUrl(slug, req) {
  const cleanSlug = String(slug || '').replace(/^\/+/, '');
  return `${getBaseUrl(req)}/u/${encodeURIComponent(cleanSlug)}`;
}

function getBusinessUrl(slug, req) {
  return getProfileUrl(slug, req);
}

module.exports = { createSlug, escapeMarkdown, getBaseUrl, getProfileUrl, getBusinessUrl };
