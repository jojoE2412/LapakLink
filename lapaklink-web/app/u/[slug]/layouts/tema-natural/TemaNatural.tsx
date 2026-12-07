import HeroContent from '../HeroContent';
import HeroMedia from '../HeroMedia';
import type { ProfileHeroProps } from '../types';

export default function TemaNatural(props: ProfileHeroProps) {
  return <section id="profil" data-profile-section className="ll-layout-natural-hero ll-hero">
    <div className="ll-layout-natural-leafMark" aria-hidden="true">✳</div>
    <HeroMedia {...props} />
    <HeroContent {...props} />
    <div className="ll-layout-natural-wave" aria-hidden="true" />
  </section>;
}
