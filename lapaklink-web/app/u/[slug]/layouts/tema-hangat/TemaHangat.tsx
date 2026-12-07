import HeroContent from '../HeroContent';
import HeroMedia from '../HeroMedia';
import type { ProfileHeroProps } from '../types';

export default function TemaHangat(props: ProfileHeroProps) {
  return <section id="profil" data-profile-section className="ll-layout-hangat-hero ll-hero">
    <div className="ll-layout-hangat-warm-label">DIBUAT DENGAN SEPENUH HATI</div>
    <HeroContent {...props} />
    <HeroMedia {...props} />
    <div className="ll-layout-hangat-scribble" aria-hidden="true">✳</div>
  </section>;
}
