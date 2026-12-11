import assert from 'node:assert/strict';
import test from 'node:test';
import { getBusinessOpenStatus, hasMeaningfulProfileEnrichment, parseStoredProfileText } from './profile-text.ts';
import { enrichProfileText, enrichProfileTextWithStatus } from './ai-profile-service.ts';

const AI_ENV_KEYS = ['OPENROUTER_API_KEY', 'OPENROUTER_MODEL'];

function saveAiEnvironment() {
  return Object.fromEntries(AI_ENV_KEYS.map((key) => [key, process.env[key]]));
}

function restoreAiEnvironment(saved) {
  for (const key of AI_ENV_KEYS) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
}

function countSentences(value) {
  const withoutNumbers = value
    .replace(/\b\d[\d.,]*\b/g, '')
    .replace(/\b(?:Jl|No|Dr|Prof)\.(?=\s)/gi, '');
  return (withoutNumbers.match(/[.!?](?:\s|$)/g) || []).length;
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

function makeOpenRouterResponse(result, { fenced = false, content, reasoning } = {}) {
  const json = JSON.stringify(result);
  const messageContent = content ?? (fenced ? `Hasil:\n\`\`\`json\n${json}\n\`\`\`\nSelesai.` : json);
  const message = { content: messageContent };
  if (reasoning !== undefined) message.reasoning = reasoning;
  return new Response(JSON.stringify({
    choices: [{
      message,
    }],
  }), { status: 200, headers: { 'content-type': 'application/json' } });
}

function makeAiResult(overrides = {}) {
  return {
    operating_hours: 'Senin, Rabu, Jumat: 09.00 – 21.00 WIB',
    price_range: 'Rp 50.000 – Rp 100.000',
    address: 'Jl. Merdeka No. 10, Bandung',
    description: 'Kedai Uji menyajikan kopi dan roti untuk pelanggan di Bandung. Pengunjung dapat memilih menu yang tersedia dengan harga Rp 50.000 – Rp 100.000.',
    enriched_tagline: 'Kopi dan roti untuk menemani hari.',
    section_summaries: {
      information: 'Kedai Uji menyediakan kopi dan roti untuk pelanggan di Bandung. Usaha ini beroperasi pada Senin, Rabu, dan Jumat pukul 09.00 sampai 21.00 WIB. Produk tersedia dengan kisaran harga Rp 50.000 – Rp 100.000. Lokasi usaha berada di Jl. Merdeka No. 10, Bandung. Kopi dan roti merupakan produk utama yang ditawarkan oleh Kedai Uji.',
      photo_captions: ['Dokumentasi produk Kedai Uji.'],
      video: 'Video profil Kedai Uji.',
    },
    ...overrides,
  };
}

test('returns untouched source fields and makes no API call without an API key', async () => {
  const savedEnvironment = saveAiEnvironment();
  const originalFetch = globalThis.fetch;
  const originalError = console.error;
  const originalWarn = console.warn;
  delete process.env.OPENROUTER_API_KEY;
  let fetchCount = 0;
  globalThis.fetch = async () => {
    fetchCount += 1;
    throw new Error('fetch should not be called');
  };
  console.error = () => {};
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
    const statusResult = await enrichProfileTextWithStatus(input);
    assert.equal(statusResult.enriched, false);
    assert.deepEqual(statusResult.profileText, result);
    assert.equal(fetchCount, 0);
  } finally {
    globalThis.fetch = originalFetch;
    console.error = originalError;
    console.warn = originalWarn;
    restoreAiEnvironment(savedEnvironment);
  }
});

test('uses the requested timeout for a legacy profile enrichment', async () => {
  const savedEnvironment = saveAiEnvironment();
  const originalFetch = globalThis.fetch;
  const originalTimeout = AbortSignal.timeout;
  let requestedTimeout;
  process.env.OPENROUTER_API_KEY = 'test-key';
  process.env.OPENROUTER_MODEL = 'openrouter/legacy-timeout-test';
  AbortSignal.timeout = (milliseconds) => {
    requestedTimeout = milliseconds;
    return originalTimeout(milliseconds);
  };
  globalThis.fetch = async () => makeOpenRouterResponse(makeAiResult());

  try {
    const result = await enrichProfileTextWithStatus(
      makeInput({ businessName: 'Legacy fast profile case' }),
      { timeoutMs: 6000 },
    );
    assert.equal(result.enriched, true);
    assert.equal(requestedTimeout, 6000);
  } finally {
    globalThis.fetch = originalFetch;
    AbortSignal.timeout = originalTimeout;
    restoreAiEnvironment(savedEnvironment);
  }
});

