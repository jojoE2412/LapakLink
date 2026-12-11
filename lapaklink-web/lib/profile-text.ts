export interface ProfileTextInput {
  businessName: string;
  businessType: string;
  description: string;
  address: string;
  location: string;
  operatingHours: string;
  priceRange: string;
  photoCount: number;
  hasVideo: boolean;
}

export interface ProfileTextEnrichment {
  description: string;
  address: string;
  location: string;
  operatingHours: string;
  priceRange: string;
  informationSummary: string;
  photoCaptions: string[];
  videoSummary: string;
  tagline: string;
}

export function hasMeaningfulProfileEnrichment(
  profile: ProfileTextEnrichment,
  input: ProfileTextInput,
): boolean {
  const normalize = (value: string, field: string) => {
    const normalized = value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('id-ID');
    return field === 'description'
      ? normalized.replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
      : normalized;
  };
  const candidates: Array<[string, string, string, boolean]> = [
    ['description', profile.description, input.description, true],
    ['address', profile.address, input.address || input.location, false],
    ['operatingHours', profile.operatingHours, input.operatingHours, false],
    ['priceRange', profile.priceRange, input.priceRange, false],
  ];

  return candidates.some(([field, generated, source, allowEmptySource]) =>
    generated.trim().length > 0 &&
    (allowEmptySource || source.trim().length > 0) &&
    normalize(generated, field) !== normalize(source, field),
  );
}

export function parseStoredProfileText(value: unknown): ProfileTextEnrichment | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const profile = value as Record<string, unknown>;
  const summariesValue = profile.section_summaries ?? profile.sectionSummaries;
  const summaries = typeof summariesValue === 'object' && summariesValue !== null && !Array.isArray(summariesValue)
    ? summariesValue as Record<string, unknown>
    : {};
  const description = [profile.description, profile.enriched_description]
    .find((field): field is string => typeof field === 'string');
  const address = [profile.address, profile.formatted_address]
    .find((field): field is string => typeof field === 'string');
  const operatingHours = [profile.operatingHours, profile.operating_hours, profile.formatted_schedule]
    .find((field): field is string => typeof field === 'string');
  const priceRange = [profile.priceRange, profile.price_range, profile.formatted_price]
    .find((field): field is string => typeof field === 'string');
  if (
    description === undefined ||
    address === undefined ||
    operatingHours === undefined ||
    priceRange === undefined
  ) {
    return null;
  }

  const photoCaptionsValue = profile.photoCaptions ?? profile.photo_captions ?? summaries.photo_captions ?? summaries.photoCaptions;
  const photoCaptions = Array.isArray(photoCaptionsValue)
    ? photoCaptionsValue.filter((caption): caption is string => typeof caption === 'string')
    : [];
  const informationSummary = [profile.informationSummary, summaries.information, summaries.informationSummary]
    .find((field): field is string => typeof field === 'string');
  const videoSummary = [profile.videoSummary, summaries.video, summaries.videoSummary]
    .find((field): field is string => typeof field === 'string');
  const tagline = [profile.tagline, profile.enriched_tagline]
    .find((field): field is string => typeof field === 'string');
  return {
    description,
    address,
    location: typeof profile.location === 'string' ? profile.location : address,
    operatingHours,
    priceRange,
    informationSummary: informationSummary ?? '',
    photoCaptions,
    videoSummary: videoSummary ?? '',
    tagline: tagline ?? '',
  };
}

const DAYS = ['senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu', 'minggu'] as const;
const DAY_INDEX: Record<(typeof DAYS)[number], number> = {
  senin: 1,
  selasa: 2,
  rabu: 3,
  kamis: 4,
  jumat: 5,
  sabtu: 6,
  minggu: 0,
};
const DAY_PATTERN = '(minggu|senin|selasa|rabu|kamis|jumat|sabtu)';
const TIME_PATTERN = /\b(\d{1,2})(?:[.:](\d{2}))?\s*(pagi|siang|sore|malam|mlm|am|pm)?\b/gi;

function dayIndex(day: string): number {
  return DAY_INDEX[day as keyof typeof DAY_INDEX];
}

function expandDayRange(start: string, end: string): string[] {
  const order = ['minggu', ...DAYS.slice(0, 6)];
  const startIndex = dayIndex(start);
  const endIndex = dayIndex(end);
  const result: string[] = [];
  let index = startIndex;
  while (true) {
    const day = order[index];
    if (day) result.push(day);
    if (index === endIndex) return result;
    index = (index + 1) % order.length;
  }
}

