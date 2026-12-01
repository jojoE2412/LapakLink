function isServiceRoleKey(key) {
  if (typeof key !== 'string') {
    return false;
  }

  if (key.startsWith('sb_secret_')) {
    return true;
  }

  if (key.startsWith('sb_publishable_')) {
    return false;
  }

  const parts = key.split('.');
  if (parts.length !== 3) {
    return false;
  }

  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    return payload.role === 'service_role';
  } catch {
    return false;
  }
}

module.exports = { isServiceRoleKey };