test('uses OpenRouter JSON output and caches an identical profile request', async () => {
  const savedEnvironment = saveAiEnvironment();
  const originalFetch = globalThis.fetch;
  const originalTimeout = AbortSignal.timeout;
  const requestRecords = [];
  const requestedTimeouts = [];
  process.env.OPENROUTER_API_KEY = 'test-key';
  process.env.OPENROUTER_MODEL = 'openrouter/test-model';
  AbortSignal.timeout = (milliseconds) => {
    requestedTimeouts.push(milliseconds);
    return originalTimeout(milliseconds);
  };
  globalThis.fetch = async (url, options) => {
    requestRecords.push({ url: String(url), options });
    return makeOpenRouterResponse(
      makeAiResult({
        enriched_description: 'Kedai Uji menyajikan kopi dan roti {menu pilihan} di Bandung. Pengunjung dapat menghubungi usaha untuk informasi lebih lanjut.',
      }),
      { fenced: true },
    );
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
    const promptData = JSON.parse(requestBody.messages[1].content);

    assert.equal(requestRecords.length, 1);
    assert.equal(url, 'https://openrouter.ai/api/v1/chat/completions');
    assert.equal(options.headers.Authorization, 'Bearer test-key');
    assert.equal(options.headers['Content-Type'], 'application/json');
    assert.equal(options.headers['HTTP-Referer'], 'https://lapak-link.vercel.app');
    assert.equal(options.headers['X-Title'], 'LapakLink');
    assert.equal(requestBody.model, 'openrouter/test-model');
    assert.equal(Object.hasOwn(requestBody, 'response_format'), false);
    assert.equal(requestBody.temperature, 0.3);
    assert.equal(requestBody.max_tokens, 2048);
    assert.deepEqual(requestBody.reasoning, { effort: 'none' });
    assert.deepEqual(requestedTimeouts, [20000]);
    assert.equal(requestBody.messages[0].role, 'system');
    assert.match(requestBody.messages[0].content, /objek JSON valid/);
    assert.match(requestBody.messages[0].content, /enriched_tagline/);
    assert.match(requestBody.messages[0].content, /maksimal 8 kata/);
    assert.match(requestBody.messages[0].content, /2-3 kalimat lengkap/);
    assert.match(requestBody.messages[0].content, /Kalimat pertama menyebut nama usaha/);
    assert.match(requestBody.messages[0].content, /Kalimat berikutnya merangkum detail pendukung/);
    assert.match(requestBody.messages[0].content, /5-6 kalimat lengkap/);
    assert.match(requestBody.messages[0].content, /halaman informasi/);
    assert.match(requestBody.messages[0].content, /operating_hours/);
    assert.match(requestBody.messages[0].content, /maksimal 3-6 kata/);
    assert.match(requestBody.messages[0].content, /Senin, Rabu, Jumat: 09\.00/);
    assert.match(requestBody.messages[0].content, /sisanya tutup/);
    assert.match(requestBody.messages[0].content, /photo_captions/);
    assert.match(requestBody.messages[0].content, /Before -> After/);
    assert.match(requestBody.messages[0].content, /benarin motor rusak, ganti oli, tambal ban/);
    assert.match(requestBody.messages[0].content, /biaya servis ringan mulai Rp 35\.000/);
    assert.match(requestBody.messages[0].content, /Rp 35\.000 – Rp 45\.000/);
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
    assert.equal(first.operatingHours, 'Senin, Rabu, Jumat: 09.00 – 21.00 WIB');
    assert.equal(first.priceRange, 'Rp 50.000 – Rp 100.000');
    assert.equal(first.address, 'Jl. Merdeka No. 10, Bandung');
    assert.equal(first.description, 'Kedai Uji menyajikan kopi dan roti {menu pilihan} di Bandung. Pengunjung dapat menghubungi usaha untuk informasi lebih lanjut.');
    assert.ok(countSentences(first.description) >= 2 && countSentences(first.description) <= 3);
    assert.ok(first.priceRange.trim().split(/\s+/).length >= 3);
    assert.ok(first.priceRange.trim().split(/\s+/).length <= 6);
    assert.equal(first.tagline, 'Kopi dan roti untuk menemani hari.');
    assert.equal(first.informationSummary, makeAiResult().section_summaries.information);
    assert.ok(countSentences(first.informationSummary) >= 5 && countSentences(first.informationSummary) <= 6);
    assert.ok(first.informationSummary.length > 320);
    assert.deepEqual(first.photoCaptions, ['Dokumentasi produk Kedai Uji.']);
    assert.equal(first.videoSummary, 'Video profil Kedai Uji.');
    const updatePayload = { ai_enriched_profile: first };
    assert.equal(updatePayload.ai_enriched_profile.description, first.description);
    assert.equal(updatePayload.ai_enriched_profile.operatingHours, 'Senin, Rabu, Jumat: 09.00 – 21.00 WIB');
    assert.equal(updatePayload.ai_enriched_profile.priceRange, 'Rp 50.000 – Rp 100.000');
    assert.deepEqual(second, first);
  } finally {
    globalThis.fetch = originalFetch;
    AbortSignal.timeout = originalTimeout;
    restoreAiEnvironment(savedEnvironment);
  }
});

