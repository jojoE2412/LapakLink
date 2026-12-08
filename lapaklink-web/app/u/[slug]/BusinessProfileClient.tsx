"use client";

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { resolveTheme } from './themes';
import { getProfileUrl } from '@/lib/url';
import TemaStandar from './layouts/tema-standar/TemaStandar';
import TemaElegan from './layouts/tema-elegan/TemaElegan';
import TemaHangat from './layouts/tema-hangat/TemaHangat';
import TemaNatural from './layouts/tema-natural/TemaNatural';
import TemaTokoOnline from './layouts/tema-toko-online/TemaTokoOnline';
import TemaRamaiGaul from './layouts/tema-ramai-gaul/TemaRamaiGaul';
import TemaRapiGrid from './layouts/tema-rapi-grid/TemaRapiGrid';
import ShellStandar from './components/themes/TemaStandar';
import ShellElegan from './components/themes/TemaElegan';
import ShellHangat from './components/themes/TemaHangat';
import ShellNatural from './components/themes/TemaNatural';
import ShellTokoOnline from './components/themes/TemaTokoOnline';
import ShellRamaiGaul from './components/themes/TemaRamaiGaul';
import ShellRapiGrid from './components/themes/TemaRapiGrid';
import ScrollReveal from './components/ScrollReveal';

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
  { id: 'midnight-blue', name: 'Midnight Blue', dark: '#0F172A', accent: '#38BDF8', accentText: '#0369A1', ink: '#0B1F35', muted: '#40566E', onAccent: '#082F49', onDark: '#FFFFFF', paper: '#FFFFFF', soft: '#E0F2FE' },
  { id: 'burgundy-rose', name: 'Burgundy Rose', dark: '#881337', accent: '#F43F5E', accentText: '#BE123C', ink: '#3F0D1E', muted: '#71505A', onAccent: '#4C0519', onDark: '#FFFFFF', paper: '#FFF1F2', soft: '#FFE4E6' },
  { id: 'emerald-forest', name: 'Emerald Forest', dark: '#047857', accent: '#34D399', accentText: '#047857', ink: '#052E25', muted: '#37584E', onAccent: '#022C22', onDark: '#FFFFFF', paper: '#F0FDF4', soft: '#A7F3D0' },
  { id: 'lavender-night', name: 'Lavender Night', dark: '#3B0764', accent: '#C084FC', accentText: '#7E22CE', ink: '#261038', muted: '#5D4B69', onAccent: '#2E1065', onDark: '#FFFFFF', paper: '#FFFFFF', soft: '#F3E8FF' },
  { id: 'mocha-cream', name: 'Mocha Cream', dark: '#78350F', accent: '#D6A56D', accentText: '#78350F', ink: '#271512', muted: '#655446', onAccent: '#271512', onDark: '#FFFFFF', paper: '#FEF3C7', soft: '#FDE68A' },
  { id: 'sunset-orange', name: 'Sunset Orange', dark: '#9A3412', accent: '#FB923C', accentText: '#C2410C', ink: '#431407', muted: '#754A37', onAccent: '#431407', onDark: '#FFFFFF', paper: '#FFF7ED', soft: '#FED7AA' },
  { id: 'monochrome', name: 'Monochrome', dark: '#09090B', accent: '#71717A', accentText: '#52525B', ink: '#18181B', muted: '#52525B', onAccent: '#FFFFFF', onDark: '#FFFFFF', paper: '#FFFFFF', soft: '#E4E4E7' },
] as const;
type ColorId = (typeof COLORS)[number]['id'];

