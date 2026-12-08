import { getProfileFacts, PhotoTile, Reveal, TemplateFooter, VideoPlayer } from './ProfileTemplateParts';
import type { ThemeShellProps } from './types';

export default function TemaRapiGrid({ palette, brand, navigation, actions, hero, content, onPhotoClick, onNavigate, revealMotion }: ThemeShellProps) {
  const chapterStyle = { backgroundColor: palette.canvasBg, color: palette.textMain };
  const facts = getProfileFacts(content);
  return <div className="ll-theme-shell ll-shell-grid" data-theme-shell="grid">
    <header className="ll-header ll-header-grid"><div className="ll-grid-brand"><div className="ll-shell-brand">{brand}</div><div className="ll-grid-status">{actions}</div></div><div className="ll-grid-navigation">{navigation}</div></header>
    <main className="ll-main ll-main-grid">
      <section style={chapterStyle} id="profil" data-profile-section className="ll-screen ll-screen-profile ll-grid-hero">{hero}</section>
      <section style={chapterStyle} id="informasi" data-profile-section className="ll-screen ll-screen-information ll-grid-business-info">
        <Reveal motion={revealMotion} className="ll-grid-section-head"><small>01 / INFORMASI USAHA</small><h2>Ringkasan terukur</h2><p>{content.informationSummary}</p></Reveal>
        <div className="ll-grid-facts">{facts.map((fact, index) => <Reveal key={fact.label} motion={revealMotion} delay={index * 0.05}><article><span>0{index + 1}</span><small>{fact.label}</small><strong>{fact.value}</strong>{fact.href && <a href={fact.href} target="_blank" rel="noreferrer">Buka peta</a>}</article></Reveal>)}</div>
        <div className="ll-grid-benefits"><h3>Keunggulan</h3><div><span>Kontak langsung</span><span>Info terbuka</span><span>Foto terkurasi</span></div></div>
      </section>
      <section style={chapterStyle} id="galeri" data-profile-section className="ll-screen ll-screen-gallery ll-grid-catalog">
        <Reveal motion={revealMotion} className="ll-grid-section-head"><small>02 / GALERI USAHA</small><h2>{content.isProduct ? 'Pilihan produk' : 'Dokumentasi'}</h2></Reveal>
        <div className="ll-grid-photo-table">{content.photos.map((photo, index) => <Reveal key={`${photo}-${index}`} motion={revealMotion} delay={index * 0.04}><PhotoTile content={content} photo={photo} index={index} onPhotoClick={onPhotoClick} /></Reveal>)}</div>
      </section>
      <section style={chapterStyle} id="video" data-profile-section className="ll-screen ll-screen-video ll-grid-media">
        <Reveal motion={revealMotion} className="ll-grid-section-head"><small>03 / VIDEO</small><h2>{content.businessName}</h2></Reveal>
        <div className="ll-grid-film"><Reveal motion={revealMotion}><VideoPlayer content={content} title={`Video ${content.businessName}`} /></Reveal><aside><p>{content.videoSummary}</p><small>{content.operatingHours || 'Jam operasional tersedia melalui pemilik.'}</small>{content.waLink && <a className="ll-primary" href={content.waLink}>Hubungi usaha</a>}</aside></div>
      </section>
    </main>
    <TemplateFooter brand={brand} content={content} palette={palette} onNavigate={onNavigate} variant="ll-footer-grid" />
  </div>;
}
