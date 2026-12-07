import HeroContent from '../HeroContent';
import HeroMedia from '../HeroMedia';
import type { ProfileHeroProps } from '../types';

export default function TemaRamaiGaul(props: ProfileHeroProps) {
  return <section id="profil" data-profile-section className="ll-layout-ramai-gaul-hero ll-hero">
    <div className="ll-layout-ramai-gaul-burst" aria-hidden="true">✳</div>
    <HeroContent {...props} />
    <HeroMedia {...props} />
    <div className="ll-layout-ramai-gaul-stamp">PILIHAN<br />LOKAL!</div>
    <div className="ll-layout-ramai-gaul-bottomTag">GOOD STUFF. GREAT PEOPLE. LOCAL BUSINESS.</div>
  </section>;
}
