import { getProfileFacts, PhotoTile, Reveal, TemplateFooter, VideoPlayer } from './ProfileTemplateParts';
import type { ThemeShellProps } from './types';

export default function TemaElegan({ palette, brand, navigation, actions, hero, content, onPhotoClick, onNavigate, revealMotion }: ThemeShellProps) {
  const chapterStyle = { backgroundColor: palette.canvasBg, color: palette.textMain };
  const facts = getProfileFacts(content);
  return <div className="ll-theme-shell ll-shell-elegant" data-theme-shell="elegant">
    <div className="ll-elegant-kicker">JURNAL USAHA LOKAL <i /> VOL. 01</div>
    <header className="ll-header ll-header-elegant"><div className="ll-shell-brand">{brand}</div><div className="ll-elegant-nav">{navigation}</div><div className="ll-header-actions ll-shell-actions">{actions}</div></header>
    <main className="ll-main ll-main-elegant">
      <section style={chapterStyle} id="profil" data-profile-section className="ll-screen ll-screen-profile ll-elegant-cover">{hero}</section>
      <section style={chapterStyle} id="informasi" data-profile-section className="ll-screen ll-screen-information ll-elegant-story">
        <Reveal motion={revealMotion} className="ll-elegant-intro"><small>INFORMASI USAHA · 01</small><h2>Catatan dari sebuah usaha lokal.</h2><p>{content.description || 'Temukan cerita, layanan, dan informasi penting dari usaha ini.'}</p></Reveal>
        <div className="ll-elegant-facts">
          {facts.map((fact, index) => <Reveal key={fact.label} motion={revealMotion} delay={index * 0.1}><article><span>0{index + 1}</span><small>{fact.label}</small><h3>{fact.value}</h3><p>{fact.detail}</p>{fact.href && <a href={fact.href} target="_blank" rel="noreferrer">Lihat di peta ↗</a>}</article></Reveal>)}
        </div>
      </section>
      <section style={chapterStyle} id="galeri" data-profile-section className="ll-screen ll-screen-gallery ll-elegant-gallery">
        <Reveal motion={revealMotion} className="ll-editorial-heading"><small>PORTOFOLIO · 02</small><h2>Fragmen keseharian.</h2><p>Foto-foto pilihan dari {content.businessName}.</p></Reveal>
        <div className="ll-elegant-gallery-grid">
          {content.photos.map((photo, index) => <Reveal key={`${photo}-${index}`} motion={revealMotion} delay={index * 0.08} className={`ll-editorial-photo editorial-${index + 1}`}><PhotoTile content={content} photo={photo} index={index} onPhotoClick={onPhotoClick} featured={index === 0} /></Reveal>)}
        </div>
      </section>
      <section style={chapterStyle} id="video" data-profile-section className="ll-screen ll-screen-video ll-elegant-video">
        <Reveal motion={revealMotion} className="ll-editorial-heading"><small>CATATAN VISUAL · 03</small><h2>Kenali lebih dekat.</h2></Reveal>
        <Reveal motion={revealMotion} className="ll-elegant-film"><VideoPlayer content={content} title={`Video ${content.businessName}`} /><div><h3>{content.businessName}</h3><p>{content.description || 'Cerita usaha dalam sebuah video singkat.'}</p>{content.waLink && <a className="ll-primary" href={content.waLink}>Mulai percakapan</a>}</div></Reveal>
      </section>
    </main>
    <TemplateFooter brand={brand} content={content} palette={palette} onNavigate={onNavigate} variant="ll-footer-elegant" />
  </div>;
}
