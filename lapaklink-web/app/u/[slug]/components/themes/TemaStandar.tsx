import { getProfileFacts, PhotoTile, Reveal, TemplateFooter, VideoPlayer } from './ProfileTemplateParts';
import type { ThemeShellProps } from './types';

export default function TemaStandar({ palette, brand, navigation, actions, hero, content, onPhotoClick, onNavigate, revealMotion }: ThemeShellProps) {
  const chapterStyle = { backgroundColor: palette.canvasBg, color: palette.textMain };
  const facts = getProfileFacts(content);
  return <div className="ll-theme-shell ll-shell-standard" data-theme-shell="standard">
    <header className="ll-header ll-header-floating">
      <div className="ll-shell-brand">{brand}</div>{navigation}
      <div className="ll-header-actions ll-shell-actions">{actions}</div>
    </header>
    <main className="ll-main ll-main-standard">
      <section style={chapterStyle} id="profil" data-profile-section className="ll-screen ll-screen-profile ll-standard-feature">{hero}</section>
      <section style={chapterStyle} id="informasi" data-profile-section className="ll-screen ll-screen-information ll-standard-information">
        <div className="ll-information ll-standard-facts">
          <Reveal motion={revealMotion} className="ll-section-intro">
            <p className="ll-eyebrow"><span>PROFIL TEKNIS / 01</span><i /></p>
            <h2>Fakta usaha,<br />tersusun presisi.</h2>
            <p>Informasi utama untuk merencanakan kunjungan atau pemesanan.</p>
          </Reveal>
          <div className="ll-facts">
            {facts.map((fact, index) => <Reveal key={fact.label} motion={revealMotion} delay={index * 0.08}>
              <article><span className="ll-fact-icon">{fact.icon}</span><small>{fact.label}</small><strong>{fact.value}</strong><i>{fact.detail}</i>{fact.href && <a href={fact.href} target="_blank" rel="noreferrer">Buka peta</a>}</article>
            </Reveal>)}
          </div>
        </div>
      </section>
      <section style={chapterStyle} id="galeri" data-profile-section className="ll-screen ll-screen-gallery ll-standard-gallery">
        <Reveal motion={revealMotion} className="ll-section-title"><div><p className="ll-eyebrow"><span>ARSIP VISUAL / 02</span><i /></p><h2>{content.isProduct ? 'Katalog pilihan' : 'Portofolio usaha'}</h2><p>Klik gambar untuk membuka tampilan penuh.</p></div><span className="ll-count">{String(content.photos.length).padStart(2, '0')} <small>FOTO</small></span></Reveal>
        <div className={`ll-gallery-grid ll-photo-grid count-${content.photos.length}`}>
          {content.photos.map((photo, index) => <Reveal key={`${photo}-${index}`} motion={revealMotion} delay={index * 0.04}><PhotoTile content={content} photo={photo} index={index} onPhotoClick={onPhotoClick} /></Reveal>)}
        </div>
      </section>
      <section style={chapterStyle} id="video" data-profile-section className="ll-screen ll-screen-video ll-standard-video">
        <Reveal motion={revealMotion} className="ll-section-title"><div><p className="ll-eyebrow"><span>DOKUMENTASI / 03</span><i /></p><h2>Cerita dalam gambar bergerak.</h2></div></Reveal>
        <div className="ll-video-content">
          <Reveal motion={revealMotion} className="ll-standard-player"><VideoPlayer content={content} title={`Video ${content.businessName}`} /></Reveal>
          <Reveal motion={revealMotion} className="ll-video-summary"><small>RINGKASAN USAHA</small><h3>{content.businessName}</h3><p>{content.description || 'Informasi usaha lokal untuk kebutuhan Anda.'}</p><a className="ll-primary" href={content.waLink || '#informasi'}>{content.waLink ? 'Hubungi via WhatsApp' : 'Lihat informasi'}</a></Reveal>
        </div>
      </section>
    </main>
    <TemplateFooter brand={brand} content={content} palette={palette} onNavigate={onNavigate} variant="ll-footer-standard" />
  </div>;
}
