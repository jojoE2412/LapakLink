const assert = require('node:assert/strict');
const test = require('node:test');
const { isServiceRoleKey } = require('../src/services/supabase-key');

function createJwt(role) {
  const payload = Buffer.from(JSON.stringify({ role })).toString('base64url');
  return `header.${payload}.signature`;
}

test('accepts service-role and secret keys, rejects public or invalid keys', () => {
  assert.equal(isServiceRoleKey(createJwt('service_role')), true);
  assert.equal(isServiceRoleKey('sb_secret_example'), true);
  assert.equal(isServiceRoleKey(createJwt('anon')), false);
  assert.equal(isServiceRoleKey('sb_publishable_example'), false);
  assert.equal(isServiceRoleKey(''), false);
});