test('parses JSON from reasoning when OpenRouter content is empty', async () => {
  const savedEnvironment = saveAiEnvironment();
  const originalFetch = globalThis.fetch;
  process.env.OPENROUTER_API_KEY = 'test-key';
  process.env.OPENROUTER_MODEL = 'openrouter/reasoning-fallback-test';
  globalThis.fetch = async () => makeOpenRouterResponse(makeAiResult(), {
    content: '',
    reasoning: 'Final output:\n```json\n' + JSON.stringify(makeAiResult()) + '\n```',
  });

  try {
    const result = await enrichProfileTextWithStatus(
      makeInput({ businessName: 'OpenRouter reasoning fallback case' }),
    );
    assert.equal(result.enriched, true);
    assert.equal(result.profileText.operatingHours, 'Senin, Rabu, Jumat: 09.00 – 21.00 WIB');
  } finally {
    globalThis.fetch = originalFetch;
    restoreAiEnvironment(savedEnvironment);
  }
});

test('accepts equivalent operating_hours and formatted_schedule aliases without verbose fallback', async () => {
  const savedEnvironment = saveAiEnvironment();
  const originalFetch = globalThis.fetch;
  const originalError = console.error;
  const errors = [];
  process.env.OPENROUTER_API_KEY = 'test-key';
  process.env.OPENROUTER_MODEL = 'openrouter/schedule-alias-test';
  globalThis.fetch = async (_url, options) => {
    const request = JSON.parse(options.body);
    if (request.messages[1].content.toLowerCase().includes('legacy schedule alias')) {
      const { operating_hours: _operatingHours, ...legacyResult } = makeAiResult();
      return makeOpenRouterResponse({
        ...legacyResult,
        formatted_schedule: 'Senin–Sabtu: 08.00 – 17.00 WIB',
      });
    }
    return makeOpenRouterResponse(makeAiResult({
      operating_hours: 'Senin, Rabu, Jumat: 09.00 – 21.00 WIB',
      formatted_schedule: 'Buka Senin, Rabu, Jumat; sisanya tutup; bukanya setiap jam 9 pagi sampai 9 malam.',
    }));
  };
  console.error = (message) => errors.push(String(message));

  try {
    const canonical = await enrichProfileTextWithStatus(makeInput({ businessName: 'Canonical schedule alias' }));
    const legacy = await enrichProfileTextWithStatus(makeInput({ businessName: 'Legacy schedule alias' }));

    assert.equal(canonical.enriched, true);
    assert.equal(canonical.profileText.operatingHours, 'Senin, Rabu, Jumat: 09.00 – 21.00 WIB');
    assert.equal(legacy.enriched, true);
    assert.equal(legacy.profileText.operatingHours, 'Senin–Sabtu: 08.00 – 17.00 WIB');
    assert.doesNotMatch(canonical.profileText.operatingHours, /sisanya tutup|buka setiap jam/i);
    assert.equal(errors.some((message) => /omitted or invalid fields.*(?:operating_hours|formatted_schedule)/i.test(message)), false);
  } finally {
    globalThis.fetch = originalFetch;
    console.error = originalError;
    restoreAiEnvironment(savedEnvironment);
  }
});

