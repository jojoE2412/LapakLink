"use client";

import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { resolveTheme, THEMES } from './themes';
import { getProfileUrl } from '@/lib/url';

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

const LAYOUTS = [
  { id: 'tema-standar', name: 'Standar', note: 'Simpel mewah' },
  { id: 'tema-elegan', name: 'Elegan', note: 'Majalah berkelas' },
  { id: 'tema-hangat', name: 'Hangat', note: 'Editorial kuliner' },
  { id: 'tema-natural', name: 'Natural', note: 'Segar organik' },
  { id: 'tema-toko-online', name: 'Toko Online', note: 'Etalase profesional' },
  { id: 'tema-ramai-gaul', name: 'Ramai & Gaul', note: 'Playful dan berani' },
  { id: 'tema-rapi-grid', name: 'Rapi Grid', note: 'Terstruktur simetris' },
] as const;
type LayoutId = (typeof LAYOUTS)[number]['id'];

const COLORS = [
  { id: 'midnight-blue', name: 'Midnight Blue', dark: '#0F172A', accent: '#38BDF8', paper: '#FFFFFF', soft: '#E0F2FE' },
  { id: 'burgundy-rose', name: 'Burgundy Rose', dark: '#881337', accent: '#F43F5E', paper: '#FFF1F2', soft: '#FFE4E6' },
  { id: 'emerald-forest', name: 'Emerald Forest', dark: '#047857', accent: '#34D399', paper: '#F0FDF4', soft: '#A7F3D0' },
  { id: 'lavender-night', name: 'Lavender Night', dark: '#3B0764', accent: '#C084FC', paper: '#FFFFFF', soft: '#F3E8FF' },
  { id: 'mocha-cream', name: 'Mocha Cream', dark: '#78350F', accent: '#D6A56D', paper: '#FEF3C7', soft: '#FDE68A' },
  { id: 'sunset-orange', name: 'Sunset Orange', dark: '#EA580C', accent: '#FB923C', paper: '#FFF7ED', soft: '#FED7AA' },
  { id: 'monochrome', name: 'Monochrome', dark: '#09090B', accent: '#71717A', paper: '#FFFFFF', soft: '#E4E4E7' },
] as const;
type ColorId = (typeof COLORS)[number]['id'];

const validLayout = (value: string | null): value is LayoutId => LAYOUTS.some((item) => item.id === value);
const validColor = (value: string | null): value is ColorId => COLORS.some((item) => item.id === value);

function dbThemeToLayout(theme: string | null): LayoutId {
  const resolved = resolveTheme(theme);
  const mapping: Record<string, LayoutId> = {
    'minimal-modern': 'tema-standar',
    'premium-elegan': 'tema-elegan',
    'kuliner-hangat': 'tema-hangat',
    'natural-organik': 'tema-natural',
    nusantara: 'tema-rapi-grid',
    'fashion-editorial': 'tema-toko-online',
    'ceria-berani': 'tema-ramai-gaul',
  };
  return mapping[resolved] || 'tema-standar';
}

function normalizeWhatsApp(phone: string | null | undefined): string | null {
  let digits = String(phone || '').replace(/\D/g, '');
  if (digits.startsWith('0')) digits = `62${digits.slice(1)}`;
  return digits || null;
}

function getYouTubeEmbedUrl(url: string): string | null {
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
}

