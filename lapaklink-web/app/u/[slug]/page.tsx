import { Suspense } from 'react';
import { createClient } from '@supabase/supabase-js';
import { notFound } from 'next/navigation';
import { enrichProfileTextWithStatus } from '@/lib/ai-profile-service';
import { hasMeaningfulProfileEnrichment, parseStoredProfileText } from '@/lib/profile-text';
import BusinessProfileClient, { type BusinessProfileData } from './BusinessProfileClient';
import './layouts/profile-shared.css';
import './layouts/tema-standar/tema-standar.css';
import './layouts/tema-elegan/tema-elegan.css';
import './layouts/tema-hangat/tema-hangat.css';
import './layouts/tema-natural/tema-natural.css';
import './layouts/tema-toko-online/tema-toko-online.css';
import './layouts/tema-ramai-gaul/tema-ramai-gaul.css';
import './layouts/tema-rapi-grid/tema-rapi-grid.css';
import './layouts/profile-template-base.css';

interface PageProps {
  params: Promise<{ slug: string }>;
}

type BusinessProfileWithPhotos = Omit<BusinessProfileData, 'photo_urls' | 'video_url'> & {
  photo_urls: string[];
  video_url: string | null;
};

function getSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return null;
  }
  return createClient(supabaseUrl, supabaseKey);
}

function getSupabaseServiceClient() {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) return null;
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function safeSupabaseError(error: unknown): string {
  let message = error instanceof Error ? error.message : String(error);
  for (const secret of [
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    process.env.SUPABASE_KEY,
    process.env.OPENROUTER_API_KEY,
  ]) {
    if (secret) message = message.split(secret).join('[redacted]');
  }
  return message.replace(/Bearer\s+\S+/gi, 'Bearer [redacted]').slice(0, 500);
}

function parsePhotoUrls(rawPhotos: unknown): string[] {
  if (Array.isArray(rawPhotos)) {
    return rawPhotos.filter((item): item is string => typeof item === 'string' && item.length > 0);
  }
  if (typeof rawPhotos === 'string' && rawPhotos.trim().length > 0) {
    try {
      const parsed: unknown = JSON.parse(rawPhotos);
      if (Array.isArray(parsed)) {
        return parsed.filter((item): item is string => typeof item === 'string' && item.length > 0);
      }
    } catch {
      return rawPhotos
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
    }
  }
  return [];
}

