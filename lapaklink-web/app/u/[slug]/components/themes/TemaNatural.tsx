import type { ThemeShellProps } from './types';

export default function TemaNatural({ brand, navigation, actions, hero, category, information, promises, gallery, video, contact, footer }: ThemeShellProps) {
  return <div className="ll-theme-shell ll-shell-natural">
    <header className="ll-header ll-header-natural"><div className="ll-shell-brand">{brand}</div><nav className="ll-natural-nav">{navigation}</nav><div className="ll-header-actions ll-shell-actions">{actions}</div></header>
    <main className="ll-main ll-main-natural"><section className="ll-screen ll-screen-profile ll-natural-profile">{hero}<svg className="ll-natural-wave" viewBox="0 0 1440 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40c180 70 300-45 480 5s300 50 480 0 300-48 480 0v55H0z" /></svg></section>
      <section id="informasi" data-profile-section className="ll-screen ll-screen-information ll-natural-quick">{category}{information}{promises}</section><div className="ll-screen ll-screen-gallery ll-natural-gallery">{gallery}</div><section id="video" data-profile-section className="ll-screen ll-screen-video ll-natural-video">{video}{contact}{footer}</section></main>
  </div>;
}

