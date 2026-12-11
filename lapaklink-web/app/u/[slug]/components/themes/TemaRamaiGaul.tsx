import { getProfileFacts, PhotoTile, Reveal, TemplateFooter, VideoPlayer } from './ProfileTemplateParts';
import type { ThemeShellProps } from './types';

export default function TemaRamaiGaul({ palette, brand, navigation, actions, hero, content, onPhotoClick, onNavigate, revealMotion }: ThemeShellProps) {
  const chapterStyle = { backgroundColor: palette.canvasBg, color: palette.textMain };
  const facts = getProfileFacts(content);
  return <div className="ll-theme-shell ll-shell-playful" data-theme-shell="playful">
    <header className="ll-header ll-header-playful"><div className="ll-shell-brand">{brand}</div><div className="ll-playful-nav">{navigation}</div><div className="ll-header-actions ll-shell-actions">{actions}</div></header>
    <main className="ll-main ll-main-playful">
      <section style={chapterStyle} id="profil" data-profile-section className="ll-screen ll-screen-profile ll-playful-hero">{hero}</section>
      <section style={chapterStyle} id="informasi" data-profile-section className="ll-screen ll-screen-information ll-playful-content">
        <div className="ll-playful-section-heading"><div className="ll-playful-section-tag">INFO / 01</div><Reveal motion={revealMotion} className="ll-playful-title"><h2>FAKTA<br />CEPAT!</h2><p>{content.businessName}</p></Reveal></div>
        <div className="ll-playful-bento ll-playful-facts">{facts.map((fact, index) => <Reveal key={fact.label} motion={revealMotion} delay={index * 0.06} className={`playful-fact-${index + 1}`}><article><small>{fact.label}</small><h3>{fact.value}</h3><p>{fact.detail}</p>{fact.href && <a href={fact.href} target="_blank" rel="noreferrer">Buka peta ↗</a>}</article></Reveal>)}
          <Reveal motion={revealMotion} className="playful-about"><article><small>TENTANG USAHA</small><h3>Yuk, kenalan!</h3><p>{content.informationSummary}</p></article></Reveal>
        </div>
      </section>
      <section style={chapterStyle} id="galeri" data-profile-section className="ll-screen ll-screen-gallery ll-playful-gallery">
        <div className="ll-playful-section-heading"><div className="ll-playful-section-tag">FOTO / 02</div><Reveal motion={revealMotion} className="ll-playful-gallery-title"><h2>LIHAT<br />INI!</h2><p>Klik foto untuk membuka.</p></Reveal></div>
        <div className="ll-playful-bento ll-playful-photos">{content.photos.map((photo, index) => <Reveal key={`${photo}-${index}`} motion={revealMotion} delay={index * 0.05} className={`playful-photo-${index + 1}`}><PhotoTile content={content} photo={photo} index={index} onPhotoClick={onPhotoClick} featured={index === 0} /></Reveal>)}</div>
      </section>
      <section style={chapterStyle} id="video" data-profile-section className="ll-screen ll-screen-video ll-playful-media">
        <div className="ll-playful-section-heading"><div className="ll-playful-section-tag">VIDEO / 03</div><Reveal motion={revealMotion} className="ll-playful-video-title"><h2>PUTAR CERITANYA!</h2></Reveal></div>
        <Reveal motion={revealMotion} className="ll-playful-video-frame"><VideoPlayer content={content} title={`Video ${content.businessName}`} /><span className="ll-video-sticker">WOW!</span></Reveal>
        <Reveal motion={revealMotion} className="ll-playful-video-copy"><p>{content.videoSummary}</p></Reveal>
        {content.waLink && <a className="ll-primary" href={content.waLink}>Chat sekarang ↗</a>}
      </section>
    </main>
    <TemplateFooter brand={brand} content={content} palette={palette} onNavigate={onNavigate} variant="ll-footer-playful" />
  </div>;
}
