import { getProfileFacts, PhotoTile, Reveal, TemplateFooter, VideoPlayer } from './ProfileTemplateParts';
import type { ThemeShellProps } from './types';

export default function TemaTokoOnline({ palette, brand, navigation, actions, hero, content, onPhotoClick, onNavigate, revealMotion }: ThemeShellProps) {
  const chapterStyle = { backgroundColor: palette.canvasBg, color: palette.textMain };
  const facts = getProfileFacts(content);
  return <div className="ll-theme-shell ll-shell-shop" data-theme-shell="shop">
    <div className="ll-shop-topline">PROFIL USAHA LOKAL <span>·</span> HUBUNGI PEMILIK LANGSUNG</div>
    <header className="ll-header ll-header-shop"><div className="ll-shop-brand-row"><div className="ll-shell-brand">{brand}</div><div className="ll-header-actions ll-shell-actions">{actions}</div></div><div className="ll-shop-navigation">{navigation}</div></header>
    <main className="ll-main ll-main-shop">
      <section style={chapterStyle} id="profil" data-profile-section className="ll-screen ll-screen-profile ll-shop-banner">{hero}<div className="ll-shop-hero-actions">{content.waLink && <a className="ll-primary" href={content.waLink}>Pesan via WhatsApp</a>}<button type="button" onClick={() => onNavigate('galeri')}>Lihat katalog ↓</button></div></section>
      <section style={chapterStyle} id="informasi" data-profile-section className="ll-screen ll-screen-information ll-shop-info">
        <Reveal motion={revealMotion} className="ll-shop-heading"><small>INFO PESANAN · 01</small><h2>Belanja lebih mudah.</h2><p>{content.description || 'Informasi layanan, area, dan pemesanan.'}</p></Reveal>
        <div className="ll-shop-order-grid">{facts.map((fact, index) => <Reveal key={fact.label} motion={revealMotion} delay={index * 0.06}><article><span>0{index + 1}</span><small>{fact.label}</small><h3>{fact.value}</h3><p>{fact.detail}</p>{fact.href && <a href={fact.href} target="_blank" rel="noreferrer">Buka lokasi ↗</a>}</article></Reveal>)}</div>
        <div className="ll-shop-shortcuts" aria-label="Akses katalog"><button type="button" onClick={() => onNavigate('galeri')}>01 <b>{content.isProduct ? 'Katalog produk' : 'Portofolio'}</b></button><button type="button" onClick={() => onNavigate('informasi')}>02 <b>Jam operasional</b></button><button type="button" onClick={() => onNavigate('informasi')}>03 <b>Lokasi usaha</b></button></div>
      </section>
      <section style={chapterStyle} id="galeri" data-profile-section className="ll-screen ll-screen-gallery ll-shop-products">
        <div className="ll-shop-catalog-title"><span>ETALASE / 02</span><h2>{content.isProduct ? 'Produk unggulan' : 'Karya pilihan'}</h2><i /></div>
        <div className="ll-shop-badges"><span>✦ Pilihan lokal</span><span>{content.photos.length} item</span>{content.priceRange && <span>{content.priceRange}</span>}</div>
        <div className={`ll-shop-product-grid count-${content.photos.length}`}>{content.photos.map((photo, index) => <Reveal key={`${photo}-${index}`} motion={revealMotion} delay={index * 0.04}><PhotoTile content={content} photo={photo} index={index} onPhotoClick={onPhotoClick} /></Reveal>)}</div>
      </section>
      <section style={chapterStyle} id="video" data-profile-section className="ll-screen ll-screen-video ll-shop-media">
        <Reveal motion={revealMotion} className="ll-shop-video-copy"><small>KENALI PRODUK · 03</small><h2>Cerita dari balik etalase.</h2><p>{content.description || 'Temukan lebih banyak tentang usaha ini.'}</p></Reveal>
        <div className="ll-shop-video-grid"><Reveal motion={revealMotion}><VideoPlayer content={content} title={`Video ${content.businessName}`} /></Reveal><aside><b>{content.businessName}</b><span>{content.operatingHours || 'Hubungi kami untuk ketersediaan.'}</span>{content.waLink && <a className="ll-primary" href={content.waLink}>Pesan sekarang</a>}</aside></div>
      </section>
    </main>
    <TemplateFooter brand={brand} content={content} palette={palette} onNavigate={onNavigate} variant="ll-footer-shop" />
  </div>;
}
