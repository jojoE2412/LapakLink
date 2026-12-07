import type { ProfileHeroProps } from './types';

export default function HeroMedia({ businessName, priceRange, photoUrl, onPhotoClick }: ProfileHeroProps) {
  return (
    <aside className="ll-hero-aside">
      {photoUrl ? (
        <button className="ll-cover-photo" type="button" onClick={() => onPhotoClick(photoUrl)} aria-label="Perbesar foto utama">
          <img src={photoUrl} alt={`${businessName} — foto utama`} />
          <span>PORTOFOLIO <b>↗</b></span>
        </button>
      ) : (
        <div className="ll-cover-monogram"><span>{businessName.slice(0, 1).toUpperCase()}</span><small>USAHA LOKAL</small></div>
      )}
      <div className="ll-aside-caption"><span>KENALI USAHA</span><b>{businessName}</b><small>{priceRange || 'Hubungi untuk informasi'}</small></div>
    </aside>
  );
}