function findClosedDays(schedule: string): Set<string> {
  const closed = new Set<string>();
  for (const day of DAYS) {
    if (
      new RegExp(`\\b(?:tutup|libur)\\s+(?:hari\\s+)?${day}\\b`, 'i').test(schedule) ||
      new RegExp(`\\b${day}\\b\\s*(?:saja\\s*)?(?:tutup|libur)\\b`, 'i').test(schedule)
    ) {
      closed.add(day);
    }
  }
  return closed;
}

function getTimeRange(schedule: string): { start: number; end: number } | null {
  const matches = [...schedule.matchAll(TIME_PATTERN)];
  const hasRangeSeparator = /\d{1,2}(?:[.:]\d{2})?\s*(?:-|–|—|sampai|hingga|s\/d)\s*\d{1,2}/i.test(schedule);
  const hasTimeMarker = /\b(?:jam|pukul|pagi|siang|sore|malam|mlm|am|pm)\b/i.test(schedule);
  if (matches.length < 2 || (!hasRangeSeparator && !hasTimeMarker)) return null;

  const toMinutes = (match: RegExpMatchArray): number | null => {
    let hour = Number(match[1]);
    const minute = Number(match[2] || 0);
    const period = (match[3] || '').toLowerCase();
    if (hour > 24 || minute > 59 || (hour === 24 && minute !== 0)) return null;
    if (period === 'pagi' || period === 'am') hour %= 12;
    else if (['sore', 'malam', 'mlm', 'pm'].includes(period) && hour < 12) hour += 12;
    if ((period === 'malam' || period === 'mlm') && hour === 12) hour = 0;
    return hour * 60 + minute;
  };

  const start = toMinutes(matches[0]);
  const end = toMinutes(matches[matches.length - 1]);
  return start === null || end === null ? null : { start, end };
}

export function getBusinessOpenStatus(hours: string, now: Date = new Date()): boolean | null {
  const schedule = hours.trim().replace(/jum['’]?at/gi, 'jumat').toLowerCase();
  if (!schedule || /\bjanji\s+temu\b/i.test(schedule)) return null;

  const weekday = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', weekday: 'long' })
    .format(now)
    .toLowerCase();
  const closedDays = findClosedDays(schedule);
  if (closedDays.has(weekday)) return false;

  const range = schedule.match(new RegExp(`\\b${DAY_PATTERN}\\s*(?:-|–|—|sampai|hingga|s\\/d)\\s*${DAY_PATTERN}\\b`, 'i'));
  const allDays = /\bsetiap\s+hari\b/i.test(schedule) || /\bsenin\s*[-–—]\s*minggu\b/i.test(schedule);
  const otherDaysClosed = /\b(?:sisanya|sisa|hari\s+lainnya|hari\s+lain|selain\s+(?:hari\s+)?itu)\s*(?:tetap\s*)?(?:tutup|libur)\b/i.test(schedule);
  const listedDays = [...new Set([...schedule.matchAll(new RegExp(`\\b${DAY_PATTERN}\\b`, 'gi'))].map((match) => match[1] || ''))]
    .filter((day) => !closedDays.has(day));
  let openDays: string[] | null = null;

  if (allDays) openDays = [...DAYS];
  else if (range) openDays = expandDayRange(range[1] || '', range[2] || '');
  else if (listedDays.length > 0 && (otherDaysClosed || getTimeRange(schedule))) openDays = listedDays;

  if (openDays && !openDays.includes(weekday)) return false;
  if (!openDays && /\b(?:tutup|libur)\b/i.test(schedule)) return null;
  if (!openDays && DAYS.some((day) => new RegExp(`\\b${day}\\b`, 'i').test(schedule))) return null;

  const timeRange = getTimeRange(schedule);
  if (!timeRange) return null;
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const currentMinutes =
    Number(parts.find((part) => part.type === 'hour')?.value || 0) * 60 +
    Number(parts.find((part) => part.type === 'minute')?.value || 0);

  return timeRange.end < timeRange.start
    ? currentMinutes >= timeRange.start || currentMinutes < timeRange.end
    : currentMinutes >= timeRange.start && currentMinutes < timeRange.end;
}