function getBusinessOpenStatus(hours: string): boolean | null {
  const text = (hours || '').toLowerCase();
  if (!text || /tutup|libur|janji temu/i.test(text)) return null;
  const dayIds: Record<string, number> = { minggu: 0, senin: 1, selasa: 2, rabu: 3, kamis: 4, jumat: 5, sabtu: 6 };
  const days = Object.keys(dayIds);
  const range = text.match(/(minggu|senin|selasa|rabu|kamis|jumat|sabtu)\s*(?:-|â€“|sampai)\s*(minggu|senin|selasa|rabu|kamis|jumat|sabtu)/i);
  const weekday = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', weekday: 'long' }).format(new Date()).toLowerCase();
  const currentDay = dayIds[weekday];
  if (range && currentDay !== undefined) {
    const start = dayIds[range[1].toLowerCase()];
    const end = dayIds[range[2].toLowerCase()];
    const allowed = start <= end ? days.slice(start, end + 1) : [...days.slice(start), ...days.slice(0, end + 1)];
    if (!allowed.includes(weekday)) return false;
  } else if (days.some((day) => new RegExp(`\\b${day}\\b`).test(text)) && !/setiap hari|senin\s*[-â€“]\s*minggu/i.test(text)) {
    return null;
  }

  const times = [...text.matchAll(/(\d{1,2})(?:[.:](\d{2}))?\s*(pagi|siang|sore|malam|mlm|am|pm)?/gi)];
  if (times.length < 2) return null;
  const toMinutes = (match: RegExpMatchArray) => {
    let hour = Number(match[1]);
    const minute = Number(match[2] || 0);
    const period = (match[3] || '').toLowerCase();
    if (period === 'pagi' || period === 'am') hour %= 12;
    else if (['siang', 'sore', 'malam', 'mlm', 'pm'].includes(period)) {
      hour %= 12;
      if (period !== 'malam' && period !== 'mlm' || hour !== 0) hour += 12;
    }
    if (hour > 23 || minute > 59) return null;
    return hour * 60 + minute;
  };
  const open = toMinutes(times[times.length - 2]);
  const close = toMinutes(times[times.length - 1]);
  if (open === null || close === null) return null;
  const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  const currentMinutes = Number(clock.find((part) => part.type === 'hour')?.value || 0) * 60 + Number(clock.find((part) => part.type === 'minute')?.value || 0);
  return close < open ? currentMinutes >= open || currentMinutes < close : currentMinutes >= open && currentMinutes < close;
}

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
  const palette = COLORS.find((item) => item.id === color) || COLORS[0];
  const [shopSearch, setShopSearch] = useState('');
  const [isOpen, setIsOpen] = useState<boolean | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const galleryRailRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      const savedColor = window.localStorage.getItem(`lapaklink:${business.slug}:color`);
      const savedLayout = window.localStorage.getItem(`lapaklink:${business.slug}:layout`);
      if (validLayout(params.get('layout'))) setLayout(params.get('layout') as LayoutId);
      else if (validLayout(savedLayout)) setLayout(savedLayout);
      if (validColor(params.get('color'))) setColor(params.get('color') as ColorId);
      else if (validColor(savedColor)) setColor(savedColor);
      setPreferencesReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [business.slug, business.theme]);

  useEffect(() => {
    const previousBackground = document.body.style.background;
    document.body.style.background = darkMode ? palette.dark : palette.soft;
    return () => { document.body.style.background = previousBackground; };
  }, [darkMode, palette.dark, palette.soft]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDarkMode(window.localStorage.getItem(`lapaklink:${business.slug}:mode`) === 'dark'), 0);
    return () => window.clearTimeout(timer);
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
    const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-profile-section]'));
    const revealItems = Array.from(document.querySelectorAll<HTMLElement>(
      '[data-reveal],.ll-section-intro,.ll-section-title,.ll-facts article,.ll-info-note,.ll-gallery-grid button,.ll-video-frame,.ll-promise-grid article,.ll-contact-band>*,.ll-hero-copy>*,.ll-hero-aside',
    ));
    const observer = new IntersectionObserver((entries) => {
      const current = entries.filter((entry) => entry.isIntersecting && sections.includes(entry.target as HTMLElement)).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (current) setActiveSection((current.target as HTMLElement).id);
      entries.forEach((entry) => {
        if (entry.isIntersecting) (entry.target as HTMLElement).classList.add('is-visible');
        else (entry.target as HTMLElement).classList.remove('is-visible');
      });
    }, { threshold: [0.25, 0.5, 0.75] });
    [...sections, ...revealItems].forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [layout]);

  useEffect(() => {
    const refreshStatus = () => setIsOpen(getBusinessOpenStatus(business.operating_hours));
    refreshStatus();
    const timer = window.setInterval(refreshStatus, 60_000);
    return () => window.clearInterval(timer);
  }, [business.operating_hours]);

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
  const photos = (business.photo_urls || []).filter(Boolean).slice(0, 5);
  const galleryItems = photos.map((url, index) => ({ url, index }));
  const address = business.address || business.location || '';
  const phone = normalizeWhatsApp(business.whatsapp_number);
  const waText = encodeURIComponent(`Halo ${business.business_name}, saya melihat profil usaha Anda di LapakLink dan ingin ${isProduct ? 'memesan produk' : 'bertanya tentang layanan'}.`);
  const waLink = phone ? `https://wa.me/${phone}?text=${waText}` : null;
  const videoEmbed = business.video_url ? getYouTubeEmbedUrl(business.video_url) : null;
  const searchTargets = [
    { section: 'profil', title: business.business_name, text: `${business.business_name} ${business.description || ''}` },
    { section: 'informasi', title: 'Harga dan jam layanan', text: `${business.price_range} ${business.operating_hours} ${address}` },
    ...(photos.length ? [{ section: 'galeri', title: isProduct ? 'Katalog produk' : 'Galeri portofolio', text: `${business.business_name} ${business.description || ''}` }] : []),
    ...(business.video_url ? [{ section: 'video', title: 'Video profil', text: business.business_name }] : []),
  ];
  const searchMatches = shopSearch.trim()
    ? searchTargets.filter((target) => `${target.title} ${target.text}`.toLowerCase().includes(shopSearch.trim().toLowerCase()))
    : [];
  const shareUrl = typeof window !== 'undefined' ? window.location.href : getProfileUrl(business.slug);
  const cssVars = {
    '--ll-dark': palette.dark,
    '--ll-accent': palette.accent,
    '--ll-accent-ink': darkMode ? palette.accent : palette.accentText,
    '--ll-ink': darkMode ? '#F8FAFC' : palette.ink,
    '--ll-muted': darkMode ? '#CBD5E1' : palette.muted,
    '--ll-on-accent': palette.onAccent,
    '--ll-on-dark': palette.onDark,
    '--ll-paper': palette.paper,
    '--ll-soft': palette.soft,
    '--ll-page': darkMode ? `color-mix(in srgb, ${palette.dark} 28%, #09090B)` : `color-mix(in srgb, ${palette.dark} 5%, ${palette.paper})`,
    '--ll-surface': darkMode ? `color-mix(in srgb, ${palette.dark} 70%, #18181B)` : palette.paper,
    '--ll-card': darkMode ? `color-mix(in srgb, ${palette.dark} 52%, #27272A)` : `color-mix(in srgb, ${palette.paper} 94%, ${palette.soft})`,
    '--ll-line': darkMode ? '#ffffff35' : `color-mix(in srgb, ${palette.dark} 18%, transparent)`,
    '--ll-page-glow': `color-mix(in srgb, ${palette.accent} 24%, transparent)`,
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
  const ThemeShell = {
    'tema-standar': ShellStandar,
    'tema-elegan': ShellElegan,
    'tema-hangat': ShellHangat,
    'tema-natural': ShellNatural,
    'tema-toko-online': ShellTokoOnline,
    'tema-ramai-gaul': ShellRamaiGaul,
    'tema-rapi-grid': ShellRapiGrid,
  }[layout];

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch { /* clipboard may be unavailable in an insecure context */ }
  };

  const nav = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const scrollGallery = (direction: -1 | 1) => {
    const rail = galleryRailRef.current;
    if (rail) rail.scrollBy({ left: direction * Math.max(280, rail.clientWidth * 0.78), behavior: 'smooth' });
  };

  const brand = <a className="ll-brand" href="#profil" onClick={(event) => { event.preventDefault(); nav('profil'); }} aria-label="LapakLink beranda"><span className="ll-brand-mark">L</span><span>LapakLink<small>PROFIL USAHA</small></span></a>;
  const navItems: [string, string][] = [['profil', 'Profil'], ['informasi', 'Informasi'], ['galeri', layout === 'tema-toko-online' ? 'Katalog' : 'Galeri'], ['video', 'Video']];
  const navigation = <nav className="ll-nav" aria-label="Navigasi profil" ref={navRef}><span className="ll-nav-pill" aria-hidden="true" style={{ transform: `translateX(${navPill.left}px)`, width: navPill.width }} />{navItems.map(([id, label]) => <button key={id} data-section={id} className={activeSection === id ? 'is-active' : ''} onClick={() => nav(id)} type="button">{label}</button>)}</nav>;
  const actions = <>{layout === 'tema-rapi-grid' && <span className={`ll-open-status ${isOpen === true ? 'is-open' : isOpen === false ? 'is-closed' : ''}`}>{isOpen === true ? 'BUKA SEKARANG' : isOpen === false ? 'SEDANG TUTUP' : 'JAM OPERASIONAL'}</span>}{layout === 'tema-toko-online' && <div className="ll-shop-search"><input value={shopSearch} onChange={(event) => setShopSearch(event.target.value)} placeholder="Cari profil, harga, lokasi..." aria-label="Cari informasi profil" />{searchMatches.length > 0 && <div className="ll-shop-search-results">{searchMatches.map((match) => <button key={match.section} type="button" onClick={() => { nav(match.section); setShopSearch(''); }}>{match.title}</button>)}</div>}</div>}<button className="ll-mode-toggle" type="button" onClick={() => setDarkMode((value) => !value)} aria-label={darkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}>{darkMode ? 'Mode terang' : 'Mode gelap'}</button>{business.maps_url && <a href={business.maps_url} target="_blank" rel="noreferrer">Lihat lokasi</a>}<button type="button" onClick={copyLink}>{copied ? 'Tersalin' : 'Salin link'}</button></>;
  const hero = <HeroLayout {...heroProps} />;
  const category = layout === 'tema-toko-online' ? <nav className="ll-category-strip" aria-label="Akses cepat"><button type="button" onClick={() => nav('galeri')}><span>01</span><b>{isProduct ? 'Katalog' : 'Portofolio'}</b></button><button type="button" onClick={() => nav('informasi')}><span>02</span><b>Kisaran harga</b></button><button type="button" onClick={() => nav('informasi')}><span>03</span><b>Jam layanan</b></button><button type="button" onClick={() => nav('informasi')}><span>04</span><b>Lokasi usaha</b></button></nav> : null;
  const information = (
    <div className="ll-information">
      <ScrollReveal className="ll-section-intro" delay={0}>
        <p className="ll-eyebrow"><span>INFORMASI USAHA</span><i />01</p>
        <h2>Hal penting,<br /><em>langsung terlihat.</em></h2>
        <p>Rencanakan kunjungan atau hubungi pemilik usaha dengan informasi berikut.</p>
      </ScrollReveal>
      <div className="ll-facts">
        {[
          <><small>{isProduct ? 'KISARAN HARGA' : 'KISARAN TARIF'}</small><strong>{business.price_range || 'Hubungi pemilik'}</strong><i>Harga dapat dikonfirmasi melalui WhatsApp</i></>,
          <><small>{isProduct ? 'JAM OPERASIONAL' : 'JADWAL LAYANAN'}</small><strong>{business.operating_hours || 'Hubungi pemilik'}</strong><i>Silakan pastikan jadwal sebelum berkunjung</i></>,
          <><small>ALAMAT / AREA LAYANAN</small><strong>{address || 'Informasi lokasi tersedia melalui pemilik'}</strong>{business.maps_url ? <a href={business.maps_url} target="_blank" rel="noreferrer">Buka Google Maps</a> : <i>Hubungi untuk detail lokasi</i>}</>,
        ].map((content, index) => (
          <ScrollReveal className="ll-fact-reveal" delay={0.08 * (index + 1)} key={index}>
            <article data-reveal><span className="ll-fact-icon">0{index + 1}</span>{content}</article>
          </ScrollReveal>
        ))}
      </div>
      <ScrollReveal className="ll-info-note" delay={0.24}>
        <span>INFO</span>
        <p><b>Butuh bantuan lebih lanjut?</b> Pemilik usaha siap membantu menjawab pertanyaan dan kebutuhan Anda.</p>
        {waLink && <a href={waLink} target="_blank" rel="noreferrer">Hubungi usaha</a>}
      </ScrollReveal>
    </div>
  );
  const promises = layout === 'tema-rapi-grid' ? <section className="ll-promises" id="keunggulan"><div className="ll-section-title" data-reveal><div><p className="ll-eyebrow"><span>JANJI KAMI</span><i />04</p><h2>Keunggulan kami.</h2><p>Layanan yang jelas, mudah dijangkau, dan langsung dari pemilik usaha.</p></div></div><div className="ll-promise-grid"><article data-reveal><span>01</span><h3>Kontak langsung</h3><p>Hubungi pemilik usaha melalui WhatsApp.</p></article><article data-reveal><span>02</span><h3>Informasi terbuka</h3><p>Kisaran harga, jam, dan lokasi ditampilkan dengan jelas.</p></article><article data-reveal><span>03</span><h3>Profil terkurasi</h3><p>Foto dan cerita usaha tersedia dalam satu halaman.</p></article></div></section> : null;
  const gallery = (
    <section id="galeri" data-profile-section className="ll-gallery">
      <ScrollReveal className="ll-section-title" delay={0}>
        <div><p className="ll-eyebrow"><span>{layout === 'tema-toko-online' ? 'KATALOG USAHA' : 'CATATAN VISUAL'}</span><i />02</p><h2>{isProduct ? 'Pilihan yang menarik perhatian.' : 'Hasil kerja, dengan cerita.'}</h2><p>{photos.length ? 'Ketuk foto untuk melihat detail lebih dekat.' : 'Foto portofolio belum ditambahkan.'}</p></div>
        <span className="ll-count">{String(photos.length).padStart(2, '0')} <small>FOTO</small></span>
      </ScrollReveal>
      {layout === 'tema-natural' && photos.length > 1 && (
        <div className="ll-gallery-controls">
          <button type="button" onClick={() => scrollGallery(-1)} aria-label="Foto sebelumnya">&lt;</button>
          <button type="button" onClick={() => scrollGallery(1)} aria-label="Foto berikutnya">&gt;</button>
        </div>
      )}
      <ScrollReveal className={`ll-gallery-grid count-${photos.length}`} delay={0.08}>
        <div ref={galleryRailRef} className={`ll-gallery-grid-inner count-${photos.length}`}>
          {galleryItems.map(({ url: photo, index }) => (
            <button key={`${photo}-${index}`} data-reveal type="button" onClick={() => setSelectedPhoto(photo)} aria-label={`Perbesar foto ${index + 1}`}>
              <img src={photo} alt={`${business.business_name} - portofolio ${index + 1}`} loading="lazy" />
              <span className={layout === 'tema-toko-online' ? 'll-gallery-caption is-shop' : 'll-gallery-caption'}>
                {layout === 'tema-toko-online' && <strong className="ll-product-price">{business.price_range || 'Tanya harga'}</strong>}
                <b>{layout === 'tema-toko-online' ? 'Lihat detail' : `Foto 0${index + 1} - Perbesar`}</b>
              </span>
            </button>
          ))}
        </div>
      </ScrollReveal>
    </section>
  );
  const video = (
    <div className="ll-video">
      <ScrollReveal className="ll-section-title" delay={0}>
        <div><p className="ll-eyebrow"><span>KENALI LEBIH DEKAT</span><i />03</p><h2>Cerita di balik usaha.</h2><p>Video singkat untuk mengenal produk dan layanan kami.</p></div>
      </ScrollReveal>
      <div className="ll-video-content">
        <ScrollReveal className="ll-video-frame" delay={0.08}>
          {business.video_url ? videoEmbed ? <iframe src={videoEmbed} title={`Video ${business.business_name}`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen /> : <video src={business.video_url} controls playsInline /> : <div className="ll-video-empty">Video profil belum ditambahkan</div>}
        </ScrollReveal>
        <ScrollReveal className="ll-video-summary" delay={0.16}>
          <small>CATATAN USAHA</small>
          <h3>{business.business_name}</h3>
          <p>{business.description || 'Kenali lebih dekat produk dan layanan dari usaha lokal ini.'}</p>
          <div><b>Jam layanan</b><span>{business.operating_hours || 'Hubungi pemilik untuk jadwal'}</span></div>
          <div><b>Area usaha</b><span>{address || 'Hubungi pemilik untuk informasi lokasi'}</span></div>
          {waLink && <a className="ll-primary" href={waLink} target="_blank" rel="noreferrer">Pesan via WhatsApp</a>}
        </ScrollReveal>
      </div>
    </div>
  );
  const contact = <section className="ll-contact-band"><div><small>SIAP TERHUBUNG?</small><h2>Mulai percakapan hari ini.</h2></div>{waLink && <a className="ll-primary" href={waLink} target="_blank" rel="noreferrer">Pesan via WhatsApp </a>}</section>;
  const footer = <footer className="ll-footer"><div className="ll-footer-about">{brand}<p>{business.description || `${business.business_name} menghadirkan produk dan layanan untuk pelanggan.`}</p></div><div className="ll-footer-links"><h3>Jelajahi</h3><button type="button" onClick={() => nav('profil')}>Profil usaha</button><button type="button" onClick={() => nav('informasi')}>Informasi</button>{photos.length > 0 && <button type="button" onClick={() => nav('galeri')}>Galeri</button>}{business.video_url && <button type="button" onClick={() => nav('video')}>Video</button>}</div><div className="ll-footer-hours"><h3>Jam operasional</h3><p>{business.operating_hours || 'Silakan hubungi pemilik usaha untuk jadwal terbaru.'}</p><p>{address}</p></div><div className="ll-footer-contact"><h3>Hubungi usaha</h3>{waLink && <a className="ll-primary" href={waLink} target="_blank" rel="noreferrer">WhatsApp </a>}{business.maps_url && <a href={business.maps_url} target="_blank" rel="noreferrer">Lihat lokasi</a>}<small>© {new Date().getFullYear()} {business.business_name}</small></div></footer>;

  return <div className="ll-site" data-layout={layout} data-mode={darkMode ? 'dark' : 'light'} data-legacy-theme={legacyTheme} style={cssVars}>
    <ThemeShell brand={brand} navigation={navigation} actions={actions} hero={hero} category={category} information={information} promises={promises} gallery={gallery} video={video} contact={contact} footer={footer} />
    <button className="ll-customizer-trigger" type="button" onClick={() => setCustomizerOpen((open) => !open)} aria-expanded={customizerOpen}><span>01</span> Tampilan</button>
    {customizerOpen && <aside className="ll-customizer" aria-label="Theme and color customizer"><div className="ll-customizer-head"><div><small>LIVE PREVIEW</small><h2>Theme & Color</h2></div><button type="button" onClick={() => setCustomizerOpen(false)} aria-label="Tutup panel">×</button></div><button className="ll-customizer-mode" type="button" onClick={() => setDarkMode((value) => !value)}>{darkMode ? 'Beralih ke Light Mode' : 'Beralih ke Dark Mode'}</button><label>Layout profil<select value={layout} onChange={(event) => { if (validLayout(event.target.value)) setLayout(event.target.value); }}>{LAYOUTS.map((item) => <option key={item.id} value={item.id}>{item.name} — {item.note}</option>)}</select></label><fieldset><legend>Warna dominan</legend><div className="ll-color-options">{COLORS.map((item) => <button key={item.id} type="button" className={color === item.id ? 'selected' : ''} onClick={() => setColor(item.id)} aria-label={item.name} title={item.name}><i style={{ background: `linear-gradient(135deg,${item.dark} 0 50%,${item.accent} 50% 75%,${item.paper} 75%)` }} /><span>{item.name}</span>{color === item.id && <b>OK</b>}</button>)}</div></fieldset><p className="ll-customizer-foot">Pilihan disimpan di browser ini dan tercermin pada URL.</p></aside>}
    {selectedPhoto && <div className="ll-lightbox" role="dialog" aria-modal="true" aria-label="Pratinjau foto usaha" onClick={() => setSelectedPhoto(null)}><button type="button" onClick={() => setSelectedPhoto(null)} aria-label="Tutup pratinjau">×</button><img src={selectedPhoto} alt={`Foto ${business.business_name}`} onClick={(event) => event.stopPropagation()} /></div>}
  </div>;
}
