import type { ThemeShellProps } from './types';

export default function TemaRamaiGaul({ palette, brand, navigation, actions, hero, category, information, promises, gallery, video, contact, footer }: ThemeShellProps) {
  const chapterStyle = { backgroundColor: palette.canvasBg, color: palette.textMain };
  return <div className="ll-theme-shell ll-shell-playful" data-theme-shell="playful">
    <div className="ll-playful-ticker">USAHA LOKAL, CERITA BESAR <span>✳</span> TEMUKAN FAVORITMU <span>✳</span> HUBUNGI LANGSUNG</div>
    <header className="ll-header ll-header-playful">
      <div className="ll-shell-brand">{brand}</div>
      <div className="ll-playful-nav">{navigation}</div>
      <div className="ll-header-actions ll-shell-actions">{actions}</div>
    </header>
    <main className="ll-main ll-main-playful">
      <section style={chapterStyle} id="profil" data-profile-section className="ll-screen ll-screen-profile ll-playful-hero" aria-label="Profil bento">{hero}<div className="ll-playful-sticker" aria-hidden="true">DARI<br />LOKAL!</div></section>
      <section style={chapterStyle} id="informasi" data-profile-section className="ll-screen ll-screen-information ll-playful-content">{category}<div className="ll-playful-section-tag">INFO / 01</div>{information}{promises}</section>
      <section style={chapterStyle} id="galeri" data-profile-section className="ll-screen ll-screen-gallery ll-playful-gallery" aria-label="Galeri bento"><div className="ll-playful-section-tag">FOTO / 02</div>{gallery}</section>
      <section style={chapterStyle} id="video" data-profile-section className="ll-screen ll-screen-video ll-playful-media">{video}{contact}<span className="ll-playful-corner" aria-hidden="true">PLAY</span></section>
    </main>
    {footer}
  </div>;
}

