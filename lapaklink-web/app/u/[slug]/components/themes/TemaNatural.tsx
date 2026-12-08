import { getProfileFacts, PhotoTile, Reveal, TemplateFooter, VideoPlayer } from './ProfileTemplateParts';
import type { ThemeShellProps } from './types';

export default function TemaNatural({ palette, brand, navigation, actions, hero, content, onPhotoClick, onNavigate, onGalleryScroll, galleryRailRef, revealMotion }: ThemeShellProps) {
  const chapterStyle = { backgroundColor: palette.canvasBg, color: palette.textMain };
  const facts = getProfileFacts(content);
  return <div className="ll-theme-shell ll-shell-natural" data-theme-shell="natural">
    <header className="ll-header ll-header-natural"><div className="ll-shell-brand">{brand}</div><div className="ll-natural-nav">{navigation}</div><div className="ll-header-actions ll-shell-actions">{actions}</div></header>
    <main className="ll-main ll-main-natural">
      <section style={chapterStyle} id="profil" data-profile-section className="ll-screen ll-screen-profile ll-natural-profile">{hero}<svg className="ll-natural-wave" viewBox="0 0 1440 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40c180 70 300-45 480 5s300 50 480 0 300-48 480 0v55H0z" /></svg></section>
      <section style={chapterStyle} id="informasi" data-profile-section className="ll-screen ll-screen-information ll-natural-quick">
        <Reveal motion={revealMotion} className="ll-natural-intro"><span className="ll-natural-leaf">✳</span><p className="ll-eyebrow"><span>INFORMASI USAHA / 01</span><i /></p><h2>Temukan yang Anda perlukan.</h2><p>{content.informationSummary}</p></Reveal>
        <div className="ll-natural-facts">{facts.map((fact, index) => <Reveal key={fact.label} motion={revealMotion} delay={index * 0.08}><article><span className="ll-natural-icon">{fact.icon}</span><small>{fact.label}</small><strong>{fact.value}</strong><p>{fact.detail}</p>{fact.href && <a href={fact.href} target="_blank" rel="noreferrer">Lihat arah ↗</a>}</article></Reveal>)}</div>
      </section>
      <section style={chapterStyle} id="galeri" data-profile-section className="ll-screen ll-screen-gallery ll-natural-gallery">
        <Reveal motion={revealMotion} className="ll-section-title"><div><p className="ll-eyebrow"><span>GALERI / 02</span><i /></p><h2>Geser untuk menjelajah.</h2><p>Foto usaha dan produk pilihan.</p></div></Reveal>
        {content.photos.length > 1 && <div className="ll-gallery-controls"><button type="button" onClick={() => onGalleryScroll(-1)} aria-label="Foto sebelumnya">←</button><button type="button" onClick={() => onGalleryScroll(1)} aria-label="Foto berikutnya">→</button></div>}
        <div className="ll-natural-rail" ref={galleryRailRef}>{content.photos.map((photo, index) => <Reveal key={`${photo}-${index}`} motion={revealMotion} className="ll-natural-photo"><PhotoTile content={content} photo={photo} index={index} onPhotoClick={onPhotoClick} /></Reveal>)}</div>
        <p className="ll-natural-hint">Geser foto untuk melihat berikutnya <span aria-hidden="true">→</span></p>
      </section>
      <section style={chapterStyle} id="video" data-profile-section className="ll-screen ll-screen-video ll-natural-video">
        <Reveal motion={revealMotion} className="ll-natural-video-heading"><p className="ll-eyebrow"><span>CERITA VISUAL / 03</span><i /></p><h2>Alami perjalanan usaha.</h2></Reveal>
        <Reveal motion={revealMotion} className="ll-natural-film"><VideoPlayer content={content} title={`Video ${content.businessName}`} /><p>{content.videoSummary}</p>{content.waLink && <a className="ll-primary" href={content.waLink}>Hubungi pemilik</a>}</Reveal>
      </section>
    </main>
    <div className="ll-natural-footer-wave" aria-hidden="true"><svg viewBox="0 0 1440 80" preserveAspectRatio="none"><path d="M0 48c220-60 360 52 590 2s390-56 610-4 170 0 240-12v46H0z" /></svg></div>
    <TemplateFooter brand={brand} content={content} palette={palette} onNavigate={onNavigate} variant="ll-footer-natural" />
  </div>;
}
