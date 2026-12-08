import type { ThemeShellProps } from './types';

export default function TemaHangat({ brand, navigation, actions, hero, category, information, promises, gallery, video, contact, footer }: ThemeShellProps) {
  return <div className="ll-theme-shell ll-shell-warm">
    <div className="ll-warm-masthead"><span>RASA Â· CERITA Â· USAHA</span><span>PROFIL PILIHAN LAPAKLINK</span></div>
    <header className="ll-header ll-header-warm"><div className="ll-shell-brand">{brand}</div><div className="ll-warm-nav">{navigation}</div><div className="ll-header-actions ll-shell-actions">{actions}</div></header>
    <main className="ll-main ll-main-warm"><div className="ll-warm-hero">{hero}</div><div className="ll-warm-overlap">{category}{gallery}</div><div className="ll-warm-details">{information}{video}</div>{promises}<div className="ll-warm-contact">{contact}</div></main>
    {footer}
  </div>;
}

