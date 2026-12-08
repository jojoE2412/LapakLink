import assert from 'node:assert/strict';
import test from 'node:test';
import { getBusinessOpenStatus } from './profile-text.ts';
import { enrichProfileText } from './ai-profile-service.ts';

const AI_ENV_KEYS = ['GEMINI_API_KEY', 'GEMINI_MODEL'];

function saveAiEnvironment() {
  return Object.fromEntries(AI_ENV_KEYS.map((key) => [key, process.env[key]]));
}

function restoreAiEnvironment(saved) {
  for (const key of AI_ENV_KEYS) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
}

function makeInput(overrides = {}) {
  return {
    businessName: 'Kedai Uji',
    businessType: 'product',
    description: 'Kopi dan roti',
    address: 'Jl. Merdeka   No. 10, Bandung',
    location: 'Bandung',
    operatingHours: "Senin buka, Rabu buka, jum'at buka sisanya tutup, jam 9 pagi sampai 9 malam",
    priceRange: 'Mulai Rp50000 - Rp100000',
    photoCount: 1,
    hasVideo: true,
    ...overrides,
  };
}

function makeGeminiResponse(result) {
  return new Response(JSON.stringify({
    candidates: [{
      content: {
        parts: [{ text: JSON.stringify(result) }],
      },
    }],
  }), { status: 200, headers: { 'content-type': 'application/json' } });
}

function makeAiResult(overrides = {}) {
  return {
    formatted_schedule: 'Senin, Rabu, Jumat · 09.00–21.00 · Hari lainnya tutup',
    formatted_price: 'Rp 50.000–Rp 100.000',
    formatted_address: 'Jl. Merdeka No. 10, Bandung',
    enriched_description: 'Kedai Uji menyediakan kopi dan roti untuk pelanggan di Bandung.',
    enriched_tagline: 'Kopi dan roti untuk menemani hari.',
    section_summaries: {
      information: 'Buka Senin, Rabu, dan Jumat; kisaran harga Rp 50.000–Rp 100.000.',
      photo_captions: ['Dokumentasi produk Kedai Uji.'],
      video: 'Video profil Kedai Uji.',
    },
    ...overrides,
  };
}

test('returns untouched source fields and makes no API call without a key', async () => {
  const savedEnvironment = saveAiEnvironment();
  const originalFetch = globalThis.fetch;
  const originalWarn = console.warn;
  delete process.env.GEMINI_API_KEY;
  let fetchCount = 0;
  globalThis.fetch = async () => {
    fetchCount += 1;
    throw new Error('fetch should not be called');
  };
  console.warn = () => {};
  const input = makeInput({ businessName: 'No key case' });

  try {
    const result = await enrichProfileText(input);
    assert.equal(result.description, input.description);
    assert.equal(result.operatingHours, input.operatingHours);
    assert.equal(result.priceRange, input.priceRange);
    assert.equal(result.address, input.address);
    assert.equal(result.informationSummary, '');
    assert.equal(result.photoCaptions.length, 0);
    assert.equal(result.videoSummary, '');
    assert.equal(fetchCount, 0);
  } finally {
    globalThis.fetch = originalFetch;
    console.warn = originalWarn;
    restoreAiEnvironment(savedEnvironment);
  }
});

test('uses Gemini JSON output and caches an identical profile request', async () => {
  const savedEnvironment = saveAiEnvironment();
  const originalFetch = globalThis.fetch;
  const requestRecords = [];
  process.env.GEMINI_API_KEY = 'test-key';
  process.env.GEMINI_MODEL = 'gemini-test-model';
  globalThis.fetch = async (url, options) => {
    requestRecords.push({ url: String(url), options });
    return makeGeminiResponse(makeAiResult());
  };
  const input = makeInput({
    businessName: 'Kedai Uji',
    description: 'Kopi dan roti 081234567890',
    operatingHours: 'Senin-Sabtu 09.00-17.00',
  });

  try {
    const first = await enrichProfileText(input);
    const second = await enrichProfileText(input);
    const [{ url, options }] = requestRecords;
    const requestBody = JSON.parse(options.body);
    const promptData = JSON.parse(requestBody.contents[0].parts[0].text);

    assert.equal(requestRecords.length, 1);
    assert.match(url, /generativelanguage\.googleapis\.com\/v1beta\/models\/gemini-test-model:generateContent/);
    assert.equal(options.headers['x-goog-api-key'], 'test-key');
    assert.equal(new URL(url).search, '');
    assert.equal(requestBody.generationConfig.responseMimeType, 'application/json');
    assert.ok(requestBody.generationConfig.responseSchema.required.includes('formatted_schedule'));
    assert.ok(requestBody.generationConfig.responseSchema.required.includes('enriched_description'));
    assert.deepEqual(promptData, {
      business_name: input.businessName,
      business_type: input.businessType,
      description: 'Kopi dan roti',
      schedule: 'Senin-Sabtu 09.00-17.00',
      price: input.priceRange,
      address: input.address,
      service_area: input.location,
      photo_count: 1,
      has_video: true,
    });
    assert.equal(first.operatingHours, 'Senin, Rabu, Jumat · 09.00–21.00 · Hari lainnya tutup');
    assert.equal(first.priceRange, 'Rp 50.000–Rp 100.000');
    assert.equal(first.address, 'Jl. Merdeka No. 10, Bandung');
    assert.equal(first.description, 'Kedai Uji menyediakan kopi dan roti untuk pelanggan di Bandung.');
    assert.equal(first.tagline, 'Kopi dan roti untuk menemani hari.');
    assert.deepEqual(second, first);
  } finally {
    globalThis.fetch = originalFetch;
    restoreAiEnvironment(savedEnvironment);
  }
});

