import type { ThemeShellProps } from './types';

export default function TemaTokoOnline({ brand, navigation, actions, hero, category, information, promises, gallery, video, contact, footer }: ThemeShellProps) {
  return <div className="ll-theme-shell ll-shell-shop">
    <div className="ll-shop-topline">PROFIL USAHA LOKAL <span>Â·</span> HUBUNGI PEMILIK LANGSUNG</div>
    <header className="ll-header ll-header-shop"><div className="ll-shop-brand-row"><div className="ll-shell-brand">{brand}</div><div className="ll-header-actions ll-shell-actions">{actions}</div></div><div className="ll-shop-navigation">{navigation}</div></header>
    <main className="ll-main ll-main-shop"><div className="ll-shop-banner">{hero}</div><div className="ll-shop-categories">{category}</div><div className="ll-shop-info">{information}</div><section className="ll-shop-products">{gallery}</section>{promises}{video}<div className="ll-shop-order">{contact}</div></main>
    {footer}
  </div>;
}

