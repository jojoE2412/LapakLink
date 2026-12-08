import type { ThemeShellProps } from './types';

export default function TemaHangat({ palette, brand, navigation, actions, hero, category, information, promises, gallery, video, contact, footer }: ThemeShellProps) {
  const chapterStyle = { backgroundColor: palette.canvasBg, color: palette.textMain };
  return <div className="ll-theme-shell ll-shell-warm" data-theme-shell="warm">
    <div className="ll-warm-masthead"><span>RASA · CERITA · USAHA</span><span>PROFIL PILIHAN LAPAKLINK</span></div>
    <header className="ll-header ll-header-warm">
      <div className="ll-shell-brand">{brand}</div>
      <div className="ll-warm-nav">{navigation}</div>
      <div className="ll-header-actions ll-shell-actions">{actions}</div>
    </header>
    <main className="ll-main ll-main-warm">
      <section style={chapterStyle} id="profil" data-profile-section className="ll-screen ll-screen-profile ll-warm-hero" aria-label="Profil usaha">{hero}</section>
      <section style={chapterStyle} id="informasi" data-profile-section className="ll-screen ll-screen-information ll-warm-details">
        <div className="ll-warm-zigzag-label" aria-hidden="true">DETAIL USAHA <span>↙</span></div>
        {category}{information}{promises}
      </section>
      <section style={chapterStyle} id="galeri" data-profile-section className="ll-screen ll-screen-gallery ll-warm-overlap" aria-label="Galeri usaha">{gallery}</section>
      <section style={chapterStyle} id="video" data-profile-section className="ll-screen ll-screen-video ll-warm-video">{video}<div className="ll-warm-contact">{contact}</div></section>
    </main>
    {footer}
  </div>;
}

