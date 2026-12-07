import HeroContent from '../HeroContent';
import HeroMedia from '../HeroMedia';
import type { ProfileHeroProps } from '../types';

export default function TemaRapiGrid(props: ProfileHeroProps) {
  return <section id="profil" data-profile-section className="ll-layout-rapi-grid-hero ll-hero">
    <div className="ll-layout-rapi-grid-topline"><span>PROFIL BISNIS</span><i /><span>USAHA LOKAL</span></div>
    <HeroContent {...props} />
    <HeroMedia {...props} />
    <div className="ll-layout-rapi-grid-status"><b /><span>INFORMASI OPERASIONAL</span><strong>{props.priceRange || 'Hubungi untuk kisaran harga'}</strong></div>
  </section>;
}
