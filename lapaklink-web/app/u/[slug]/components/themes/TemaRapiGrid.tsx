import type { ThemeShellProps } from './types';

export default function TemaRapiGrid({ palette, brand, navigation, actions, hero, category, information, promises, gallery, video, contact, footer }: ThemeShellProps) {
  const chapterStyle = { backgroundColor: palette.canvasBg, color: palette.textMain };
  return <div className="ll-theme-shell ll-shell-grid" data-theme-shell="grid">
    <header className="ll-header ll-header-grid">
      <div className="ll-grid-brand"><div className="ll-shell-brand">{brand}</div><div className="ll-grid-status">{actions}</div></div>
      <div className="ll-grid-navigation">{navigation}</div>
    </header>
    <main className="ll-main ll-main-grid">
      <section style={chapterStyle} id="profil" data-profile-section className="ll-screen ll-screen-profile ll-grid-hero" aria-label="Profil terukur">{hero}</section>
      <section style={chapterStyle} id="informasi" data-profile-section className="ll-screen ll-screen-information ll-grid-business-info"><h2 className="ll-grid-heading">Informasi usaha</h2>{category}{information}{promises}</section>
      <section style={chapterStyle} id="galeri" data-profile-section className="ll-screen ll-screen-gallery ll-grid-catalog" aria-label="Galeri tiga kolom">{gallery}</section>
      <section style={chapterStyle} id="video" data-profile-section className="ll-screen ll-screen-video ll-grid-media">{video}<div className="ll-grid-contact">{contact}</div></section>
    </main>
    {footer}
  </div>;
}

