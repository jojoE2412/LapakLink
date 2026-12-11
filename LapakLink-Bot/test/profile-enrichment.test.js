const assert = require('node:assert/strict');
const test = require('node:test');
const {
  generateProfileEnrichment,
  insertBusinessWithEnrichment,
} = require('../src/services/profile-enrichment');
const { runWithProfileEnricher } = require('../src/services/profile-enrichment-context');

test('enriches Telegram business input with a bounded timeout', async () => {
  const savedKey = process.env.OPENROUTER_API_KEY;
  process.env.OPENROUTER_API_KEY = 'test-key';
  const sentMessages = [];
  const bot = { sendMessage: async (...args) => sentMessages.push(args) };
  let receivedInput;
  let receivedOptions;
  const expected = { description: 'Deskripsi AI', operatingHours: 'Senin–Jumat' };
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
