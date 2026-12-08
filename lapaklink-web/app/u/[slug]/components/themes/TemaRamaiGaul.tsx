import type { ThemeShellProps } from './types';

export default function TemaRamaiGaul({ brand, navigation, actions, hero, category, information, promises, gallery, video, contact, footer }: ThemeShellProps) {
  return <div className="ll-theme-shell ll-shell-playful">
    <div className="ll-playful-ticker">USAHA LOKAL, CERITA BESAR <span>âœ³</span> TEMUKAN FAVORITMU <span>âœ³</span> HUBUNGI LANGSUNG</div>
    <header className="ll-header ll-header-playful"><div className="ll-shell-brand">{brand}</div><div className="ll-playful-nav">{navigation}</div><div className="ll-header-actions ll-shell-actions">{actions}</div></header>
    <main className="ll-main ll-main-playful"><div className="ll-screen ll-screen-profile ll-playful-hero">{hero}<div className="ll-playful-sticker" aria-hidden="true">DARI<br />LOKAL!</div></div><section id="informasi" data-profile-section className="ll-screen ll-screen-information ll-playful-content">{category}{information}{promises}</section><div className="ll-screen ll-screen-gallery ll-playful-gallery">{gallery}</div><section id="video" data-profile-section className="ll-screen ll-screen-video ll-playful-media">{video}{contact}{footer}</section></main>
  </div>;
}

