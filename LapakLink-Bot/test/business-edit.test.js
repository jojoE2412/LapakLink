const assert = require('node:assert/strict');
const test = require('node:test');
const {
  listOwnedBusinesses,
  updateOwnedBusiness,
} = require('../src/services/business-edit');

test('lists businesses filtered to the requesting Telegram user', async () => {
  const calls = [];
  const expectedBusinesses = [{ id: 'profile-1', business_name: 'Warung' }];
  const query = {
    select(columns) {
      calls.push(['select', columns]);
      return this;
    },
    eq(column, value) {
      calls.push(['eq', column, value]);
      return this;
    },
    order(column, options) {
      calls.push(['order', column, options]);
      return Promise.resolve({ data: expectedBusinesses, error: null });
    },
  };
  const supabase = { from: (table) => (table === 'businesses' ? query : null) };

  const businesses = await listOwnedBusinesses(supabase, 12345);

  assert.deepEqual(businesses, expectedBusinesses);
  assert.deepEqual(calls, [
    ['select', 'id, slug, business_name, business_type, theme'],
    ['eq', 'telegram_user_id', 12345],
    ['order', 'business_name', { ascending: true }],
  ]);
});

test('updates a supported profile field only when both profile and owner match', async () => {
  const calls = [];
  let updatePayload;
  const query = {
    update(payload) {
      updatePayload = payload;
      return this;
    },
    eq(column, value) {
      calls.push(['eq', column, value]);
      return this;
    },
    select(columns) {
      calls.push(['select', columns]);
      return this;
    },
    maybeSingle: async () => ({ data: { id: 'profile-1' }, error: null }),
  };
  const supabase = { from: () => query };

  const updated = await updateOwnedBusiness(
    supabase,
    12345,
    'profile-1',
    'business_name',
    'Nama baru'
  );

  assert.equal(updated, true);
  assert.deepEqual(updatePayload, {
    business_name: 'Nama baru',
    ai_enriched_profile: null,
  });
  assert.deepEqual(calls, [
    ['eq', 'id', 'profile-1'],
    ['eq', 'telegram_user_id', 12345],
    ['select', 'id'],
  ]);
});

test('retries profile update without AI JSON when the optional database column is missing', async () => {
  const updates = [];
  let callCount = 0;
  const supabase = {
    from: () => ({
      update(payload) {
        updates.push(payload);
        return this;
      },
      eq() {
        return this;
      },
      select() {
        return this;
      },
      maybeSingle: async () => {
        callCount += 1;
        return callCount === 1
          ? { data: null, error: { code: 'PGRST204', message: "Could not find 'ai_enriched_profile'" } }
          : { data: { id: 'profile-1' }, error: null };
      },
    }),
  };

  const updated = await updateOwnedBusiness(supabase, 12345, 'profile-1', 'description', 'Deskripsi baru');

  assert.equal(updated, true);
  assert.deepEqual(updates, [
    { description: 'Deskripsi baru', ai_enriched_profile: null },
    { description: 'Deskripsi baru' },
  ]);
});

test('rejects attempts to update fields outside the profile edit menu', async () => {
  let queried = false;
  const supabase = {
    from() {
      queried = true;
      throw new Error('Database should not be queried');
    },
  };

  await assert.rejects(
    updateOwnedBusiness(supabase, 12345, 'profile-1', 'telegram_user_id', 999),
    /Kolom profil tidak dapat diedit/
  );
  assert.equal(queried, false);
});
