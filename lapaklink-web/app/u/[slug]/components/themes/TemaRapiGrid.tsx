import type { ThemeShellProps } from './types';

export default function TemaRapiGrid({ brand, navigation, actions, hero, category, information, promises, gallery, video, contact, footer }: ThemeShellProps) {
  return <div className="ll-theme-shell ll-shell-grid">
    <header className="ll-header ll-header-grid"><div className="ll-grid-brand"><div className="ll-shell-brand">{brand}</div><div className="ll-grid-status">{actions}</div></div><div className="ll-grid-navigation">{navigation}</div></header>
    <main className="ll-main ll-main-grid"><div className="ll-grid-hero">{hero}</div><section className="ll-grid-business-info"><h2>Informasi usaha</h2>{information}</section><div className="ll-grid-catalog">{category}{gallery}</div>{promises}<div className="ll-grid-media">{video}</div><section className="ll-grid-contact">{contact}</section></main>
    {footer}
  </div>;
}