test('uses the default OpenRouter model when no model is configured', async () => {
  const savedEnvironment = saveAiEnvironment();
  const originalFetch = globalThis.fetch;
  delete process.env.OPENROUTER_MODEL;
  process.env.OPENROUTER_API_KEY = 'test-key';
  globalThis.fetch = async (_url, options) => {
    const body = JSON.parse(options.body);
    assert.equal(body.model, 'openrouter/free');
    return makeOpenRouterResponse(makeAiResult());
  };

  try {
    await enrichProfileText(makeInput({ businessName: 'OpenRouter default model case' }));
  } finally {
    globalThis.fetch = originalFetch;
    restoreAiEnvironment(savedEnvironment);
  }
});

test('returns source fields and logs when OpenRouter fails', async () => {
  const savedEnvironment = saveAiEnvironment();
  const originalFetch = globalThis.fetch;
  const originalError = console.error;
  const loggedErrors = [];
  let fetchCount = 0;
  process.env.OPENROUTER_API_KEY = 'test-key';
  process.env.OPENROUTER_MODEL = 'openrouter/failure-test';
  globalThis.fetch = async () => {
    fetchCount += 1;
    return new Response('{"error":{"message":"model rejected unsupported response option; credential=test-key"}}', { status: 400 });
  };
  console.error = (message) => loggedErrors.push(String(message));
  const input = makeInput({ businessName: 'OpenRouter failure case' });

  try {
    const result = await enrichProfileText(input);
    await enrichProfileText(input);
    assert.equal(result.description, input.description);
    assert.equal(result.operatingHours, input.operatingHours);
    assert.equal(result.priceRange, input.priceRange);
    assert.equal(result.address, input.address);
    assert.equal(result.informationSummary, '');
    assert.ok(loggedErrors.some((message) =>
      message.includes('model "openrouter/failure-test"') &&
      message.includes('HTTP 400') &&
      message.includes('model rejected unsupported response option'),
    ));
    assert.ok(loggedErrors.every((message) => !message.includes('test-key')));
    assert.equal(fetchCount, 1);
  } finally {
    globalThis.fetch = originalFetch;
    console.error = originalError;
    restoreAiEnvironment(savedEnvironment);
  }
});

test('logs the OpenRouter model and timeout cause on abort', async () => {
  const savedEnvironment = saveAiEnvironment();
  const originalFetch = globalThis.fetch;
  const originalError = console.error;
  const loggedErrors = [];
  process.env.OPENROUTER_API_KEY = 'test-key';
  process.env.OPENROUTER_MODEL = 'openrouter/timeout-test';
  globalThis.fetch = async () => {
    throw new DOMException('The operation was aborted due to timeout', 'TimeoutError');
  };
  console.error = (message) => loggedErrors.push(String(message));
  const input = makeInput({ businessName: 'OpenRouter timeout case' });

  try {
    const result = await enrichProfileText(input);
    assert.equal(result.description, input.description);
    assert.ok(loggedErrors.some((message) =>
      message.includes('model "openrouter/timeout-test"') &&
      message.includes('TimeoutError') &&
      message.includes('operation was aborted due to timeout'),
    ));
  } finally {
    globalThis.fetch = originalFetch;
    console.error = originalError;
    restoreAiEnvironment(savedEnvironment);
  }
});

test('uses source values for individual fields omitted by OpenRouter', async () => {
  const savedEnvironment = saveAiEnvironment();
  const originalFetch = globalThis.fetch;
  const originalError = console.error;
  const errors = [];
  process.env.OPENROUTER_API_KEY = 'test-key';
  process.env.OPENROUTER_MODEL = 'openrouter/partial-test';
  globalThis.fetch = async () => makeOpenRouterResponse({
    formatted_schedule: 'Senin–Jumat · 09.00–17.00',
    section_summaries: { information: '', photo_captions: [null], video: null },
  });
  console.error = (message) => errors.push(String(message));
  const input = makeInput({ businessName: 'OpenRouter partial response case' });

  try {
    const result = await enrichProfileTextWithStatus(input);
    assert.equal(result.enriched, true);
    assert.equal(result.profileText.operatingHours, 'Senin–Jumat · 09.00–17.00');
    assert.equal(result.profileText.priceRange, input.priceRange);
    assert.equal(result.profileText.address, input.address);
    assert.equal(result.profileText.description, input.description);
    assert.equal(result.profileText.informationSummary.includes(input.description), true);
    assert.equal(result.profileText.photoCaptions[0], input.description);
    assert.equal(result.profileText.videoSummary, input.description);
    assert.ok(parseStoredProfileText(result.profileText));
    assert.ok(errors.some((message) => message.includes('formatted_price')));
    assert.ok(errors.some((message) => message.includes('section_summaries.photo_captions')));
    assert.ok(errors.some((message) => message.includes('section_summaries.video')));
  } finally {
    globalThis.fetch = originalFetch;
    console.error = originalError;
    restoreAiEnvironment(savedEnvironment);
  }
});

