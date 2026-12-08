import type { ThemeShellProps } from './types';

export default function TemaTokoOnline({ brand, navigation, actions, hero, category, information, promises, gallery, video, contact, footer }: ThemeShellProps) {
  return <div className="ll-theme-shell ll-shell-shop">
    <div className="ll-shop-topline">PROFIL USAHA LOKAL <span>Â·</span> HUBUNGI PEMILIK LANGSUNG</div>
    <header className="ll-header ll-header-shop"><div className="ll-shop-brand-row"><div className="ll-shell-brand">{brand}</div><div className="ll-header-actions ll-shell-actions">{actions}</div></div><div className="ll-shop-navigation">{navigation}</div></header>
    <main className="ll-main ll-main-shop"><div className="ll-screen ll-screen-profile ll-shop-banner">{hero}</div><section id="informasi" data-profile-section className="ll-screen ll-screen-information ll-shop-info"><div className="ll-shop-categories">{category}</div>{information}{promises}</section><div className="ll-screen ll-screen-gallery ll-shop-products">{gallery}</div><section id="video" data-profile-section className="ll-screen ll-screen-video ll-shop-media">{video}<div className="ll-shop-order">{contact}</div>{footer}</section></main>
  </div>;
}