export default function BusinessProfileClient({ business }: { business: BusinessProfileData }) {
  const [layout, setLayout] = useState<LayoutId>(() => dbThemeToLayout(business.theme));
  const [color, setColor] = useState<ColorId>('midnight-blue');
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [preferencesReady, setPreferencesReady] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [activeSection, setActiveSection] = useState('profil');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const savedLayout = window.localStorage.getItem(`lapaklink:${business.slug}:layout`);
    const savedColor = window.localStorage.getItem(`lapaklink:${business.slug}:color`);
    if (validLayout(params.get('layout'))) setLayout(params.get('layout') as LayoutId);
    else if (validLayout(savedLayout)) setLayout(savedLayout);
    if (validColor(params.get('color'))) setColor(params.get('color') as ColorId);
    else if (validColor(savedColor)) setColor(savedColor);
    setPreferencesReady(true);
  }, [business.slug]);

  useEffect(() => {
    if (!preferencesReady) return;
    window.localStorage.setItem(`lapaklink:${business.slug}:layout`, layout);
    window.localStorage.setItem(`lapaklink:${business.slug}:color`, color);
    const url = new URL(window.location.href);
    url.searchParams.set('layout', layout);
    url.searchParams.set('color', color);
    window.history.replaceState({}, '', url);
  }, [layout, color, preferencesReady, business.slug]);

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-profile-section]'));
    const observer = new IntersectionObserver((entries) => {
      const current = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (current) setActiveSection((current.target as HTMLElement).id);
    }, { threshold: [0.25, 0.5, 0.75] });
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [layout]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setSelectedPhoto(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const isProduct = business.business_type === 'product';
  const legacyTheme = resolveTheme(business.theme);
  const theme = THEMES[legacyTheme];
  const palette = useMemo(() => COLORS.find((item) => item.id === color) || COLORS[0], [color]);
  const photos = (business.photo_urls || []).filter(Boolean).slice(0, 5);
  const address = business.address || business.location || '';
  const phone = normalizeWhatsApp(business.whatsapp_number);
  const waText = encodeURIComponent(`Halo ${business.business_name}, saya melihat profil usaha Anda di LapakLink dan ingin ${isProduct ? 'memesan produk' : 'bertanya tentang layanan'}.`);
  const waLink = phone ? `https://wa.me/${phone}?text=${waText}` : null;
  const videoEmbed = business.video_url ? getYouTubeEmbedUrl(business.video_url) : null;
  const shareUrl = typeof window !== 'undefined' ? window.location.href : getProfileUrl(business.slug);
  const cssVars = {
    '--ll-dark': palette.dark,
    '--ll-accent': palette.accent,
    '--ll-paper': palette.paper,
    '--ll-soft': palette.soft,
  } as CSSProperties;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch { /* clipboard may be unavailable in an insecure context */ }
  };

  const nav = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <div className="ll-site" data-layout={layout} data-legacy-theme={legacyTheme} style={cssVars}>
      <div className="ll-announcement"><span>Profil usaha lokal</span><i /> Dikenal lebih dekat, pesan lebih mudah</div>
      <header className="ll-header">
        <a className="ll-brand" href="#profil" onClick={(event) => { event.preventDefault(); nav('profil'); }} aria-label="LapakLink beranda">
          <span className="ll-brand-mark">L</span><span>LapakLink<small>PROFIL USAHA</small></span>
        </a>
        <nav className="ll-nav" aria-label="Navigasi profil">
          {[['profil', 'Profil'], ['informasi', 'Informasi'], ...(photos.length ? [['galeri', 'Galeri']] : []), ...(business.video_url ? [['video', 'Video']] : [])].map(([id, label]) => (
            <button key={id} className={activeSection === id ? 'is-active' : ''} onClick={() => nav(id)} type="button">{label}</button>
          ))}
        </nav>
        <div className="ll-header-actions">
          {business.maps_url && <a href={business.maps_url} target="_blank" rel="noreferrer">Lihat lokasi ↗</a>}
          <button type="button" onClick={copyLink}>{copied ? 'Tersalin ✓' : 'Salin link'}</button>
        </div>
      </header>

      <main className="ll-main">
        <section id="profil" data-profile-section className="ll-hero">
          <div className="ll-hero-orb ll-orb-one" /><div className="ll-hero-orb ll-orb-two" />
          <div className="ll-hero-copy">
            <div className="ll-eyebrow"><span>{isProduct ? 'PRODUK PILIHAN' : 'JASA TERPERCAYA'}</span><i />{theme.label}</div>
            <p className="ll-overline">Usaha lokal · {business.location || 'Indonesia'}</p>
            <h1>{business.business_name}</h1>
            <p className="ll-description">{business.description || 'Temukan informasi usaha, layanan, dan cara menghubungi kami di halaman ini.'}</p>
            <div className="ll-cta-row">
              {waLink && <a className="ll-primary" href={waLink} target="_blank" rel="noreferrer"><span>WhatsApp</span>{isProduct ? 'Pesan sekarang' : 'Tanya layanan'} <b>↗</b></a>}
              {phone && <a className="ll-ghost" href={`tel:+${phone}`}>Telepon <span>+{phone}</span></a>}
              {business.maps_url && <a className="ll-ghost ll-mobile-map" href={business.maps_url} target="_blank" rel="noreferrer">Lihat lokasi ↗</a>}
            </div>
            <div className="ll-trustline"><span className="ll-live-dot" /> Informasi langsung dari pemilik usaha</div>
          </div>
          <aside className="ll-hero-aside">
            {photos[0] ? <button className="ll-cover-photo" type="button" onClick={() => setSelectedPhoto(photos[0])} aria-label="Perbesar foto utama"><img src={photos[0]} alt={`${business.business_name} — foto utama`} /><span>PORTOFOLIO <b>↗</b></span></button> : <div className="ll-cover-monogram"><span>{business.business_name.slice(0, 1).toUpperCase()}</span><small>USAHA LOKAL</small></div>}
            <div className="ll-aside-caption"><span>KENALI USAHA</span><b>{business.business_name}</b><small>{business.price_range || 'Hubungi untuk informasi'}</small></div>
          </aside>
          <div className="ll-hero-bottom"><span>SCROLL UNTUK MENJELAJAH</span><b>⌄</b><span>01 — 0{photos.length + (business.video_url ? 3 : 2)}</span></div>
        </section>

        {layout === 'tema-toko-online' && <nav className="ll-category-strip" aria-label="Akses cepat">
          <button type="button" onClick={() => nav('galeri')}><span>✳</span><b>{isProduct ? 'Katalog' : 'Portofolio'}</b></button>
          <button type="button" onClick={() => nav('informasi')}><span>↗</span><b>Kisaran harga</b></button>
          <button type="button" onClick={() => nav('informasi')}><span>◷</span><b>Jam layanan</b></button>
          <button type="button" onClick={() => nav('informasi')}><span>⌖</span><b>Lokasi usaha</b></button>
        </nav>}

        <section id="informasi" data-profile-section className="ll-information">
          <div className="ll-section-intro"><p className="ll-eyebrow"><span>INFORMASI USAHA</span><i />01</p><h2>Hal penting,<br /><em>langsung terlihat.</em></h2><p>Rencanakan kunjungan atau hubungi pemilik usaha dengan informasi berikut.</p></div>
          <div className="ll-facts">
            <article><span className="ll-fact-icon">↗</span><small>{isProduct ? 'KISARAN HARGA' : 'KISARAN TARIF'}</small><strong>{business.price_range || 'Hubungi pemilik'}</strong><i>Harga dapat dikonfirmasi melalui WhatsApp</i></article>
            <article><span className="ll-fact-icon">◷</span><small>{isProduct ? 'JAM OPERASIONAL' : 'JADWAL LAYANAN'}</small><strong>{business.operating_hours || 'Hubungi pemilik'}</strong><i>Silakan pastikan jadwal sebelum berkunjung</i></article>
            <article><span className="ll-fact-icon">⌖</span><small>ALAMAT / AREA LAYANAN</small><strong>{address || 'Informasi lokasi tersedia melalui pemilik'}</strong>{business.maps_url ? <a href={business.maps_url} target="_blank" rel="noreferrer">Buka Google Maps ↗</a> : <i>Hubungi untuk detail lokasi</i>}</article>
          </div>
          <div className="ll-info-note"><span>✳</span><p><b>Butuh bantuan lebih lanjut?</b> Pemilik usaha siap membantu menjawab pertanyaan dan kebutuhan Anda.</p>{waLink && <a href={waLink} target="_blank" rel="noreferrer">Hubungi usaha ↗</a>}</div>
        </section>

        {photos.length > 0 && <section id="galeri" data-profile-section className="ll-gallery">
          <div className="ll-section-title"><div><p className="ll-eyebrow"><span>CATATAN VISUAL</span><i />02</p><h2>{isProduct ? 'Pilihan yang menarik perhatian.' : 'Hasil kerja, dengan cerita.'}</h2><p>Ketuk foto untuk melihat detail lebih dekat.</p></div><span className="ll-count">{String(photos.length).padStart(2, '0')} <small>FOTO</small></span></div>
          <div className={`ll-gallery-grid count-${photos.length}`}>
            {photos.map((photo, index) => <button key={`${photo}-${index}`} type="button" onClick={() => setSelectedPhoto(photo)} aria-label={`Perbesar foto ${index + 1}`}><img src={photo} alt={`${business.business_name} — portofolio ${index + 1}`} loading="lazy" /><span>0{index + 1} <b>Perbesar ↗</b></span></button>)}
          </div>
        </section>}

        {business.video_url && <section id="video" data-profile-section className="ll-video">
          <div className="ll-section-title"><div><p className="ll-eyebrow"><span>KENALI LEBIH DEKAT</span><i />03</p><h2>Cerita di balik usaha.</h2><p>Video singkat untuk mengenal produk dan layanan kami.</p></div></div>
          <div className="ll-video-frame">{videoEmbed ? <iframe src={videoEmbed} title={`Video ${business.business_name}`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen /> : <video src={business.video_url} controls playsInline />}</div>
        </section>}

        <section className="ll-contact-band"><div><small>SIAP TERHUBUNG?</small><h2>Mulai percakapan hari ini.</h2></div>{waLink && <a className="ll-primary" href={waLink} target="_blank" rel="noreferrer">Pesan via WhatsApp <b>↗</b></a>}</section>
      </main>

      <footer className="ll-footer"><a className="ll-brand" href="#profil"><span className="ll-brand-mark">L</span><span>LapakLink<small>PROFIL USAHA</small></span></a><span>Profil usaha <b>{business.business_name}</b></span><small>Website usaha dibuat dengan LapakLink © {new Date().getFullYear()}</small></footer>

      <button className="ll-customizer-trigger" type="button" onClick={() => setCustomizerOpen((open) => !open)} aria-expanded={customizerOpen}><span>◉</span> Tampilan</button>
      {customizerOpen && <aside className="ll-customizer" aria-label="Theme and color customizer">
        <div className="ll-customizer-head"><div><small>LIVE PREVIEW</small><h2>Theme & Color</h2></div><button type="button" onClick={() => setCustomizerOpen(false)} aria-label="Tutup panel">×</button></div>
        <label>Layout profil<select value={layout} onChange={(event) => { if (validLayout(event.target.value)) setLayout(event.target.value); }}>
          {LAYOUTS.map((item) => <option key={item.id} value={item.id}>{item.name} — {item.note}</option>)}
        </select></label>
        <fieldset><legend>Warna dominan</legend><div className="ll-color-options">{COLORS.map((item) => <button key={item.id} type="button" className={color === item.id ? 'selected' : ''} onClick={() => setColor(item.id)} aria-label={item.name} title={item.name}><i style={{ background: `linear-gradient(135deg,${item.dark} 0 50%,${item.accent} 50% 75%,${item.paper} 75%)` }} /><span>{item.name}</span>{color === item.id && <b>✓</b>}</button>)}</div></fieldset>
        <p className="ll-customizer-foot">Pilihan disimpan di browser ini dan tercermin pada URL.</p>
      </aside>}

      {selectedPhoto && <div className="ll-lightbox" role="dialog" aria-modal="true" aria-label="Pratinjau foto usaha" onClick={() => setSelectedPhoto(null)}><button type="button" onClick={() => setSelectedPhoto(null)} aria-label="Tutup pratinjau">×</button><img src={selectedPhoto} alt={`Foto ${business.business_name}`} onClick={(event) => event.stopPropagation()} /></div>}
    </div>
  );
}
