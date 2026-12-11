const assert = require('node:assert/strict');
const test = require('node:test');
const {
  generateProfileEnrichment,
  insertBusinessWithEnrichment,
  refreshStoredBusinessEnrichment,
  safeDiagnosticReason,
} = require('../src/services/profile-enrichment');
const { runWithProfileEnricher } = require('../src/services/profile-enrichment-context');

function makeEditableProfile(overrides = {}) {
  return {
    id: 'profile-1',
    telegram_user_id: 123,
    business_name: 'Kedai Uji',
    business_type: 'product',
    description: 'Kopi dan roti',
    address: 'Jl. Merdeka',
    operating_hours: 'Senin-Jumat 09.00-17.00',
    price_range: 'Rp50000',
    photo_urls: ['foto-lama.jpg'],
    video_url: null,
    theme: 'minimal-modern',
    whatsapp_number: '628123456789',
    ai_enriched_profile: {
      description: 'Kedai Uji menyajikan kopi dan roti pilihan. Pelanggan dapat menikmati produk yang tersedia setiap hari.',
      address: 'Jl. Merdeka No. 10',
      operatingHours: 'Senin-Jumat: 09.00 - 17.00 WIB',
      priceRange: 'Mulai Rp 50.000',
      informationSummary: 'Kedai Uji menyajikan kopi dan roti pilihan untuk pelanggan. Produk tersedia sesuai informasi yang disampaikan pemilik usaha. Jam operasional berlangsung pada hari kerja. Kisaran harga produk mulai Rp 50.000. Lokasi usaha berada di Jl. Merdeka No. 10.',
      photoCaptions: ['Pilihan kopi dan roti Kedai Uji.'],
      videoSummary: '',
      tagline: 'Temukan kopi dan roti pilihan',
    },
    ...overrides,
  };
}

function createRefreshSupabase(profile) {
  const updates = [];
  return {
    updates,
    from() {
      const query = {
        select() {
          return this;
        },
        update(payload) {
          updates.push(payload);
          return this;
        },
        eq() {
          return this;
        },
        maybeSingle: async () => ({ data: profile, error: null }),
        then(resolve, reject) {
          return Promise.resolve({ error: null }).then(resolve, reject);
        },
      };
      return query;
    },
  };
}

function countSentences(value) {
  const withoutNumbers = value
    .replace(/\b\d[\d.,]*\b/g, '')
    .replace(/\b(?:Jl|No|Dr|Prof)\.(?=\s)/gi, '');
  return (withoutNumbers.match(/[.!?](?:\s|$)/g) || []).length;
}

