import type { ThemeShellProps } from './types';

export default function TemaElegan({ palette, brand, navigation, actions, hero, category, information, promises, gallery, video, contact, footer }: ThemeShellProps) {
  const chapterStyle = { backgroundColor: palette.canvasBg, color: palette.textMain };
  return <div className="ll-theme-shell ll-shell-elegant" data-theme-shell="elegant">
    <div className="ll-elegant-kicker">JURNAL USAHA LOKAL <i /> LAPAKLINK</div>
    <header className="ll-header ll-header-elegant">
      <div className="ll-shell-brand">{brand}</div>
      <div className="ll-elegant-nav">{navigation}</div>
      <div className="ll-header-actions ll-shell-actions">{actions}</div>
    </header>
    <main className="ll-main ll-main-elegant">
      <section style={chapterStyle} id="profil" data-profile-section className="ll-screen ll-screen-profile ll-elegant-cover" aria-label="Profil editorial">{hero}</section>
      <section style={chapterStyle} id="informasi" data-profile-section className="ll-screen ll-screen-information ll-elegant-story">{category}{information}{promises}</section>
      <section style={chapterStyle} id="galeri" data-profile-section className="ll-screen ll-screen-gallery ll-elegant-gallery" aria-label="Galeri editorial">{gallery}</section>
      <section style={chapterStyle} id="video" data-profile-section className="ll-screen ll-screen-video ll-elegant-video">{video}<div className="ll-elegant-contact">{contact}</div></section>
    </main>
    {footer}
  </div>;
}

