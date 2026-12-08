import type { ThemeShellProps } from './types';

export default function TemaRapiGrid({ brand, navigation, actions, hero, category, information, promises, gallery, video, contact, footer }: ThemeShellProps) {
  return <div className="ll-theme-shell ll-shell-grid">
    <header className="ll-header ll-header-grid"><div className="ll-grid-brand"><div className="ll-shell-brand">{brand}</div><div className="ll-grid-status">{actions}</div></div><div className="ll-grid-navigation">{navigation}</div></header>
    <main className="ll-main ll-main-grid"><div className="ll-screen ll-screen-profile ll-grid-hero">{hero}</div><section id="informasi" data-profile-section className="ll-screen ll-screen-information ll-grid-business-info"><h2>Informasi usaha</h2>{category}{information}{promises}</section><div className="ll-screen ll-screen-gallery ll-grid-catalog">{gallery}</div><section id="video" data-profile-section className="ll-screen ll-screen-video ll-grid-media">{video}<section className="ll-grid-contact">{contact}</section>{footer}</section></main>
  </div>;
}

