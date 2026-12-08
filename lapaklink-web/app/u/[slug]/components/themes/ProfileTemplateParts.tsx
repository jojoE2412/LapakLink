import type { ReactNode } from 'react';
import ScrollReveal from '../ScrollReveal';
import type { ColorSpec } from '@/lib/theme-palette';
import type { ProfileFact, ProfileTemplateData } from './types';

export function getProfileFacts(content: ProfileTemplateData): ProfileFact[] {
  return [
    {
      label: content.isProduct ? 'KISARAN HARGA' : 'KISARAN TARIF',
      value: content.priceRange || 'Hubungi pemilik',
      detail: 'Harga dapat dikonfirmasi melalui WhatsApp.',
      icon: 'Rp',
    },
    {
      label: content.isProduct ? 'JAM OPERASIONAL' : 'JADWAL LAYANAN',
      value: content.operatingHours || 'Hubungi pemilik',
      detail: 'Pastikan jadwal sebelum berkunjung.',
      icon: '◷',
    },
    {
      label: 'ALAMAT / AREA LAYANAN',
      value: content.address || 'Informasi lokasi tersedia melalui pemilik.',
      detail: content.mapsUrl ? 'Buka peta untuk petunjuk lokasi.' : 'Hubungi pemilik untuk detail lokasi.',
      href: content.mapsUrl || undefined,
      icon: '↗',
    },
  ];
}

export function PhotoTile({
  content,
  photo,
  index,
  onPhotoClick,
  featured = false,
}: {
  content: ProfileTemplateData;
  photo: string;
  index: number;
  onPhotoClick: (photo: string) => void;
  featured?: boolean;
}) {
  return (
    <button
      className={`ll-photo-tile${featured ? ' is-featured' : ''}`}
      type="button"
      onClick={() => onPhotoClick(photo)}
      aria-label={`Perbesar foto ${index + 1}`}
    >
      <img src={photo} alt={`${content.businessName} - foto ${index + 1}`} loading="lazy" />
      <span className="ll-photo-caption">
        <b>{content.isProduct ? content.priceRange || 'Tanya harga' : `FOTO 0${index + 1}`}</b>
        <small>{content.photoCaptions[index] || (content.isProduct ? 'DETAIL PRODUK' : 'LIHAT FOTO')}</small>
      </span>
    </button>
  );
}

export function VideoPlayer({
  content,
  title,
}: {
  content: ProfileTemplateData;
  title: string;
}) {
  return (
    <div className="ll-video-frame">
      {content.videoUrl ? content.videoEmbed ? (
        <iframe
          src={content.videoEmbed}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      ) : (
        <video src={content.videoUrl} controls playsInline />
      ) : (
        <div className="ll-video-empty">Video profil belum ditambahkan</div>
      )}
    </div>
  );
}

export function Reveal({
  children,
  className,
  delay = 0,
  motion,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  motion: { distance: number; duration: number; ease: [number, number, number, number] };
}) {
  return <ScrollReveal {...motion} className={className} delay={delay}>{children}</ScrollReveal>;
}

export function TemplateFooter({
  brand,
  content,
  palette,
  onNavigate,
  variant,
}: {
  brand: ReactNode;
  content: ProfileTemplateData;
  palette: ColorSpec;
  onNavigate: (section: string) => void;
  variant: string;
}) {
  return (
    <footer
      className={`ll-footer ll-template-footer ${variant}`}
      style={{ backgroundColor: palette.surfaceBg, borderColor: palette.borderColor, color: palette.textMain }}
    >
      <div className="ll-footer-about">
        {brand}
        <p>{content.description || `${content.businessName} menghadirkan produk dan layanan untuk pelanggan.`}</p>
      </div>
      <nav className="ll-footer-links" aria-label="Navigasi footer">
        <h3>Jelajahi</h3>
        {(['profil', 'informasi', 'galeri', 'video'] as const).map((section) => (
          <button key={section} type="button" onClick={() => onNavigate(section)}>
            {section[0].toUpperCase() + section.slice(1)}
          </button>
        ))}
      </nav>
      <div className="ll-footer-hours">
        <h3>Jam operasional</h3>
        <p>{content.operatingHours || 'Hubungi pemilik untuk jadwal terbaru.'}</p>
        <p>{content.address}</p>
      </div>
      <div className="ll-footer-contact">
        <h3>Hubungi usaha</h3>
        {content.waLink && <a className="ll-primary" href={content.waLink} target="_blank" rel="noreferrer">WhatsApp</a>}
        {content.mapsUrl && <a href={content.mapsUrl} target="_blank" rel="noreferrer">Lihat lokasi</a>}
        <small>© {new Date().getFullYear()} {content.businessName}</small>
      </div>
    </footer>
  );
}