test('redacts API keys and bearer credentials from diagnostic error messages', () => {
  const savedKey = process.env.OPENROUTER_API_KEY;
  const savedToken = process.env.TELEGRAM_BOT_TOKEN;
  process.env.OPENROUTER_API_KEY = 'test-openrouter-secret';
  process.env.TELEGRAM_BOT_TOKEN = 'test-telegram-secret';

  try {
    const message = safeDiagnosticReason(new Error(
      'request failed: test-openrouter-secret Authorization: Bearer test-telegram-secret',
    ));
    assert.equal(message.includes('test-openrouter-secret'), false);
    assert.equal(message.includes('test-telegram-secret'), false);
    assert.match(message, /\[redacted\]/);
  } finally {
    if (savedKey === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = savedKey;
    if (savedToken === undefined) delete process.env.TELEGRAM_BOT_TOKEN;
    else process.env.TELEGRAM_BOT_TOKEN = savedToken;
  }
});

test('enriches Telegram business input with a bounded timeout', async () => {
  const savedKey = process.env.OPENROUTER_API_KEY;
  process.env.OPENROUTER_API_KEY = 'test-key';
  const sentMessages = [];
  const bot = { sendMessage: async (...args) => sentMessages.push(args) };
  let receivedInput;
  let receivedOptions;
  const profile = {
    business_name: 'Kedai Uji',
    business_type: 'product',
    description: 'Kopi dan roti',
    address: 'Jl. Merdeka',
    operating_hours: 'Senin-Jumat 09.00-17.00',
    price_range: 'Rp50000',
    photo_urls: ['foto.jpg'],
    video_url: null,
  };
  const expected = {
    description: 'Kedai Uji menyajikan kopi dan roti. Usaha beroperasi Senin-Jumat pukul 09.00 sampai 17.00 WIB.',
    address: 'Jl. Merdeka',
    location: 'Jl. Merdeka',
    operatingHours: 'Senin-Jumat: 09.00 - 17.00 WIB',
    priceRange: 'Rp 50.000',
    informationSummary: 'Kedai Uji menyediakan kopi dan roti untuk pelanggan. Usaha ini buka Senin-Jumat pukul 09.00 sampai 17.00 WIB. Harga yang tercantum adalah Rp 50.000. Lokasi usaha berada di Jl. Merdeka. Kopi dan roti merupakan produk utama Kedai Uji.',
    photoCaptions: ['Kopi dan roti'],
    videoSummary: '',
    tagline: 'Kopi dan roti',
  };

  try {
    const result = await runWithProfileEnricher(async (input, options) => {
      receivedInput = input;
      receivedOptions = options;
      return { enriched: true, profileText: expected };
    }, () => generateProfileEnrichment(bot, 123, profile));

    assert.deepEqual(result, expected);
    assert.equal(countSentences(result.description), 2);
    assert.equal(countSentences(result.informationSummary), 5);
    assert.deepEqual(receivedInput, {
      businessName: 'Kedai Uji',
      businessType: 'product',
      description: 'Kopi dan roti',
      address: 'Jl. Merdeka',
      location: '',
      operatingHours: 'Senin-Jumat 09.00-17.00',
      priceRange: 'Rp50000',
      photoCount: 1,
      hasVideo: false,
    });
    assert.equal(receivedOptions.timeoutMs, 20000);
    assert.match(receivedOptions.additionalInstructions, /enriched_tagline/);
    assert.match(receivedOptions.additionalInstructions, /maksimal 8 kata/);
    assert.match(receivedOptions.additionalInstructions, /2-3 kalimat/);
    assert.match(receivedOptions.additionalInstructions, /5-6 kalimat/);
    assert.match(receivedOptions.additionalInstructions, /operating_hours/);
    assert.match(receivedOptions.additionalInstructions, /photo_captions/);
    assert.match(receivedOptions.additionalInstructions, /3-6 kata/);
    assert.match(receivedOptions.additionalInstructions, /tulis ulang deskripsi mentah/);
    assert.match(receivedOptions.additionalInstructions, /Before -> After/);
    assert.match(receivedOptions.additionalInstructions, /08\.00 - 17\.00 WIB/);
    assert.match(receivedOptions.additionalInstructions, /Rp 35\.000 - Rp 45\.000/);
    assert.equal(sentMessages.length, 1);
    assert.match(sentMessages[0][1], /Sedang merapikan/);
  } finally {
    if (savedKey === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = savedKey;
  }
});

test('uses one concise normalized schedule across Bot schedule aliases', async () => {
  const profile = {
    business_name: 'Bengkel Uji',
    business_type: 'service',
    description: 'benarin motor rusak, ganti oli',
    address: 'Jl. Merdeka',
    operating_hours: 'Senin buka, Rabu buka, Jumat buka sisanya tutup, bukanya setiap jam 9 pagi sampai 9 malam',
    price_range: 'servis ringan mulai 35rb, ganti oli 45 ribuan',
    photo_urls: [],
    video_url: null,
  };
  const schedule = 'Senin, Rabu, Jumat: 09.00 - 21.00 WIB';
  const profileText = {
    description: 'Bengkel Uji melayani perbaikan motor dan ganti oli. Layanan tersedia Senin, Rabu, dan Jumat pukul 09.00 - 21.00 WIB.',
    address: 'Jl. Merdeka',
    location: 'Jl. Merdeka',
    operating_hours: schedule,
    formatted_schedule: 'Buka Senin, Rabu, Jumat; hari lainnya tutup; bukanya setiap jam 9 pagi sampai 9 malam.',
    priceRange: 'Rp 35.000 - Rp 45.000',
    informationSummary: 'Bengkel Uji melayani perbaikan motor. Selain itu, bengkel menerima layanan ganti oli. Jadwal operasionalnya adalah Senin, Rabu, dan Jumat pukul 09.00 sampai 21.00 WIB. Tarif untuk layanan yang disebutkan berada pada kisaran Rp 35.000 - Rp 45.000. Lokasi usaha berada di Jl. Merdeka.',
    photoCaptions: [],
    videoSummary: '',
    tagline: 'Servis motor dan ganti oli',
  };
  const result = await runWithProfileEnricher(async () => ({
    enriched: true,
    profileText,
  }), () => generateProfileEnrichment({ sendMessage: async () => {} }, 123, profile));

  assert.equal(result.operatingHours, schedule);
  assert.equal(result.operating_hours, schedule);
  assert.equal(result.formatted_schedule, schedule);
  assert.doesNotMatch(result.operatingHours, /sisanya tutup|buka setiap jam/i);
  assert.equal(countSentences(result.description), 2);
  assert.ok(result.priceRange.trim().split(/\s+/).length >= 3);
  assert.ok(result.priceRange.trim().split(/\s+/).length <= 6);
  assert.equal(result.priceRange, 'Rp 35.000 - Rp 45.000');
});

test('fills a missing video summary from source profile data before saving partial AI output', async () => {
  const profile = {
    business_name: 'Kedai Uji',
    business_type: 'product',
    description: 'Kopi dan roti',
    address: 'Jl. Merdeka',
    location: '',
    operating_hours: 'Senin-Jumat 09.00-17.00',
    price_range: 'Rp50000',
    photo_urls: ['foto.jpg'],
    video_url: 'https://youtu.be/abcdefg',
  };
  const partialProfileText = {
    description: 'Kedai Uji menyajikan kopi dan roti.',
    address: 'Jl. Merdeka No. 8',
    operatingHours: 'Senin–Jumat · 09.00–17.00',
    informationSummary: 'Kedai Uji melayani pelanggan pada hari kerja dengan kopi dan roti yang tersedia sebagai produk utama. Jam operasional usaha adalah Senin sampai Jumat, pukul 09.00 hingga 17.00 WIB. Harga produk yang tercantum pada profil adalah Rp 50.000. Lokasi usaha berada di Jalan Merdeka, sesuai alamat yang diberikan. Informasi tersebut merangkum produk, jadwal, harga, dan lokasi yang disampaikan untuk profil Kedai Uji.',
    photoCaptions: ['Dokumentasi AI pilihan kopi Kedai Uji.'],
    tagline: 'Temukan kopi favorit Anda.',
    videoSummary: '',
  };
  const result = await runWithProfileEnricher(async () => ({
    enriched: true,
    profileText: partialProfileText,
  }), () => generateProfileEnrichment({ sendMessage: async () => {} }, 123, profile));
  const inserts = [];
  const supabase = {
    from: () => ({
      insert: async ([row]) => {
        inserts.push(row);
        return { error: null };
      },
    }),
  };

  assert.equal(result.description, partialProfileText.description);
  assert.equal(result.operatingHours, partialProfileText.operatingHours);
  assert.equal(result.videoSummary, profile.description);
  assert.deepEqual(result.photoCaptions, partialProfileText.photoCaptions);
  assert.equal(result.informationSummary, partialProfileText.informationSummary);
  assert.equal(countSentences(result.informationSummary), 5);
  assert.ok(result.informationSummary.length > 320);
  await insertBusinessWithEnrichment(supabase, { slug: 'kedai-uji' }, result);
  assert.equal(inserts[0].ai_enriched_profile.description, partialProfileText.description);
  assert.equal(inserts[0].ai_enriched_profile.operatingHours, partialProfileText.operatingHours);
  assert.equal(inserts[0].ai_enriched_profile.priceRange, profile.price_range);
  assert.equal(inserts[0].ai_enriched_profile.address, partialProfileText.address);
  assert.equal(inserts[0].ai_enriched_profile.informationSummary, partialProfileText.informationSummary);
  assert.deepEqual(inserts[0].ai_enriched_profile.photoCaptions, partialProfileText.photoCaptions);
  assert.equal(inserts[0].ai_enriched_profile.tagline, partialProfileText.tagline);
  assert.equal(inserts[0].ai_enriched_profile.videoSummary, profile.description);
});

test('does not save a Bot enrichment when every main field is unchanged source text', async () => {
  const profile = {
    business_name: 'Kedai Uji',
    business_type: 'product',
    description: 'Kopi dan roti',
    address: 'Jl. Merdeka',
    location: '',
    operating_hours: 'Senin-Jumat 09.00-17.00',
    price_range: 'Rp50000',
    photo_urls: [],
    video_url: null,
  };
  const sourceCopy = {
    description: `  ${profile.description.toUpperCase()}!!! `,
    address: profile.address,
    location: profile.address,
    operatingHours: profile.operating_hours,
    priceRange: profile.price_range,
    informationSummary: 'Ringkasan dari profil.',
    photoCaptions: [],
    videoSummary: '',
    tagline: '',
  };
  let inserted;
  const supabase = {
    from: () => ({
      insert: async ([row]) => {
        inserted = row;
        return { error: null };
      },
    }),
  };

  const enrichment = await runWithProfileEnricher(async () => ({
    enriched: true,
    profileText: sourceCopy,
  }), () => generateProfileEnrichment({ sendMessage: async () => {} }, 123, profile));
  await insertBusinessWithEnrichment(supabase, { slug: 'kedai-uji' }, enrichment);

  assert.equal(enrichment, null);
  assert.deepEqual(inserted, { slug: 'kedai-uji' });
});

test('retries profile creation without the optional AI column if migration is absent', async () => {
  const inserts = [];
  const supabase = {
    from: () => ({
      insert: async ([row]) => {
        inserts.push(row);
        return inserts.length === 1
          ? { error: { code: 'PGRST204', message: "Could not find 'ai_enriched_profile'" } }
          : { error: null };
      },
    }),
  };
  const profile = { slug: 'kedai-uji', description: 'Kopi' };
  const aiProfile = { description: 'Deskripsi rapi' };

  await insertBusinessWithEnrichment(supabase, profile, aiProfile);

  assert.deepEqual(inserts, [
    { ...profile, ai_enriched_profile: aiProfile },
    profile,
  ]);
});

test('preserves existing valid enrichment without OpenRouter for media, theme, or contact-only edits', async (t) => {
  const originalProfileText = {
    business_name: 'Kedai Uji',
    business_type: 'product',
    description: 'Kopi dan roti',
    address: 'Jl. Merdeka',
    operating_hours: 'Senin-Jumat 09.00-17.00',
    price_range: 'Rp50000',
  };
  const nonTextChanges = [
    ['photo edit', { photo_urls: ['foto-baru.jpg'] }],
    ['video edit', { video_url: 'https://youtu.be/new-video' }],
    ['theme edit', { theme: 'warm' }],
    ['contact edit', { whatsapp_number: '628987654321' }],
  ];

  for (const [name, changedFields] of nonTextChanges) {
    await t.test(name, async () => {
      let enrichmentCalls = 0;
      const profile = makeEditableProfile(changedFields);
      const { supabase, updates } = (() => {
        const result = createRefreshSupabase(profile);
        return { supabase: result, updates: result.updates };
      })();
      const result = await runWithProfileEnricher(async () => {
        enrichmentCalls += 1;
        throw new Error('OpenRouter must not be called for non-text edits');
      }, () => refreshStoredBusinessEnrichment(
        { sendMessage: async () => {} },
        supabase,
        123,
        123,
        'profile-1',
        originalProfileText,
      ));

      assert.equal(result, 'preserved');
      assert.equal(enrichmentCalls, 0);
      assert.deepEqual(updates, []);
      assert.equal(profile.ai_enriched_profile.description.startsWith('Kedai Uji menyajikan'), true);
    });
  }
});

test('regenerates enrichment when an AI-relevant text field changes', async () => {
  const originalProfileText = {
    business_name: 'Kedai Uji',
    business_type: 'product',
    description: 'Kopi dan roti',
    address: 'Jl. Merdeka',
    operating_hours: 'Senin-Jumat 09.00-17.00',
    price_range: 'Rp50000',
  };
  const profile = makeEditableProfile({
    description: 'Kopi dan roti rumahan dengan pilihan baru',
    ai_enriched_profile: null,
  });
  const { supabase, updates } = (() => {
    const result = createRefreshSupabase(profile);
    return { supabase: result, updates: result.updates };
  })();
  let enrichmentCalls = 0;

  const result = await runWithProfileEnricher(async () => {
    enrichmentCalls += 1;
    return {
      enriched: true,
      profileText: {
        description: 'Kedai Uji menyajikan kopi dan roti rumahan dengan pilihan baru. Pelanggan dapat menikmati sajian yang tersedia.',
        address: 'Jl. Merdeka No. 10',
        operatingHours: 'Senin-Jumat: 09.00 - 17.00 WIB',
        priceRange: 'Mulai Rp 50.000',
        informationSummary: 'Kedai Uji menyajikan kopi dan roti rumahan dengan pilihan baru. Produk tersedia untuk pelanggan. Jam operasional berlangsung pada hari kerja. Kisaran harga mulai Rp 50.000. Lokasi usaha berada di Jl. Merdeka No. 10.',
        photoCaptions: ['Pilihan kopi dan roti Kedai Uji.'],
        videoSummary: '',
        tagline: 'Temukan kopi dan roti pilihan',
      },
    };
  }, () => refreshStoredBusinessEnrichment(
    { sendMessage: async () => {} },
    supabase,
    123,
    123,
    'profile-1',
    originalProfileText,
  ));

  assert.equal(result, 'refreshed');
  assert.equal(enrichmentCalls, 1);
  assert.equal(updates.length, 1);
  assert.match(updates[0].ai_enriched_profile.description, /pilihan baru/);
});
