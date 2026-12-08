import type { ThemeShellProps } from './types';

export default function TemaRamaiGaul({ brand, navigation, actions, hero, category, information, promises, gallery, video, contact, footer }: ThemeShellProps) {
  return <div className="ll-theme-shell ll-shell-playful">
    <div className="ll-playful-ticker">USAHA LOKAL, CERITA BESAR <span>âœ³</span> TEMUKAN FAVORITMU <span>âœ³</span> HUBUNGI LANGSUNG</div>
    <header className="ll-header ll-header-playful"><div className="ll-shell-brand">{brand}</div><div className="ll-playful-nav">{navigation}</div><div className="ll-header-actions ll-shell-actions">{actions}</div></header>
    <main className="ll-main ll-main-playful"><div className="ll-playful-hero">{hero}</div><div className="ll-playful-sticker" aria-hidden="true">DARI<br />LOKAL!</div><div className="ll-playful-content">{category}{gallery}{information}</div>{promises}{video}{contact}</main>
    {footer}
  </div>;
}

