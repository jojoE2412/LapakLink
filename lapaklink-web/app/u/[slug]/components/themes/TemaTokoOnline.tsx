import type { ThemeShellProps } from './types';

export default function TemaTokoOnline({ palette, brand, navigation, actions, hero, category, information, promises, gallery, video, contact, footer }: ThemeShellProps) {
  const chapterStyle = { backgroundColor: palette.canvasBg, color: palette.textMain };
  return <div className="ll-theme-shell ll-shell-shop" data-theme-shell="shop">
    <div className="ll-shop-topline">PROFIL USAHA LOKAL <span>·</span> HUBUNGI PEMILIK LANGSUNG</div>
    <header className="ll-header ll-header-shop">
      <div className="ll-shop-brand-row"><div className="ll-shell-brand">{brand}</div><div className="ll-header-actions ll-shell-actions">{actions}</div></div>
      <div className="ll-shop-navigation">{navigation}</div>
    </header>
    <main className="ll-main ll-main-shop">
      <section style={chapterStyle} id="profil" data-profile-section className="ll-screen ll-screen-profile ll-shop-banner" aria-label="Etalase usaha">{hero}</section>
      <section style={chapterStyle} id="informasi" data-profile-section className="ll-screen ll-screen-information ll-shop-info"><div className="ll-shop-categories">{category}</div>{information}{promises}</section>
      <section style={chapterStyle} id="galeri" data-profile-section className="ll-screen ll-screen-gallery ll-shop-products" aria-label="Katalog produk"><div className="ll-shop-gallery-heading"><span>KATALOG</span><i aria-hidden="true" /></div>{gallery}</section>
      <section style={chapterStyle} id="video" data-profile-section className="ll-screen ll-screen-video ll-shop-media">{video}<div className="ll-shop-order">{contact}</div></section>
    </main>
    {footer}
  </div>;
}

