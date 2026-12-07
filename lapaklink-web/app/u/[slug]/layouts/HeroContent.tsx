import type { ProfileHeroProps } from './types';

export default function HeroContent(props: ProfileHeroProps) {
  const { businessName, description, location, themeLabel, isProduct, phone, mapsUrl, waLink } = props;
  return (
    <div className="ll-hero-copy">
      <p className="ll-eyebrow"><span>{isProduct ? 'PRODUK PILIHAN' : 'JASA TERPERCAYA'}</span><i />{themeLabel}</p>
      <p className="ll-overline">Usaha lokal · {location || 'Indonesia'}</p>
      <h1>{businessName}</h1>
      <p className="ll-description">{description || 'Temukan informasi usaha dan cara menghubungi kami di halaman ini.'}</p>
      <div className="ll-cta-row">
        {waLink && <a className="ll-primary" href={waLink} target="_blank" rel="noreferrer"><span>WhatsApp</span>{isProduct ? 'Pesan sekarang' : 'Tanya layanan'} <b>↗</b></a>}
        {phone && <a className="ll-ghost" href={`tel:+${phone}`}>Telepon <span>+{phone}</span></a>}
        {mapsUrl && <a className="ll-ghost ll-mobile-map" href={mapsUrl} target="_blank" rel="noreferrer">Lihat lokasi ↗</a>}
      </div>
      <div className="ll-trustline"><span className="ll-live-dot" /> Informasi langsung dari pemilik usaha</div>
    </div>
  );
}
