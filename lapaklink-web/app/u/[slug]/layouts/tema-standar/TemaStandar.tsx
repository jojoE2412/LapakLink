import HeroContent from '../HeroContent';
import HeroMedia from '../HeroMedia';
import type { ProfileHeroProps } from '../types';

export default function TemaStandar(props: ProfileHeroProps) {
  return <section id="profil" data-profile-section className="ll-layout-standar-hero ll-hero">
    <div className="ll-layout-standar-glow" aria-hidden="true" />
    <HeroContent {...props} />
    <HeroMedia {...props} />
    <div className="ll-hero-bottom"><span>SCROLL UNTUK MENJELAJAH</span><b>⌄</b><span>01 — PROFIL</span></div>
  </section>;
}
