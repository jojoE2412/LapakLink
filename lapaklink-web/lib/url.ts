export function getBaseUrl(req?: Request): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, '');
  }

  if (req) {
    const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
    const proto = req.headers.get('x-forwarded-proto') || 'https';
    if (host) {
      return `${proto}://${host}`.replace(/\/+$/, '');
    }
  }

  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`.replace(/\/+$/, '');
  }

  return 'http://localhost:3000';
}

export function getProfileUrl(slug: string, req?: Request): string {
  const cleanSlug = String(slug || '').replace(/^\/+/, '');
  return `${getBaseUrl(req)}/u/${cleanSlug}`;
}
