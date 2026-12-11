const assert = require('node:assert/strict');
const test = require('node:test');
const { registerDeleteProfileHandler } = require('../src/handlers/delete-profile');

test('removes stored profile photos and video when delete is confirmed', async () => {
  const savedSupabaseUrl = process.env.SUPABASE_URL;
  process.env.SUPABASE_URL = 'https://project.supabase.co';
  const events = [];
  const profile = {
    id: 'profile-1',
    photo_urls: [
      'https://project.supabase.co/storage/v1/object/public/portfolio-images/photos/photo-1.jpg',
      'https://project.supabase.co/storage/v1/object/public/portfolio-images/photos/photo-2.jpg',
      'https://images.example.com/externally-hosted.jpg',
    ],
    video_url: 'https://project.supabase.co/storage/v1/object/public/portfolio-images/videos/video-1.mp4',
  };
  const supabase = {
    from(table) {
      assert.equal(table, 'businesses');
      let action = 'select';
      return {
        select(columns) {
          events.push(['select', columns]);
          action = 'select';
          return this;
        },
        delete() {
          events.push(['delete']);
          action = 'delete';
          return this;
        },
        eq() {
          return this;
        },
        async maybeSingle() {
          return action === 'select'
            ? { data: profile, error: null }
            : { data: { id: profile.id }, error: null };
        },
      };
    },
    storage: {
      from(bucket) {
        assert.equal(bucket, 'portfolio-images');
        return {
          async remove(paths) {
            events.push(['remove', paths]);
            return { error: null };
          },
        };
      },
    },
  };
  const replies = [];
  let callbackHandler;
  const bot = {
    onText() {},
    on(event, handler) {
      if (event === 'callback_query') callbackHandler = handler;
    },
    sendMessage: async (...args) => replies.push(args),
  };
  const userSessions = {
    123: {
      mode: 'delete_profile',
      step: 'CONFIRM_DELETE_PROFILE',
      telegram_user_id: 456,
      business_id: 'profile-1',
      business_name: 'Kedai Uji',
    },
  };

  try {
    registerDeleteProfileHandler(bot, supabase, userSessions);
    await callbackHandler({
      data: 'confirm_delete_profile:profile-1',
      from: { id: 456 },
      message: { chat: { id: 123 } },
    });

    assert.deepEqual(events, [
      ['select', 'id, photo_urls, video_url'],
      ['remove', ['photos/photo-1.jpg', 'photos/photo-2.jpg', 'videos/video-1.mp4']],
      ['delete'],
      ['select', 'id'],
    ]);
    assert.match(replies[0][1], /berhasil dihapus/);
    assert.equal(userSessions[123], undefined);
  } finally {
    if (savedSupabaseUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = savedSupabaseUrl;
  }
});

test('does not delete the business row when its Storage media cannot be removed', async () => {
  const savedSupabaseUrl = process.env.SUPABASE_URL;
  const originalError = console.error;
  process.env.SUPABASE_URL = 'https://project.supabase.co';
  console.error = () => {};
  let deleteCalled = false;
  const supabase = {
    from() {
      let action = 'select';
      return {
        select() { action = 'select'; return this; },
        delete() { action = 'delete'; deleteCalled = true; return this; },
        eq() { return this; },
        async maybeSingle() {
          return action === 'select'
            ? {
                data: {
                  id: 'profile-1',
                  photo_urls: ['https://project.supabase.co/storage/v1/object/public/portfolio-images/photos/photo.jpg'],
                  video_url: null,
                },
                error: null,
              }
            : { data: { id: 'profile-1' }, error: null };
        },
      };
    },
    storage: {
      from: () => ({ remove: async () => ({ error: new Error('Storage unavailable') }) }),
    },
  };
  const replies = [];
  let callbackHandler;
  const bot = {
    onText() {},
    on(_event, handler) { callbackHandler = handler; },
    sendMessage: async (...args) => replies.push(args),
  };
  const userSessions = {
    123: {
      mode: 'delete_profile',
      step: 'CONFIRM_DELETE_PROFILE',
      telegram_user_id: 456,
      business_id: 'profile-1',
      business_name: 'Kedai Uji',
    },
  };

  try {
    registerDeleteProfileHandler(bot, supabase, userSessions);
    await callbackHandler({
      data: 'confirm_delete_profile:profile-1',
      from: { id: 456 },
      message: { chat: { id: 123 } },
    });

    assert.equal(deleteCalled, false);
    assert.match(replies[0][1], /belum berhasil dihapus/);
    assert.ok(userSessions[123]);
  } finally {
    console.error = originalError;
    if (savedSupabaseUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = savedSupabaseUrl;
  }
});