test('returns source fields and logs when Gemini fails', async () => {
  const savedEnvironment = saveAiEnvironment();
  const originalFetch = globalThis.fetch;
  const originalError = console.error;
  let loggedError = false;
  let fetchCount = 0;
  process.env.GEMINI_API_KEY = 'test-key';
  process.env.GEMINI_MODEL = 'gemini-test-model';
  globalThis.fetch = async () => {
    fetchCount += 1;
    return new Response('unavailable', { status: 503 });
  };
  console.error = () => {
    loggedError = true;
  };
  const input = makeInput({ businessName: 'Gemini failure case' });

  try {
    const result = await enrichProfileText(input);
    await enrichProfileText(input);
    assert.equal(result.description, input.description);
    assert.equal(result.operatingHours, input.operatingHours);
    assert.equal(result.priceRange, input.priceRange);
    assert.equal(result.address, input.address);
    assert.equal(result.informationSummary, '');
    assert.equal(loggedError, true);
    assert.equal(fetchCount, 1);
  } finally {
    globalThis.fetch = originalFetch;
    console.error = originalError;
    restoreAiEnvironment(savedEnvironment);
  }
});

test('uses source values for individual fields omitted by Gemini', async () => {
  const savedEnvironment = saveAiEnvironment();
  const originalFetch = globalThis.fetch;
  const originalError = console.error;
  const errors = [];
  process.env.GEMINI_API_KEY = 'test-key';
  process.env.GEMINI_MODEL = 'gemini-partial-model';
  globalThis.fetch = async () => makeGeminiResponse({
    formatted_schedule: 'Senin–Jumat · 09.00–17.00',
    section_summaries: { information: '', photo_captions: [], video: '' },
  });
  console.error = (message) => errors.push(String(message));
  const input = makeInput({ businessName: 'Gemini partial response case' });

  try {
    const result = await enrichProfileText(input);
    assert.equal(result.operatingHours, 'Senin–Jumat · 09.00–17.00');
    assert.equal(result.priceRange, input.priceRange);
    assert.equal(result.address, input.address);
    assert.equal(result.description, input.description);
    assert.ok(errors.some((message) => message.includes('formatted_price')));
  } finally {
    globalThis.fetch = originalFetch;
    console.error = originalError;
    restoreAiEnvironment(savedEnvironment);
  }
});

test('reprocesses when any profile field or the Gemini model changes', async () => {
  const savedEnvironment = saveAiEnvironment();
  const originalFetch = globalThis.fetch;
  let fetchCount = 0;
  process.env.GEMINI_API_KEY = 'test-key';
  process.env.GEMINI_MODEL = 'gemini-cache-model-a';
  globalThis.fetch = async () => {
    fetchCount += 1;
    return makeGeminiResponse(makeAiResult());
  };
  const input = makeInput({ businessName: 'Gemini cache invalidation case' });
  const changedProfiles = [
    { businessName: 'Updated business name' },
    { businessType: 'service' },
    { operatingHours: 'Selasa-Minggu 10.00-18.00' },
    { priceRange: 'Rp 75000' },
    { address: 'Jl. Baru No. 8, Bandung' },
    { description: 'Deskripsi profil yang diperbarui' },
  ];

  try {
    await enrichProfileText(input);
    for (const change of changedProfiles) {
      await enrichProfileText({ ...input, ...change });
    }
    assert.equal(fetchCount, changedProfiles.length + 1);

    process.env.GEMINI_MODEL = 'gemini-cache-model-b';
    await enrichProfileText(input);
    assert.equal(fetchCount, changedProfiles.length + 2);
  } finally {
    globalThis.fetch = originalFetch;
    restoreAiEnvironment(savedEnvironment);
  }
});

test('uses AI-formatted schedule text to determine current operating status', () => {
  const schedule = 'Senin–Jumat · 09.00–17.00 · Sabtu, Minggu tutup';
  assert.equal(getBusinessOpenStatus(schedule, new Date('2026-12-07T04:00:00Z')), true);
  assert.equal(getBusinessOpenStatus(schedule, new Date('2026-12-06T04:00:00Z')), false);
  assert.equal(getBusinessOpenStatus('Hubungi pemilik untuk jadwal', new Date()), null);
});
