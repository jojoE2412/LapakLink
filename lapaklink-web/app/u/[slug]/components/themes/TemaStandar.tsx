import type { ThemeShellProps } from './types';

export default function TemaStandar({ brand, navigation, actions, hero, category, information, promises, gallery, video, contact, footer }: ThemeShellProps) {
  return <div className="ll-theme-shell ll-shell-standard">
    <header className="ll-header ll-header-floating"><div className="ll-shell-brand">{brand}</div>{navigation}<div className="ll-header-actions ll-shell-actions">{actions}</div></header>
    <main className="ll-main ll-main-standard"><div className="ll-screen ll-screen-profile ll-standard-feature">{hero}</div><section id="informasi" data-profile-section className="ll-screen ll-screen-information ll-standard-information">{category}{information}{promises}</section><div className="ll-screen ll-screen-gallery ll-standard-gallery">{gallery}</div><section id="video" data-profile-section className="ll-screen ll-screen-video ll-standard-video">{video}{contact}{footer}</section></main>
  </div>;
}

