import type { ThemeShellProps } from './types';

export default function TemaStandar({ brand, navigation, actions, hero, category, information, promises, gallery, video, contact, footer }: ThemeShellProps) {
  return <div className="ll-theme-shell ll-shell-standard">
    <header className="ll-header ll-header-floating"><div className="ll-shell-brand">{brand}</div>{navigation}<div className="ll-header-actions ll-shell-actions">{actions}</div></header>
    <main className="ll-main ll-main-standard"><div className="ll-standard-feature">{hero}</div>{category}<div className="ll-standard-columns">{information}{gallery}</div>{promises}{video}{contact}</main>
    {footer}
  </div>;
}