test('does not mark an unchanged source copy as successful enrichment', async () => {
  const savedEnvironment = saveAiEnvironment();
  const originalFetch = globalThis.fetch;
  const originalWarn = console.warn;
  const originalError = console.error;
  const warnings = [];
  const errors = [];
  process.env.OPENROUTER_API_KEY = 'test-key';
  process.env.OPENROUTER_MODEL = 'openrouter/unchanged-output-test';
  const input = makeInput();
  globalThis.fetch = async () => makeOpenRouterResponse({
    formatted_schedule: input.operatingHours,
    formatted_price: input.priceRange,
    formatted_address: input.address,
    enriched_description: `  ${input.description.toUpperCase()}!!! `,
    section_summaries: {
      information: 'Ringkasan dari profil.',
      photo_captions: ['Foto usaha.'],
      video: 'Video profil.',
    },
  });
  console.warn = (message) => warnings.push(String(message));
  console.error = (message) => errors.push(String(message));

  try {
    const result = await enrichProfileTextWithStatus(input);
    assert.equal(result.enriched, false);
    assert.deepEqual(result.profileText, {
      description: input.description,
      address: input.address,
      location: input.location,
      operatingHours: input.operatingHours,
      priceRange: input.priceRange,
      informationSummary: '',
      photoCaptions: [],
      videoSummary: '',
      tagline: '',
    });
    assert.ok(warnings.some((message) => message.includes('fallback-only')));
    assert.ok(errors.some((message) => message.includes('all primary fields were unchanged')));
  } finally {
    globalThis.fetch = originalFetch;
    console.warn = originalWarn;
    console.error = originalError;
    restoreAiEnvironment(savedEnvironment);
  }
});

test('accepts camelCase OpenRouter keys and normalizes them into stored profile fields', async () => {
  const savedEnvironment = saveAiEnvironment();
  const originalFetch = globalThis.fetch;
  process.env.OPENROUTER_API_KEY = 'test-key';
  process.env.OPENROUTER_MODEL = 'openrouter/camel-case-keys-test';
  globalThis.fetch = async () => makeOpenRouterResponse({
    operatingHours: 'Senin–Jumat: 09.00 – 17.00 WIB',
    priceRange: 'Rp 50.000 – Rp 100.000',
    address: 'Jl. Merdeka No. 10, Bandung',
    description: 'Kedai Uji menyajikan kopi dan roti pilihan. Pelanggan dapat mengunjungi lokasi di Bandung.',
    sectionSummaries: {
      informationSummary: 'Kedai Uji menyediakan kopi dan roti untuk pelanggan. Usaha ini beroperasi pada jadwal yang tercantum di profil. Produk tersedia dengan kisaran harga yang tercantum di profil. Lokasi usaha berada di Bandung. Kopi dan roti merupakan produk utama yang ditawarkan Kedai Uji.',
      photoCaptions: ['Pilihan kopi dan roti Kedai Uji.'],
      videoSummary: 'Kenali Kedai Uji dan produknya.',
    },
  });

  try {
    const result = await enrichProfileTextWithStatus(makeInput());
    assert.equal(result.enriched, true);
    assert.equal(result.profileText.operatingHours, 'Senin–Jumat: 09.00 – 17.00 WIB');
    assert.equal(result.profileText.priceRange, 'Rp 50.000 – Rp 100.000');
    assert.equal(result.profileText.address, 'Jl. Merdeka No. 10, Bandung');
    assert.equal(result.profileText.description, 'Kedai Uji menyajikan kopi dan roti pilihan. Pelanggan dapat mengunjungi lokasi di Bandung.');
    assert.equal(result.profileText.videoSummary, 'Kenali Kedai Uji dan produknya.');
  } finally {
    globalThis.fetch = originalFetch;
    restoreAiEnvironment(savedEnvironment);
  }
});