async function BusinessProfileLoader({ params }: PageProps) {
  const { slug } = await params;

  if (!slug) {
    notFound();
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    return (
      <main className="min-h-screen bg-stone-100 text-stone-900 flex items-center justify-center p-6">
        <div className="max-w-md rounded-2xl border border-amber-200 bg-white p-6 shadow-sm">
          <h1 className="text-lg font-bold text-stone-900">Konfigurasi Supabase Belum Lengkap</h1>
          <p className="mt-2 text-sm text-stone-600">
            Pastikan variabel lingkungan Supabase sudah terisi di{' '}
            <code className="rounded bg-stone-100 px-1.5 py-0.5">.env.local</code>.
          </p>
        </div>
      </main>
    );
  }

  const { data, error } = await supabase
    .from('businesses')
    .select('*')
    .eq('slug', slug)
    .single();

  if (error || !data) {
    notFound();
  }

  const rawBusiness = data as Partial<BusinessProfileData> & {
    photo_urls?: unknown;
    video_url?: unknown;
    ai_enriched_profile?: unknown;
  };
  const { ai_enriched_profile: storedEnrichment, ...businessRow } = rawBusiness;
  const normalizedBusiness: BusinessProfileWithPhotos = {
    ...(businessRow as BusinessProfileData),
    business_type: rawBusiness.business_type ?? '',
    business_name: rawBusiness.business_name ?? '',
    description: rawBusiness.description ?? '',
    address: rawBusiness.address ?? '',
    operating_hours: rawBusiness.operating_hours ?? '',
    price_range: rawBusiness.price_range ?? '',
    video_url: typeof rawBusiness.video_url === 'string' ? rawBusiness.video_url : null,
    photo_urls: parsePhotoUrls(rawBusiness.photo_urls),
  };
  const profileTextInput = {
    businessName: normalizedBusiness.business_name ?? '',
    businessType: normalizedBusiness.business_type ?? '',
    description: normalizedBusiness.description ?? '',
    address: normalizedBusiness.address ?? '',
    location: normalizedBusiness.location || '',
    operatingHours: normalizedBusiness.operating_hours ?? '',
    priceRange: normalizedBusiness.price_range ?? '',
    photoCount: normalizedBusiness.photo_urls.length,
    hasVideo: Boolean(normalizedBusiness.video_url),
  };
  const parsedStoredProfileText = parseStoredProfileText(storedEnrichment);
  const shouldReuseStoredProfileText = Boolean(
    parsedStoredProfileText &&
    hasMeaningfulProfileEnrichment(parsedStoredProfileText, profileTextInput),
  );
  const storedProfileText = shouldReuseStoredProfileText ? parsedStoredProfileText : null;
  let profileText = storedProfileText;

  if (shouldReuseStoredProfileText) {
    console.info('[ai-profile] ai_enriched_profile Supabase dipakai; field utama berbeda dari teks profil saat ini.');
  } else if (storedEnrichment === null || storedEnrichment === undefined) {
    console.info('[ai-profile] ai_enriched_profile Supabase masih null; akan mencoba enrichment.');
  } else if (!parsedStoredProfileText) {
    console.warn('[ai-profile] ai_enriched_profile Supabase diabaikan; struktur tersimpan tidak valid.');
  }

  if (parsedStoredProfileText && !storedProfileText) {
    console.warn('[ai-profile] Enrichment tersimpan tidak mengubah field utama; mengabaikan hasil fallback lama.');
    const serviceRoleAvailable = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
    console.info(`[ai-profile] SUPABASE_SERVICE_ROLE_KEY=${serviceRoleAvailable ? 'available' : 'missing'}; clearing stale ai_enriched_profile.`);
    const supabaseService = getSupabaseServiceClient();
    if (supabaseService) {
      const { error: clearError } = await supabaseService
        .from('businesses')
        .update({ ai_enriched_profile: null })
        .eq('id', normalizedBusiness.id);
      if (clearError) {
        console.error(`[ai-profile] UPDATE ai_enriched_profile=null gagal: ${safeSupabaseError(clearError)}`);
      } else {
        console.info('[ai-profile] UPDATE ai_enriched_profile=null berhasil; enrichment fallback lama dihapus.');
      }
    } else {
      console.warn('[ai-profile] UPDATE ai_enriched_profile=null dilewati; Supabase service client tidak tersedia.');
    }
  }

  if (!profileText) {
    const enrichment = await enrichProfileTextWithStatus(profileTextInput, { timeoutMs: 6000 });
    profileText = enrichment.profileText;
    console.info(`[ai-profile] Web enrichment result: ${enrichment.enriched ? 'accepted' : 'fallback only'}; database save ${enrichment.enriched ? 'eligible' : 'skipped'}.`);
    if (enrichment.enriched) {
      const serviceRoleAvailable = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
      console.info(`[ai-profile] SUPABASE_SERVICE_ROLE_KEY=${serviceRoleAvailable ? 'available' : 'missing'}; saving ai_enriched_profile.`);
      const supabaseService = getSupabaseServiceClient();
      if (supabaseService) {
        const { error: saveError } = await supabaseService
          .from('businesses')
          .update({ ai_enriched_profile: enrichment.profileText })
          .eq('id', normalizedBusiness.id);
        if (saveError) {
          console.error(`[ai-profile] UPDATE ai_enriched_profile gagal: ${safeSupabaseError(saveError)}`);
        } else {
          console.info('[ai-profile] UPDATE ai_enriched_profile berhasil.');
        }
      } else {
        console.warn('[ai-profile] UPDATE ai_enriched_profile dilewati; Supabase service client tidak tersedia.');
      }
    }
  }

  return <BusinessProfileClient business={normalizedBusiness} profileText={profileText} />;
}

export default function BusinessProfilePage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-stone-100 flex items-center justify-center p-6">
          <div className="rounded-2xl border border-amber-200 bg-white px-6 py-4 text-sm font-semibold text-stone-700 shadow-xs">
            ✨ Memuat profil usaha...
          </div>
        </main>
      }
    >
      <BusinessProfileLoader params={params} />
    </Suspense>
  );
}
