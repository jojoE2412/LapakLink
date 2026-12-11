const assert = require('node:assert/strict');
const test = require('node:test');
const {
  generateProfileEnrichment,
  insertBusinessWithEnrichment,
  safeDiagnosticReason,
} = require('../src/services/profile-enrichment');
const { runWithProfileEnricher } = require('../src/services/profile-enrichment-context');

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
    description: 'Deskripsi AI',
    address: 'Jl. Merdeka',
    location: 'Jl. Merdeka',
    operatingHours: 'Senin–Jumat',
    priceRange: 'Rp50000',
    informationSummary: 'Kopi dan roti · Jam operasional: Senin-Jumat 09.00-17.00 · Kisaran harga: Rp50000 · Lokasi: Jl. Merdeka',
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
    assert.deepEqual(receivedOptions, { timeoutMs: 20000 });
    assert.equal(sentMessages.length, 1);
    assert.match(sentMessages[0][1], /Sedang merapikan/);
  } finally {
    if (savedKey === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = savedKey;
  }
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
    operatingHours: 'Senin–Jumat · 09.00–17.00',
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
  assert.equal(result.photoCaptions[0], profile.description);
  assert.match(result.informationSummary, /Kisaran harga: Rp50000/);
  await insertBusinessWithEnrichment(supabase, { slug: 'kedai-uji' }, result);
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
    description: profile.description,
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