test('reprocesses when any profile field or the OpenRouter model changes', async () => {
  const savedEnvironment = saveAiEnvironment();
  const originalFetch = globalThis.fetch;
  let fetchCount = 0;
  process.env.OPENROUTER_API_KEY = 'test-key';
  process.env.OPENROUTER_MODEL = 'openrouter/cache-model-a';
  globalThis.fetch = async () => {
    fetchCount += 1;
    return makeOpenRouterResponse(makeAiResult());
  };
  const input = makeInput({ businessName: 'OpenRouter cache invalidation case' });
  const changedProfiles = [
    { businessName: 'Updated business name' },
    { businessType: 'service' },
    { operatingHours: 'Selasa-Minggu 10.00-18.00' },
    { priceRange: 'Rp 75000' },
    { address: 'Jl. Baru No. 8, Bandung' },
    { description: 'Deskripsi profil yang diperbarui' },
    { location: 'Surabaya' },
    { photoCount: 3 },
    { hasVideo: false },
  ];

  try {
    await enrichProfileText(input);
    for (const change of changedProfiles) {
      await enrichProfileText({ ...input, ...change });
    }
    assert.equal(fetchCount, changedProfiles.length + 1);

    process.env.OPENROUTER_MODEL = 'openrouter/cache-model-b';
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

test('parses saved AI profile JSON and rejects incomplete stored results', () => {
  const stored = {
    description: 'Deskripsi AI',
    address: 'Alamat AI',
    operatingHours: 'Senin–Jumat · 09.00–17.00',
    priceRange: 'Mulai Rp 50.000',
    photoCaptions: ['Caption'],
  };
  assert.deepEqual(parseStoredProfileText(stored), {
    description: 'Deskripsi AI',
    address: 'Alamat AI',
    location: 'Alamat AI',
    operatingHours: 'Senin–Jumat · 09.00–17.00',
    priceRange: 'Mulai Rp 50.000',
    informationSummary: '',
    photoCaptions: ['Caption'],
    videoSummary: '',
    tagline: '',
  });
  assert.equal(parseStoredProfileText({ ...stored, priceRange: undefined }), null);
});

test('parses canonical stored AI schema for profile rendering', () => {
  const stored = {
    enriched_tagline: 'Kopi dan roti untuk menemani hari',
    description: 'Kedai Uji menyajikan kopi dan roti. Nikmati pilihan yang tersedia di Bandung.',
    address: 'Jl. Merdeka No. 10, Bandung',
    operating_hours: 'Setiap Hari, 08.00 - 17.00 WIB',
    price_range: 'Mulai Rp 15.000',
    section_summaries: {
      information: 'Kedai Uji menyediakan kopi dan roti untuk pelanggan. Usaha ini buka setiap hari dari pukul 08.00 sampai 17.00 WIB. Produk tersedia dengan harga mulai Rp 15.000. Lokasi usaha berada di Jl. Merdeka No. 10, Bandung. Kopi dan roti merupakan produk utama yang ditawarkan Kedai Uji.',
      photo_captions: ['Pilihan kopi Kedai Uji.'],
      video: 'Kenali Kedai Uji dan pilihan kopinya.',
    },
  };
  const input = makeInput();
  const profileText = parseStoredProfileText(stored);

  assert.deepEqual(profileText, {
    description: stored.description,
    address: stored.address,
    location: stored.address,
    operatingHours: stored.operating_hours,
    priceRange: stored.price_range,
    informationSummary: stored.section_summaries.information,
    photoCaptions: stored.section_summaries.photo_captions,
    videoSummary: stored.section_summaries.video,
    tagline: stored.enriched_tagline,
  });
  assert.equal(hasMeaningfulProfileEnrichment(profileText, input), true);
});

test('rejects stored enrichment that only repeats original primary profile fields', () => {
  const input = makeInput();
  const repeated = {
    description: `  ${input.description.toUpperCase()}!!! `,
    address: input.address,
    location: input.location,
    operatingHours: input.operatingHours,
    priceRange: input.priceRange,
    informationSummary: 'Ringkasan baru saja.',
    photoCaptions: ['Caption yang tidak mengubah data utama.'],
    videoSummary: 'Ringkasan video baru.',
    tagline: 'Tagline baru.',
  };
  const changed = { ...repeated, operatingHours: 'Senin–Jumat · 09.00–17.00' };

  assert.equal(hasMeaningfulProfileEnrichment(repeated, input), false);
  assert.equal(hasMeaningfulProfileEnrichment(changed, input), true);
});
