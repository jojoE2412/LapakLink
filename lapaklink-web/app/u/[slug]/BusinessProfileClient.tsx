"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { resolveTheme } from './themes';
import { getProfileUrl } from '@/lib/url';
import TemaStandar from './layouts/tema-standar/TemaStandar';
import TemaElegan from './layouts/tema-elegan/TemaElegan';
import TemaHangat from './layouts/tema-hangat/TemaHangat';
import TemaNatural from './layouts/tema-natural/TemaNatural';
import TemaTokoOnline from './layouts/tema-toko-online/TemaTokoOnline';
import TemaRamaiGaul from './layouts/tema-ramai-gaul/TemaRamaiGaul';
import TemaRapiGrid from './layouts/tema-rapi-grid/TemaRapiGrid';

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
  { id: 'tema-standar', name: 'Tema Standar', note: 'Simpel mewah dan terstruktur' },
  { id: 'tema-elegan', name: 'Tema Elegan', note: 'Majalah estetik berkelas' },
  { id: 'tema-hangat', name: 'Tema Hangat', note: 'Editorial kuliner yang cozy' },
  { id: 'tema-natural', name: 'Tema Natural', note: 'Segar, organik, dan mengalir' },
  { id: 'tema-toko-online', name: 'Toko Online', note: 'Etalase e-commerce profesional' },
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
  const [darkMode, setDarkMode] = useState(false);
  const [navPill, setNavPill] = useState({ left: 0, width: 0 });
  const navRef = useRef<HTMLElement>(null);
  const previousTheme = useRef({ layout, color });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const savedColor = window.localStorage.getItem(`lapaklink:${business.slug}:color`);
    if (validLayout(params.get('layout'))) setLayout(params.get('layout') as LayoutId);
    else setLayout(dbThemeToLayout(business.theme));
    if (validColor(params.get('color'))) setColor(params.get('color') as ColorId);
    else if (validColor(savedColor)) setColor(savedColor);
    setPreferencesReady(true);
  }, [business.slug, business.theme]);

  useEffect(() => {
    setDarkMode(window.localStorage.getItem(`lapaklink:${business.slug}:mode`) === 'dark');
  }, [business.slug]);

  useEffect(() => {
    if (!preferencesReady) return;
    window.localStorage.setItem(`lapaklink:${business.slug}:mode`, darkMode ? 'dark' : 'light');
  }, [darkMode, preferencesReady, business.slug]);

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
    if (!preferencesReady) return;
    const previous = previousTheme.current;
    previousTheme.current = { layout, color };
    if (previous.layout === layout && previous.color === color) return;

    const site = document.querySelector('.ll-site');
    site?.classList.remove('is-theme-transitioning');
    // Restart the short cross-fade when the visitor changes layout or palette.
    requestAnimationFrame(() => site?.classList.add('is-theme-transitioning'));
    const timeout = window.setTimeout(() => site?.classList.remove('is-theme-transitioning'), 820);
    return () => window.clearTimeout(timeout);
  }, [layout, color, preferencesReady]);

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-profile-section]'));
    const observer = new IntersectionObserver((entries) => {
      const current = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (current) setActiveSection((current.target as HTMLElement).id);
    }, { threshold: [0.25, 0.5, 0.75] });
    sections.forEach((section) => observer.observe(section));
    const revealItems = Array.from(document.querySelectorAll<HTMLElement>([
      '[data-reveal]',
      '.ll-hero-copy > *',
      '.ll-hero-aside',
      '.ll-section-intro',
      '.ll-section-title',
      '.ll-facts article',
      '.ll-info-note',
      '.ll-gallery-grid > button',
      '.ll-video-frame',
      '.ll-promise-grid article',
      '.ll-contact-band > *',
    ].join(',')));
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
        } else if (entry.boundingClientRect.top < 0) {
          // Reset after an item leaves above the viewport so it animates again on the next pass.
          entry.target.classList.remove('is-visible');
        }
      });
    }, { threshold: 0.12 });
    revealItems.forEach((element) => revealObserver.observe(element));
    return () => { observer.disconnect(); revealObserver.disconnect(); };
  }, [layout]);

  useEffect(() => {
    const updatePill = () => {
      const active = navRef.current?.querySelector<HTMLElement>(`[data-section="${activeSection}"]`);
      if (active) setNavPill({ left: Math.max(0, active.offsetLeft - 4), width: active.offsetWidth });
    };
    updatePill();
    window.addEventListener('resize', updatePill);
    return () => window.removeEventListener('resize', updatePill);
  }, [activeSection, layout, business.photo_urls?.length, business.video_url]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setSelectedPhoto(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const isProduct = business.business_type === 'product';
  const legacyTheme = resolveTheme(business.theme);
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
  const heroProps = {
    businessName: business.business_name,
    description: business.description || '',
    location: business.location || address,
    priceRange: business.price_range || '',
    operatingHours: business.operating_hours || 'Hubungi pemilik untuk jadwal layanan',
    themeLabel: LAYOUTS.find((item) => item.id === layout)?.name || 'Tema Standar',
    isProduct,
    photoUrl: photos[0],
    phone: phone || undefined,
    mapsUrl: business.maps_url,
    waLink,
    onPhotoClick: setSelectedPhoto,
  };
  const HeroLayout = {
    'tema-standar': TemaStandar,
    'tema-elegan': TemaElegan,
    'tema-hangat': TemaHangat,
    'tema-natural': TemaNatural,
    'tema-toko-online': TemaTokoOnline,
    'tema-ramai-gaul': TemaRamaiGaul,
    'tema-rapi-grid': TemaRapiGrid,
  }[layout];

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch { /* clipboard may be unavailable in an insecure context */ }
  };

  const nav = (id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    target.classList.remove('is-nav-arrival');
    let arrivalTimer = 0;
    const animateArrival = () => {
      window.removeEventListener('scroll', onScroll);
      target.classList.add('is-nav-arrival');
      window.setTimeout(() => target.classList.remove('is-nav-arrival'), 1100);
    };
    const onScroll = () => {
      window.clearTimeout(arrivalTimer);
      arrivalTimer = window.setTimeout(animateArrival, 160);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    arrivalTimer = window.setTimeout(animateArrival, 220);
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="ll-site" data-layout={layout} data-mode={darkMode ? 'dark' : 'light'} data-legacy-theme={legacyTheme} style={cssVars}>
      <div className="ll-announcement"><span>Profil usaha lokal</span><i /> Dikenal lebih dekat, pesan lebih mudah</div>
      <header className="ll-header ll-header-floating">
        <a className="ll-brand" href="#profil" onClick={(event) => { event.preventDefault(); nav('profil'); }} aria-label="LapakLink beranda">
          <span className="ll-brand-mark">L</span><span>LapakLink<small>PROFIL USAHA</small></span>
        </a>
        <nav className="ll-nav" aria-label="Navigasi profil" ref={navRef}>
          <span className="ll-nav-pill" aria-hidden="true" style={{ transform: `translateX(${navPill.left}px)`, width: navPill.width }} />
          {[['profil', 'Profil'], ['informasi', 'Informasi'], ...(layout === 'tema-rapi-grid' ? [['keunggulan', 'Keunggulan']] : []), ...(photos.length ? [['galeri', 'Galeri']] : []), ...(business.video_url ? [['video', 'Video']] : [])].map(([id, label]) => (
            <button key={id} data-section={id} className={activeSection === id ? 'is-active' : ''} onClick={() => nav(id)} type="button">{label}</button>
          ))}
        </nav>
        <div className="ll-header-actions">
          <button className="ll-mode-toggle" type="button" onClick={() => setDarkMode((value) => !value)} aria-label={darkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}>{darkMode ? 'Terang ☼' : 'Gelap ◐'}</button>
          {business.maps_url && <a href={business.maps_url} target="_blank" rel="noreferrer">Lihat lokasi ↗</a>}
          <button type="button" onClick={copyLink}>{copied ? 'Tersalin ✓' : 'Salin link'}</button>
        </div>
      </header>

      <main className="ll-main">
        <HeroLayout {...heroProps} />

        {layout === 'tema-toko-online' && <nav className="ll-category-strip" aria-label="Akses cepat">
          <button type="button" onClick={() => nav('galeri')}><span>✳</span><b>{isProduct ? 'Katalog' : 'Portofolio'}</b></button>
          <button type="button" onClick={() => nav('informasi')}><span>↗</span><b>Kisaran harga</b></button>
          <button type="button" onClick={() => nav('informasi')}><span>◷</span><b>Jam layanan</b></button>
          <button type="button" onClick={() => nav('informasi')}><span>⌖</span><b>Lokasi usaha</b></button>
        </nav>}

        {(layout === 'tema-natural' || layout === 'tema-hangat') && <div className="ll-wave-divider" aria-hidden="true"><svg viewBox="0 0 1440 90" preserveAspectRatio="none"><path d="M0 38c180 68 300-54 480 0s300 52 480 0 300-55 480 0v52H0z" /></svg></div>}
        <section id="informasi" data-profile-section data-reveal className="ll-information">
          <div className="ll-section-intro"><p className="ll-eyebrow"><span>INFORMASI USAHA</span><i />01</p><h2>Hal penting,<br /><em>langsung terlihat.</em></h2><p>Rencanakan kunjungan atau hubungi pemilik usaha dengan informasi berikut.</p></div>
          <div className="ll-facts">
            <article><span className="ll-fact-icon">↗</span><small>{isProduct ? 'KISARAN HARGA' : 'KISARAN TARIF'}</small><strong>{business.price_range || 'Hubungi pemilik'}</strong><i>Harga dapat dikonfirmasi melalui WhatsApp</i></article>
            <article><span className="ll-fact-icon">◷</span><small>{isProduct ? 'JAM OPERASIONAL' : 'JADWAL LAYANAN'}</small><strong>{business.operating_hours || 'Hubungi pemilik'}</strong><i>Silakan pastikan jadwal sebelum berkunjung</i></article>
            <article><span className="ll-fact-icon">⌖</span><small>ALAMAT / AREA LAYANAN</small><strong>{address || 'Informasi lokasi tersedia melalui pemilik'}</strong>{business.maps_url ? <a href={business.maps_url} target="_blank" rel="noreferrer">Buka Google Maps ↗</a> : <i>Hubungi untuk detail lokasi</i>}</article>
          </div>
          <div className="ll-info-note"><span>✳</span><p><b>Butuh bantuan lebih lanjut?</b> Pemilik usaha siap membantu menjawab pertanyaan dan kebutuhan Anda.</p>{waLink && <a href={waLink} target="_blank" rel="noreferrer">Hubungi usaha ↗</a>}</div>
        </section>

        {layout === 'tema-natural' && <div className="ll-wave-divider ll-wave-divider-soft" aria-hidden="true"><svg viewBox="0 0 1440 90" preserveAspectRatio="none"><path d="M0 45c120-50 240 50 360 0s240-50 360 0 240 50 360 0 240-50 360 0v45H0z" /></svg></div>}
        {layout === 'tema-rapi-grid' && <section className="ll-promises" data-profile-section data-reveal id="keunggulan">
          <div className="ll-section-title"><div><p className="ll-eyebrow"><span>JANJI KAMI</span><i />04</p><h2>Keunggulan kami.</h2><p>Layanan yang jelas, mudah dijangkau, dan langsung dari pemilik usaha.</p></div></div>
          <div className="ll-promise-grid"><article data-reveal><span>01</span><h3>Kontak langsung</h3><p>Hubungi pemilik usaha melalui WhatsApp.</p></article><article data-reveal><span>02</span><h3>Informasi terbuka</h3><p>Kisaran harga, jam, dan lokasi ditampilkan dengan jelas.</p></article><article data-reveal><span>03</span><h3>Profil terkurasi</h3><p>Foto dan cerita usaha tersedia dalam satu halaman.</p></article></div>
        </section>}
        {photos.length > 0 && <section id="galeri" data-profile-section data-reveal className="ll-gallery">
          <div className="ll-section-title"><div><p className="ll-eyebrow"><span>CATATAN VISUAL</span><i />02</p><h2>{isProduct ? 'Pilihan yang menarik perhatian.' : 'Hasil kerja, dengan cerita.'}</h2><p>Ketuk foto untuk melihat detail lebih dekat.</p></div><span className="ll-count">{String(photos.length).padStart(2, '0')} <small>FOTO</small></span></div>
          <div className={`ll-gallery-grid count-${photos.length}`}>
            {photos.map((photo, index) => <button key={`${photo}-${index}`} type="button" onClick={() => setSelectedPhoto(photo)} aria-label={`Perbesar foto ${index + 1}`}><img src={photo} alt={`${business.business_name} - portofolio ${index + 1}`} loading="lazy" /><span className={layout === 'tema-toko-online' ? 'll-gallery-caption is-shop' : 'll-gallery-caption'}>{layout === 'tema-toko-online' && <strong className="ll-product-price">{business.price_range || 'Tanya harga'}</strong>}<b>{layout === 'tema-toko-online' ? 'Lihat detail ↗' : `0${index + 1} · Perbesar ↗`}</b></span></button>)}
          </div>
        </section>}

        {business.video_url && <section id="video" data-profile-section data-reveal className="ll-video">
          <div className="ll-section-title"><div><p className="ll-eyebrow"><span>KENALI LEBIH DEKAT</span><i />03</p><h2>Cerita di balik usaha.</h2><p>Video singkat untuk mengenal produk dan layanan kami.</p></div></div>
          <div className="ll-video-frame">{videoEmbed ? <iframe src={videoEmbed} title={`Video ${business.business_name}`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen /> : <video src={business.video_url} controls playsInline />}</div>
        </section>}
        <section className="ll-contact-band"><div><small>SIAP TERHUBUNG?</small><h2>Mulai percakapan hari ini.</h2></div>{waLink && <a className="ll-primary" href={waLink} target="_blank" rel="noreferrer">Pesan via WhatsApp <b>↗</b></a>}</section>
      </main>

      <footer className="ll-footer">
        <div className="ll-footer-about"><a className="ll-brand" href="#profil" onClick={(event) => { event.preventDefault(); nav('profil'); }}><span className="ll-brand-mark">L</span><span>LapakLink<small>PROFIL USAHA</small></span></a><p>{business.description || `${business.business_name} menghadirkan produk dan layanan untuk pelanggan.`}</p></div>
        <div className="ll-footer-links"><h3>Jelajahi</h3><button type="button" onClick={() => nav('profil')}>Profil usaha</button><button type="button" onClick={() => nav('informasi')}>Informasi</button>{photos.length > 0 && <button type="button" onClick={() => nav('galeri')}>Galeri</button>}{business.video_url && <button type="button" onClick={() => nav('video')}>Video</button>}</div>
        <div className="ll-footer-hours"><h3>Jam operasional</h3><p>{business.operating_hours || 'Silakan hubungi pemilik usaha untuk jadwal terbaru.'}</p><p>{address}</p></div>
        <div className="ll-footer-contact"><h3>Hubungi usaha</h3>{waLink && <a className="ll-primary" href={waLink} target="_blank" rel="noreferrer">WhatsApp <b>↗</b></a>}{business.maps_url && <a href={business.maps_url} target="_blank" rel="noreferrer">Lihat lokasi ↗</a>}<small>© {new Date().getFullYear()} {business.business_name}</small></div>
      </footer>
      <button className="ll-customizer-trigger" type="button" onClick={() => setCustomizerOpen((open) => !open)} aria-expanded={customizerOpen}><span>◉</span> Tampilan</button>
      {customizerOpen && <aside className="ll-customizer" aria-label="Theme and color customizer">
        <div className="ll-customizer-head"><div><small>LIVE PREVIEW</small><h2>Theme & Color</h2></div><button type="button" onClick={() => setCustomizerOpen(false)} aria-label="Tutup panel">×</button></div>
        <button className="ll-customizer-mode" type="button" onClick={() => setDarkMode((value) => !value)}>{darkMode ? 'Beralih ke Light Mode' : 'Beralih ke Dark Mode'}</button>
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
