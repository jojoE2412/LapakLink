"use client";

import { useEffect, useRef, useState } from 'react';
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
  const [activeSectionId, setActiveSectionId] = useState('profil');
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const horizontalDeckRef = useRef<HTMLElement | null>(null);
  const galleryRef = useRef<HTMLDivElement | null>(null);
  const navigationAnimationRef = useRef<number | null>(null);
  const navigationSnapRef = useRef<HTMLElement | null>(null);

  const isProduct = business.business_type === 'product';
  const activeTheme = resolveTheme(business.theme);
  const horizontalPresentation = activeTheme === 'fashion-editorial' || activeTheme === 'premium-elegan';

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
  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/u/${business.slug}`
      : getProfileUrl(business.slug);

  const handleCopy = async (text: string, field: 'link' | 'wa') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Abaikan jika clipboard tidak diizinkan browser
    }
  };

  const animateScroll = (read: () => number, write: (value: number) => void, target: number, snapContainer: HTMLElement) => {
    if (navigationAnimationRef.current !== null) cancelAnimationFrame(navigationAnimationRef.current);
    navigationSnapRef.current?.classList.remove('is-programmatic-scrolling');
    navigationSnapRef.current = snapContainer;
    snapContainer.classList.add('is-programmatic-scrolling');
    const start = read();
    const distance = target - start;
    if (Math.abs(distance) < 1) {
      write(target);
      snapContainer.classList.remove('is-programmatic-scrolling');
      navigationSnapRef.current = null;
      return;
    }
    const duration = 1400;
    let startedAt: number | null = null;
    const tick = (time: number) => {
      if (startedAt === null) startedAt = time;
      const progress = Math.min(1, (time - startedAt) / duration);
      const eased = (1 - Math.cos(Math.PI * progress)) / 2;
      write(start + distance * eased);
      if (progress < 1) navigationAnimationRef.current = requestAnimationFrame(tick);
      else {
        navigationAnimationRef.current = null;
        window.setTimeout(() => {
          snapContainer.classList.remove('is-programmatic-scrolling');
          if (navigationSnapRef.current === snapContainer) navigationSnapRef.current = null;
        }, 120);
      }
    };
    navigationAnimationRef.current = requestAnimationFrame(tick);
  };

  const goToSection = (sectionId: string) => {
    const deck = horizontalDeckRef.current;
    if (!deck) return;
    const sections = Array.from(deck.querySelectorAll<HTMLElement>(':scope > section'));
    const targetSection = sections.find((section) => section.id === sectionId);
    if (!targetSection) return;
    setActiveSectionId(sectionId);
    if (horizontalPresentation) {
      animateScroll(() => deck.scrollLeft, (value) => { deck.scrollLeft = value; }, targetSection.offsetLeft - deck.offsetLeft, deck);
    } else {
      const headerBottom = document.querySelector<HTMLElement>('.profile-header')?.getBoundingClientRect().bottom ?? 72;
      const top = targetSection.getBoundingClientRect().top + window.scrollY - headerBottom;
      const scrollRoot = (document.scrollingElement || document.documentElement) as HTMLElement;
      animateScroll(() => scrollRoot.scrollTop, (value) => { scrollRoot.scrollTop = value; }, top, document.documentElement);
    }
  };

  const moveDeck = (direction: -1 | 1) => {
    const deck = horizontalDeckRef.current;
    if (!deck) return;
    const sections = Array.from(deck.querySelectorAll<HTMLElement>(':scope > section'));
    const currentIndex = Math.max(0, sections.findIndex((section) => section.id === activeSectionId));
    const target = sections[Math.min(sections.length - 1, Math.max(0, currentIndex + direction))];
    if (target) goToSection(target.id);
  };

  const movePhoto = (direction: -1 | 1) => {
    const gallery = galleryRef.current;
    if (!gallery) return;
    const cards = Array.from(gallery.querySelectorAll<HTMLElement>(':scope > button'));
    const nextIndex = Math.min(cards.length - 1, Math.max(0, activePhotoIndex + direction));
    const card = cards[nextIndex];
    if (!card) return;
    setActivePhotoIndex(nextIndex);
    gallery.scrollTo({ left: card.offsetLeft - gallery.offsetLeft, behavior: 'smooth' });
  };

  const goToPhoto = (index: number) => {
    const gallery = galleryRef.current;
    if (!gallery) return;
    const card = gallery.querySelectorAll<HTMLElement>(':scope > button')[index];
    if (!card) return;
    setActivePhotoIndex(index);
    gallery.scrollTo({ left: card.offsetLeft - gallery.offsetLeft, behavior: 'smooth' });
  };

  const syncPhotoIndex = (gallery: HTMLDivElement) => {
    const cards = Array.from(gallery.querySelectorAll<HTMLElement>(':scope > button'));
    const center = gallery.scrollLeft + gallery.clientWidth / 2;
    let closestIndex = 0;
    let closestDistance = Number.POSITIVE_INFINITY;
    cards.forEach((card, index) => {
      const cardCenter = card.offsetLeft - gallery.offsetLeft + card.offsetWidth / 2;
      const distance = Math.abs(center - cardCenter);
      if (distance < closestDistance) { closestDistance = distance; closestIndex = index; }
    });
    setActivePhotoIndex((current) => current === closestIndex ? current : closestIndex);
  };

  const photos = business.photo_urls || [];
  const galleryPhotos = photos.slice(0, 5);
  const lastSectionId = business.video_url ? 'video' : photos.length > 0 ? 'galeri' : 'informasi';

  useEffect(() => {
    const sections = document.querySelectorAll<HTMLElement>('[data-scroll-reveal]');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      sections.forEach((section) => section.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [activeTheme]);

  useEffect(() => {
    const deck = horizontalDeckRef.current;
    if (!deck) return;
    const sections = Array.from(deck.querySelectorAll<HTMLElement>(':scope > section'));
    const observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setActiveSectionId((visible.target as HTMLElement).id);
    }, { root: horizontalPresentation ? deck : null, threshold: [0.35, 0.55, 0.75] });
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [activeTheme, horizontalPresentation, photos.length, business.video_url]);

  useEffect(() => {
    if (horizontalPresentation) return;
    let settleTimer = 0;
    const settleOnNearestSection = () => {
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        if (navigationAnimationRef.current !== null) return;
        const deck = horizontalDeckRef.current;
        const header = document.querySelector<HTMLElement>('.profile-header');
        if (!deck || !header) return;
        const headerBottom = header.getBoundingClientRect().bottom;
        const sections = Array.from(deck.querySelectorAll<HTMLElement>(':scope > section'));
        const viewportBottom = window.innerHeight;
        const viewportHeight = Math.max(1, viewportBottom - headerBottom);
        const mostVisibleRatio = sections.reduce((maximum, section) => {
          if (section.offsetHeight > window.innerHeight * 1.15) return maximum;
          const rect = section.getBoundingClientRect();
          const visibleHeight = Math.max(0, Math.min(rect.bottom, viewportBottom) - Math.max(rect.top, headerBottom));
          return Math.max(maximum, visibleHeight / Math.max(1, section.offsetHeight));
        }, 0);
        if (mostVisibleRatio > 0.72 || mostVisibleRatio === 0) return;
        const nearest = sections
          .map((section) => ({ section, distance: Math.abs(section.getBoundingClientRect().top - headerBottom) }))
          .sort((a, b) => a.distance - b.distance)[0];
        if (nearest && nearest.distance > viewportHeight * 0.12) goToSection(nearest.section.id);
      }, 750);
    };
    window.addEventListener('scroll', settleOnNearestSection, { passive: true });
    return () => {
      window.clearTimeout(settleTimer);
      window.removeEventListener('scroll', settleOnNearestSection);
    };
  }, [horizontalPresentation, activeTheme, photos.length, business.video_url]);

  return (
    <div data-theme={activeTheme} className="profile-site">
      <header className="profile-header">
        <div className="profile-brand"><span className="profile-brand-mark">L</span><span>LapakLink</span></div>
        <div className="profile-header-actions">
          <nav className="profile-nav" aria-label="Navigasi halaman profil">
            <button type="button" onClick={() => goToSection('profil')} aria-current={activeSectionId === 'profil' ? 'page' : undefined}>Profil</button>
            <button type="button" onClick={() => goToSection('informasi')} aria-current={activeSectionId === 'informasi' ? 'page' : undefined}>Informasi</button>
            {photos.length > 0 && <button type="button" onClick={() => goToSection('galeri')} aria-current={activeSectionId === 'galeri' ? 'page' : undefined}>Galeri</button>}
            {business.video_url && <button type="button" onClick={() => goToSection('video')} aria-current={activeSectionId === 'video' ? 'page' : undefined}>Video</button>}
          </nav>
          {business.maps_url && <a className="profile-nav-link" href={business.maps_url} target="_blank" rel="noopener noreferrer">Lihat lokasi <span aria-hidden="true">↗</span></a>}
          <button type="button" className="profile-share" onClick={() => handleCopy(shareUrl, 'link')}>
            {copiedField === 'link' ? 'Link tersalin' : 'Salin link'}
          </button>
        </div>
      </header>

      {horizontalPresentation && (
        <div className="profile-deck-controls" aria-label="Navigasi bagian profil">
          <button type="button" onClick={() => moveDeck(-1)} aria-label="Bagian sebelumnya" disabled={activeSectionId === 'profil'}><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m15 18-6-6 6-6" /></svg></button>
          <button type="button" onClick={() => moveDeck(1)} aria-label="Bagian berikutnya" disabled={activeSectionId === lastSectionId}><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m9 18 6-6-6-6" /></svg></button>
        </div>
      )}

      <main
        ref={horizontalDeckRef}
        className="profile-main"
        data-presentation={horizontalPresentation ? 'horizontal' : 'vertical'}
      >
        <section className="profile-hero" id="profil">
          <div className="profile-hero-copy">
            <p className="profile-kicker"><span>{isProduct ? 'Produk / Toko' : 'Jasa / Layanan'}</span><i />{palette.label}</p>
            <h1>{business.business_name}</h1>
            {business.description && <p className="profile-description">{business.description}</p>}
            <div className="profile-actions">
              {waLink && <a className="profile-primary-action" href={waLink} target="_blank" rel="noopener noreferrer"><span aria-hidden="true">WhatsApp</span>{isProduct ? 'Pesan via WhatsApp' : 'Booking via WhatsApp'}</a>}
              {waNumber && <button type="button" className="profile-secondary-action" onClick={() => handleCopy(waNumber, 'wa')}>{copiedField === 'wa' ? 'Nomor tersalin' : 'Telepon / WhatsApp: ' + waNumber}</button>}
              {business.maps_url && <a className="profile-secondary-action profile-map-action" href={business.maps_url} target="_blank" rel="noopener noreferrer">Lihat Lokasi</a>}
            </div>
          </div>
          <aside className="profile-hero-aside">
            <span className="profile-aside-caption">Profil usaha</span>
            <span className="profile-aside-rule" />
            <strong>{business.business_name}</strong>
            <span>{isProduct ? 'Produk pilihan untuk keseharian' : 'Layanan untuk kebutuhan Anda'}</span>
            <small>LapakLink / {business.slug}</small>
          </aside>
        </section>

        <section className="profile-facts" id="informasi" aria-label="Informasi usaha" data-scroll-reveal>
          <div className="profile-facts-heading"><span>Informasi usaha</span><span>01 — 03</span></div>
          <dl>
            <div><dt>{isProduct ? 'Kisaran harga' : 'Kisaran tarif'}</dt><dd>{business.price_range || '-'}</dd></div>
            <div><dt>{isProduct ? 'Jam operasional' : 'Jadwal layanan'}</dt><dd>{business.operating_hours || '-'}</dd></div>
            <div><dt>Alamat / area layanan</dt><dd>{displayAddress}</dd></div>
          </dl>
        </section>

        {photos.length > 0 && (
          <section className="profile-gallery" id="galeri" data-scroll-reveal>
            <div className="profile-section-heading">
              <div><p>Ruang visual</p><h2>{isProduct ? 'Produk dalam sorotan' : 'Karya dan portofolio'}</h2></div>
              <span>{String(galleryPhotos.length).padStart(2, '0')} <small>foto</small></span>
            </div>
            <div className={`profile-gallery-frame${galleryPhotos.length > 1 ? ' is-carousel' : ''}`} data-count={galleryPhotos.length}>
            <div ref={galleryRef} className="profile-photo-grid" data-count={galleryPhotos.length} onScroll={(event) => syncPhotoIndex(event.currentTarget)}>
              {galleryPhotos.map((url, index) => (
                <button key={url + '-' + index} type="button" onClick={() => setSelectedPhoto(url)} aria-label={'Perbesar foto ' + (index + 1)}>
                  <img src={url} alt={business.business_name + ' - foto ' + (index + 1)} loading="lazy" />
                  <span aria-hidden="true">Lihat foto ↗</span>
                </button>
              ))}
            </div>
            {galleryPhotos.length > 1 && (
              <>
                <button className="profile-gallery-arrow is-prev" type="button" onClick={() => movePhoto(-1)} disabled={activePhotoIndex === 0} aria-label="Foto sebelumnya"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m15 18-6-6 6-6" /></svg></button>
                <button className="profile-gallery-arrow is-next" type="button" onClick={() => movePhoto(1)} disabled={activePhotoIndex === galleryPhotos.length - 1} aria-label="Foto berikutnya"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m9 18 6-6-6-6" /></svg></button>
                <div className="profile-gallery-dots" aria-label="Pilih foto">
                  {galleryPhotos.map((_, index) => <button key={index} type="button" aria-label={`Tampilkan foto ${index + 1}`} aria-current={activePhotoIndex === index ? 'true' : undefined} onClick={() => goToPhoto(index)} />)}
                </div>
              </>
            )}
            </div>
          </section>
        )}

        {business.video_url && (
          <section className="profile-video" id="video" data-scroll-reveal>
            <div className="profile-section-heading"><div><p>Kenali lebih dekat</p><h2>Video profil</h2></div></div>
            <div className="profile-video-frame">
              {youtubeEmbed ? <div className="profile-video-ratio"><iframe src={youtubeEmbed} title={'Video ' + business.business_name} allowFullScreen /></div> : <video src={business.video_url} controls playsInline />}
            </div>
          </section>
        )}
      </main>

      <footer className="profile-footer">
        <div className="profile-brand"><span className="profile-brand-mark">L</span><span>{business.business_name}</span></div>
        <span>Profil usaha dibuat dengan LapakLink</span>
      </footer>

      {selectedPhoto && (
        <div className="profile-lightbox" role="dialog" aria-modal="true" aria-label="Pratinjau foto usaha" onClick={() => setSelectedPhoto(null)}>
          <button type="button" onClick={() => setSelectedPhoto(null)}>Tutup <span aria-hidden="true">×</span></button>
          <img src={selectedPhoto} alt={'Foto usaha ' + business.business_name} onClick={(event) => event.stopPropagation()} />
        </div>
      )}
    </div>
  );
}
