import HeroContent from '../HeroContent';
import HeroMedia from '../HeroMedia';
import type { ProfileHeroProps } from '../types';

export default function TemaElegan(props: ProfileHeroProps) {
  return <section id="profil" data-profile-section className="ll-layout-elegan-hero ll-hero">
    <div className="ll-layout-elegan-masthead">LAPAKLINK <i /> JOURNAL OF LOCAL FINDS</div>
    <HeroMedia {...props} />
    <HeroContent {...props} />
    <span className="ll-layout-elegan-edition">EST. LOCAL · VOL. 01</span>
  </section>;
}
