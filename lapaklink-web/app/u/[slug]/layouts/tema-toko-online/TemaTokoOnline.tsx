import HeroContent from '../HeroContent';
import HeroMedia from '../HeroMedia';
import type { ProfileHeroProps } from '../types';

export default function TemaTokoOnline(props: ProfileHeroProps) {
  return <section id="profil" data-profile-section className="ll-layout-toko-online-hero ll-hero">
    <div className="ll-layout-toko-online-shopLabel">LAPAK PILIHAN · KATALOG USAHA</div>
    <HeroMedia {...props} />
    <HeroContent {...props} />
    <div className="ll-layout-toko-online-quickStats"><span><b>01</b> Usaha lokal</span><span><b>↗</b> Pesan langsung</span><span><b>◷</b> Jam layanan</span></div>
  </section>;
}
