"use client";

import { useState } from 'react';
import { resolveTheme, THEMES } from './themes';

export interface BusinessProfileData {
  id: string | number;
  telegram_user_id: number | string;
  slug: string;
  business_type: 'product' | 'service' | string;
  business_name: string;
  description: string;
  address: string;
  location?: string | null;
  maps_url: string | null;
  operating_hours: string;
  price_range: string;
  whatsapp_number: string;
  photo_urls: string[];
  video_url: string | null;
  theme: string | null;
}

function normalizeWhatsApp(phone: string | null | undefined): string | null {
  let digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('0')) {
    digits = '62' + digits.slice(1);
  }
  return digits;
}

function getYouTubeEmbedUrl(url: string): string | null {
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/
  );
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
}

export default function BusinessProfileClient({ business }: { business: BusinessProfileData }) {
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<'link' | 'wa' | null>(null);

  const isProduct = business.business_type === 'product';
  const activeTheme = resolveTheme(business.theme);

  const palette = THEMES[activeTheme];
  const displayAddress = business.address || business.location || '-';
  const waNumber = normalizeWhatsApp(business.whatsapp_number);
  const waMessage = encodeURIComponent(
    `Halo ${business.business_name}, saya melihat profil usaha Anda di LapakLink dan ingin ${
      isProduct ? 'memesan produk' : 'bertanya / booking layanan'
    }.`
  );
  const waLink = waNumber ? `https://wa.me/${waNumber}?text=${waMessage}` : null;
  const youtubeEmbed = business.video_url ? getYouTubeEmbedUrl(business.video_url) : null;
  const shareUrl = typeof window !== 'undefined' ? window.location.href : `/u/${business.slug}`;

  const handleCopy = async (text: string, field: 'link' | 'wa') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Abaikan jika clipboard tidak diizinkan browser
    }
  };

  return (
    <div className={`min-h-screen transition-colors duration-300 ${palette.pageBg}`}>
      <div className={`h-2 w-full ${palette.topBar}`} />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        {/* Hero & Info Utama */}
        <section
          className={`overflow-hidden rounded-3xl border bg-white shadow-lg shadow-slate-900/5 ${palette.cardBorder}`}
        >
          <div className={`px-6 py-8 sm:px-10 sm:py-10 ${palette.heroBg}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span
                className={`rounded-full px-3.5 py-1 text-xs font-bold tracking-wide uppercase ${palette.badgeBg}`}
              >
                {isProduct ? '🛍️ Produk / Toko' : '🛠️ Jasa / Layanan'}
              </span>

              <button
                type="button"
                onClick={() => handleCopy(shareUrl, 'link')}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${palette.secondaryBtn}`}
              >
                {copiedField === 'link' ? '✅ Link Tersalin' : '🔗 Salin Link'}
              </button>
            </div>

            <h1
              className={`mt-5 text-3xl font-extrabold tracking-tight sm:text-5xl ${palette.titleFont} ${palette.titleColor}`}
            >
              {business.business_name}
            </h1>

            <p className={`mt-3 max-w-3xl text-base leading-relaxed sm:text-lg ${palette.bodyColor}`}>
              {business.description}
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              {waLink && (
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold transition ${palette.primaryBtn}`}
                >
                  <span>💬</span>
                  <span>{isProduct ? 'Pesan via WhatsApp' : 'Booking via WhatsApp'}</span>
                </a>
              )}

              {waNumber && (
                <button
                  type="button"
                  onClick={() => handleCopy(waNumber, 'wa')}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition cursor-pointer ${palette.waCopyBtn}`}
                >
                  {copiedField === 'wa' ? '✅ No. WA Disalin' : `📋 ${waNumber}`}
                </button>
              )}

              {business.maps_url && (
                <a
                  href={business.maps_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition ${palette.secondaryBtn}`}
                >
                  <span>🗺️</span>
                  <span>Lihat Lokasi</span>
                </a>
              )}
            </div>
          </div>

          {/* 3 Kartu Detail Usaha */}
          <div className="grid grid-cols-1 gap-4 bg-white p-6 sm:grid-cols-3 sm:p-8">
            <div className={`rounded-2xl border p-5 ${palette.infoCard1}`}>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider opacity-80">
                <span>💰</span>
                <span>{isProduct ? 'Kisaran Harga' : 'Kisaran Tarif'}</span>
              </div>
              <p className="mt-2.5 text-lg font-bold">
                {business.price_range || '-'}
              </p>
            </div>

            <div className={`rounded-2xl border p-5 ${palette.infoCard2}`}>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider opacity-80">
                <span>🕒</span>
                <span>{isProduct ? 'Jam Operasional' : 'Jadwal Layanan'}</span>
              </div>
              <p className="mt-2.5 text-base font-semibold">
                {business.operating_hours || '-'}
              </p>
            </div>

            <div className={`rounded-2xl border p-5 ${palette.infoCard3}`}>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider opacity-80">
                <span>📍</span>
                <span>Alamat / Area</span>
              </div>
              <p className="mt-2.5 text-base font-semibold">
                {displayAddress}
              </p>
            </div>
          </div>
        </section>

        {/* Galeri Foto */}
        {business.photo_urls.length > 0 && (
          <section
            className={`mt-8 rounded-3xl border bg-white p-6 shadow-lg shadow-slate-900/5 sm:p-8 ${palette.cardBorder}`}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className={`text-xl font-bold sm:text-2xl ${palette.titleFont} ${palette.titleColor}`}>
                  {isProduct ? '📸 Galeri Produk' : '📸 Galeri & Portofolio'}
                </h2>
                <p className="mt-1 text-sm text-slate-500">Klik foto untuk memperbesar tampilan.</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${palette.countPill}`}>
                {business.photo_urls.length} Foto
              </span>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {business.photo_urls.map((url, index) => (
                <button
                  key={`${url}-${index}`}
                  type="button"
                  onClick={() => setSelectedPhoto(url)}
                  className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 text-left shadow-xs transition hover:-translate-y-1 hover:shadow-md cursor-pointer"
                >
                  <img
                    src={url}
                    alt={`${business.business_name} - foto ${index + 1}`}
                    className="h-64 w-full object-cover transition duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                  <span className="absolute bottom-2.5 right-2.5 rounded-lg bg-slate-900/75 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-xs">
                    🔍 Lihat
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Video Profil */}
        {business.video_url && (
          <section
            className={`mt-8 rounded-3xl border bg-white p-6 shadow-lg shadow-slate-900/5 sm:p-8 ${palette.cardBorder}`}
          >
            <h2 className={`text-xl font-bold sm:text-2xl ${palette.titleFont} ${palette.titleColor}`}>
              🎥 Video Profil
            </h2>
            <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-slate-950">
              {youtubeEmbed ? (
                <div className="aspect-video w-full">
                  <iframe
                    src={youtubeEmbed}
                    title={`Video ${business.business_name}`}
                    className="h-full w-full"
                    allowFullScreen
                  />
                </div>
              ) : (
                <video
                  src={business.video_url}
                  controls
                  playsInline
                  className="max-h-[500px] w-full bg-black"
                />
              )}
            </div>
          </section>
        )}

        {/* Footer */}
        <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/70 bg-white/80 px-5 py-4 text-xs text-slate-600">
          <span className="font-semibold text-slate-800">{business.business_name}</span>
          <span>Halaman profil dibuat otomatis lewat LapakLink</span>
        </footer>
      </main>

      {/* Modal Preview Foto */}
      {selectedPhoto && (
        <div
          onClick={() => setSelectedPhoto(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] max-w-4xl overflow-hidden rounded-2xl bg-white p-2 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setSelectedPhoto(null)}
              className="absolute right-4 top-4 z-10 rounded-full bg-slate-900/80 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-900 cursor-pointer"
            >
              ✕ Tutup
            </button>
            <img
              src={selectedPhoto}
              alt="Preview foto usaha"
              className="max-h-[82vh] w-auto max-w-full rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}