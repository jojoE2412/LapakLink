const assert = require('node:assert/strict');
const test = require('node:test');
const {
  listOwnedBusinesses,
  updateOwnedBusiness,
} = require('../src/services/business-edit');

function createMediaUpdateSupabase(previousProfile, onRemove) {
  const updates = [];
  let action = 'select';
  const query = {
    select(columns) {
      if (action === 'select') this.selectedColumns = columns;
      return this;
    },
    update(payload) {
      action = 'update';
      updates.push(payload);
      return this;
    },
    eq() {
      return this;
    },
    async maybeSingle() {
      return action === 'select'
        ? { data: previousProfile, error: null }
        : { data: { id: previousProfile.id }, error: null };
    },
  };
  return {
    updates,
    supabase: {
      from: () => {
        action = 'select';
        return query;
      },
      storage: {
        from(bucket) {
          assert.equal(bucket, 'portfolio-images');
          return { remove: onRemove };
        },
      },
    },
  };
}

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
  let action = 'select';
  const query = {
    update(payload) {
      action = 'update';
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
    maybeSingle: async () => action === 'select'
      ? { data: { business_name: 'Nama lama' }, error: null }
      : { data: { id: 'profile-1' }, error: null },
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
    ['select', 'business_name'],
    ['eq', 'id', 'profile-1'],
    ['eq', 'telegram_user_id', 12345],
    ['eq', 'id', 'profile-1'],
    ['eq', 'telegram_user_id', 12345],
    ['select', 'id'],
  ]);
});

test('removes replaced photo files after the new gallery is saved', async () => {
  const savedSupabaseUrl = process.env.SUPABASE_URL;
  process.env.SUPABASE_URL = 'https://project.supabase.co';
  const removed = [];
  const oldPhoto = 'https://project.supabase.co/storage/v1/object/public/portfolio-images/photos/old.jpg';
  const retainedPhoto = 'https://project.supabase.co/storage/v1/object/public/portfolio-images/photos/keep.jpg';
  const newPhoto = 'https://project.supabase.co/storage/v1/object/public/portfolio-images/photos/new.jpg';
  const previousProfile = {
    id: 'profile-1',
    photo_urls: [oldPhoto, retainedPhoto],
    video_url: null,
  };
  const { supabase, updates } = createMediaUpdateSupabase(previousProfile, async (paths) => {
    removed.push(paths);
    return { data: paths.map((name) => ({ name })), error: null };
  });

  try {
    const updated = await updateOwnedBusiness(
      supabase,
      12345,
      'profile-1',
      'photo_urls',
      [retainedPhoto, newPhoto],
    );

    assert.equal(updated, true);
    assert.deepEqual(updates, [{ photo_urls: [retainedPhoto, newPhoto] }]);
    assert.deepEqual(removed, [['photos/old.jpg']]);
  } finally {
    if (savedSupabaseUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = savedSupabaseUrl;
  }
});

test('removes the old Storage video after deleting the video from the profile', async () => {
  const savedSupabaseUrl = process.env.SUPABASE_URL;
  process.env.SUPABASE_URL = 'https://project.supabase.co';
  const removed = [];
  const previousProfile = {
    id: 'profile-1',
    photo_urls: [],
    video_url: 'https://project.supabase.co/storage/v1/object/public/portfolio-images/videos/old.mp4',
  };
  const { supabase, updates } = createMediaUpdateSupabase(previousProfile, async (paths) => {
    removed.push(paths);
    return { data: paths.map((name) => ({ name })), error: null };
  });

  try {
    const updated = await updateOwnedBusiness(supabase, 12345, 'profile-1', 'video_url', null);

    assert.equal(updated, true);
    assert.deepEqual(updates, [{ video_url: null }]);
    assert.deepEqual(removed, [['videos/old.mp4']]);
  } finally {
    if (savedSupabaseUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = savedSupabaseUrl;
  }
});

test('keeps the profile update successful and logs a warning if old-file cleanup fails', async () => {
  const savedSupabaseUrl = process.env.SUPABASE_URL;
  const originalWarn = console.warn;
  process.env.SUPABASE_URL = 'https://project.supabase.co';
  const warnings = [];
  console.warn = (message) => warnings.push(String(message));
  const previousProfile = {
    id: 'profile-1',
    photo_urls: [],
    video_url: 'https://project.supabase.co/storage/v1/object/public/portfolio-images/videos/old.mp4',
  };
  const { supabase, updates } = createMediaUpdateSupabase(previousProfile, async () => ({
    data: null,
    error: new Error('Storage unavailable'),
  }));

  try {
    const updated = await updateOwnedBusiness(supabase, 12345, 'profile-1', 'video_url', 'https://youtu.be/new-video');

    assert.equal(updated, true);
    assert.equal(updates.length, 1);
    assert.ok(warnings.some((message) => message.includes('perubahan profil tetap tersimpan')));
  } finally {
    console.warn = originalWarn;
    if (savedSupabaseUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = savedSupabaseUrl;
  }
});

test('retries profile update without AI JSON when the optional database column is missing', async () => {
  const updates = [];
  let callCount = 0;
  let action = 'select';
  const supabase = {
    from: () => ({
      update(payload) {
        action = 'update';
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
        if (action === 'select') return { data: { description: 'Deskripsi lama' }, error: null };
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

test('does not invalidate enrichment when a text field is submitted unchanged', async () => {
  const updates = [];
  let action = 'select';
  const supabase = {
    from: () => ({
      select() {
        return this;
      },
      update(payload) {
        action = 'update';
        updates.push(payload);
        return this;
      },
      eq() {
        return this;
      },
      maybeSingle: async () => action === 'select'
        ? { data: { description: 'Deskripsi yang sama' }, error: null }
        : { data: { id: 'profile-1' }, error: null },
    }),
  };

  const updated = await updateOwnedBusiness(
    supabase,
    12345,
    'profile-1',
    'description',
    '  Deskripsi   yang sama  ',
  );

  assert.equal(updated, true);
  assert.deepEqual(updates, [{ description: '  Deskripsi   yang sama  ' }]);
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
