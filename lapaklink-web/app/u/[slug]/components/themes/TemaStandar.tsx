import type { ThemeShellProps } from './types';

export default function TemaStandar({ palette, brand, navigation, actions, hero, category, information, promises, gallery, video, contact, footer }: ThemeShellProps) {
  const chapterStyle = { backgroundColor: palette.canvasBg, color: palette.textMain };
  return <div className="ll-theme-shell ll-shell-standard" data-theme-shell="standard">
    <header className="ll-header ll-header-floating">
      <div className="ll-shell-brand">{brand}</div>
      {navigation}
      <div className="ll-header-actions ll-shell-actions">{actions}</div>
    </header>
    <main className="ll-main ll-main-standard">
      <section style={chapterStyle} id="profil" data-profile-section className="ll-screen ll-screen-profile ll-standard-feature" aria-label="Profil">{hero}</section>
      <section style={chapterStyle} id="informasi" data-profile-section className="ll-screen ll-screen-information ll-standard-information">{category}{information}{promises}</section>
      <section style={chapterStyle} id="galeri" data-profile-section className="ll-screen ll-screen-gallery ll-standard-gallery" aria-label="Galeri">{gallery}</section>
      <section style={chapterStyle} id="video" data-profile-section className="ll-screen ll-screen-video ll-standard-video">{video}{contact}</section>
    </main>
    {footer}
  </div>;
}

