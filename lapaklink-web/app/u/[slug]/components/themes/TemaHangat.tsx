import { getProfileFacts, PhotoTile, Reveal, TemplateFooter, VideoPlayer } from './ProfileTemplateParts';
import type { ThemeShellProps } from './types';

export default function TemaHangat({ palette, brand, navigation, actions, hero, content, onPhotoClick, onNavigate, revealMotion }: ThemeShellProps) {
  const chapterStyle = { backgroundColor: palette.canvasBg, color: palette.textMain };
  const facts = getProfileFacts(content);
  return <div className="ll-theme-shell ll-shell-warm" data-theme-shell="warm">
    <div className="ll-warm-masthead"><span>RASA · CERITA · USAHA</span><span>PROFIL PILIHAN LAPAKLINK</span></div>
    <header className="ll-header ll-header-warm"><div className="ll-shell-brand">{brand}</div><div className="ll-warm-nav">{navigation}</div><div className="ll-header-actions ll-shell-actions">{actions}</div></header>
    <main className="ll-main ll-main-warm">
      <section style={chapterStyle} id="profil" data-profile-section className="ll-screen ll-screen-profile ll-warm-hero">{hero}</section>
      <section style={chapterStyle} id="informasi" data-profile-section className="ll-screen ll-screen-information ll-warm-details">
        <div className="ll-warm-zigzag-label">DETAIL USAHA <span>↙</span></div>
        <div className="ll-warm-facts">
          {facts.map((fact, index) => <Reveal key={fact.label} motion={revealMotion} delay={index * 0.1} className={`warm-fact warm-fact-${index + 1}`}><article><span>{fact.icon}</span><div><small>{fact.label}</small><h3>{fact.value}</h3><p>{fact.detail}</p>{fact.href && <a href={fact.href} target="_blank" rel="noreferrer">Buka peta ↗</a>}</div></article></Reveal>)}
        </div>
        <Reveal motion={revealMotion} className="ll-warm-story"><p className="ll-eyebrow"><span>SEBUAH CERITA</span><i /></p><h2>{content.businessName}</h2><p>{content.description || 'Dibuat dengan perhatian, untuk pelanggan dan lingkungan sekitar.'}</p>{content.waLink && <a className="ll-primary" href={content.waLink}>Tanya langsung</a>}</Reveal>
      </section>
      <section style={chapterStyle} id="galeri" data-profile-section className="ll-screen ll-screen-gallery ll-warm-overlap">
        <Reveal motion={revealMotion} className="ll-section-title"><div><p className="ll-eyebrow"><span>CATATAN VISUAL / 02</span><i /></p><h2>Potongan cerita usaha.</h2></div></Reveal>
        <div className="ll-warm-photo-stack">{content.photos.map((photo, index) => <Reveal key={`${photo}-${index}`} motion={revealMotion} delay={index * 0.08} className={`warm-photo-${index + 1}`}><PhotoTile content={content} photo={photo} index={index} onPhotoClick={onPhotoClick} /></Reveal>)}</div>
      </section>
      <section style={chapterStyle} id="video" data-profile-section className="ll-screen ll-screen-video ll-warm-video">
        <Reveal motion={revealMotion} className="ll-warm-video-copy"><p className="ll-eyebrow"><span>VIDEO USAHA / 03</span><i /></p><h2>Hangatnya cerita, nyata terasa.</h2><p>{content.description || 'Kenali layanan dan produk kami melalui cerita singkat.'}</p></Reveal>
        <div className="ll-warm-film"><Reveal motion={revealMotion}><VideoPlayer content={content} title={`Video ${content.businessName}`} /></Reveal><aside><small>JAM LAYANAN</small><p>{content.operatingHours || 'Hubungi pemilik untuk jadwal.'}</p>{content.waLink && <a className="ll-primary" href={content.waLink}>Hubungi usaha</a>}</aside></div>
      </section>
    </main>
    <TemplateFooter brand={brand} content={content} palette={palette} onNavigate={onNavigate} variant="ll-footer-warm" />
  </div>;
}
