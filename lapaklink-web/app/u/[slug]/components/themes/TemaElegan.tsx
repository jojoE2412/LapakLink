import type { ThemeShellProps } from './types';

export default function TemaElegan({ brand, navigation, actions, hero, category, information, promises, gallery, video, contact, footer }: ThemeShellProps) {
  return <div className="ll-theme-shell ll-shell-elegant">
    <div className="ll-elegant-kicker">LAPAKLINK <i /> JURNAL USAHA LOKAL</div>
    <header className="ll-header ll-header-elegant"><div className="ll-shell-brand">{brand}</div><div className="ll-elegant-nav">{navigation}</div><div className="ll-header-actions ll-shell-actions">{actions}</div></header>
    <main className="ll-main ll-main-elegant"><div className="ll-elegant-cover">{hero}</div><div className="ll-elegant-story">{information}{category}{gallery}</div>{promises}{video}<div className="ll-elegant-contact">{contact}</div></main>
    {footer}
  </div>;
}

