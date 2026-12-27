'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Icon } from './Icon';

const TABS = [
  { href: '/panel', label: 'Apžvalga', icon: 'team' },
  { href: '/panel/vehicles', label: 'Garažas', icon: 'import' },
  { href: '/panel/shop', label: 'Parduotuvė', icon: 'ticket' },
  { href: '/panel/anketos', label: 'Anketos', icon: 'report' },
];

export function PanelFrame({ sidebar, actions, children }: { sidebar: React.ReactNode; actions: React.ReactNode; children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false);
  const path = usePathname();

  useEffect(() => {
    try { setCollapsed(localStorage.getItem('brp_collapsed') === '1'); } catch {}
  }, []);
  const [loading, setLoading] = useState(false);
  useEffect(() => { setOpen(false); setLoading(false); }, [path]);
  // paspaudus nuorodą į kitą skiltį viršuje iškart pajuda juosta
  const track = (e: React.MouseEvent) => {
    if (e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const a = (e.target as HTMLElement).closest('a');
    const href = a?.getAttribute('href');
    if (href?.startsWith('/panel') && href.split(/[?#]/)[0] !== path) setLoading(true);
  };
  // jei perėjimas neįvyko, juosta nelieka kabėti
  useEffect(() => {
    if (!loading) return;
    const t = setTimeout(() => setLoading(false), 8000);
    return () => clearTimeout(t);
  }, [loading]);

  const toggle = () => {
    setCollapsed((c) => {
      try { localStorage.setItem('brp_collapsed', c ? '0' : '1'); } catch {}
      return !c;
    });
  };

  return (
    <div className={`pf ${collapsed ? 'collapsed' : ''} ${open ? 'open' : ''}`} onClickCapture={track}>
      {loading && <div className="nav-bar" aria-hidden />}
      <aside className="pf-side">
        {sidebar}
        <div className="pf-foot">
          <form action="/api/auth/logout" method="post">
            <button type="submit" className="pf-link"><span className="pf-ico">⎋</span><span className="pf-txt">Atsijungti</span></button>
          </form>
          <button type="button" className="pf-link pf-collapse" onClick={toggle}>
            <span className="pf-ico">{collapsed ? '»' : '«'}</span><span className="pf-txt">Suskleisti</span>
          </button>
        </div>
      </aside>
      {open && <div className="pf-scrim" onClick={() => setOpen(false)} />}
      <div className="pf-main">
        <header className="pf-top">
          <button type="button" className="pf-burger" onClick={() => setOpen(true)} aria-label="Meniu">☰</button>
          {actions}
        </header>
        <div className="pf-content">{children}</div>
        <nav className="tabbar">
          {TABS.map((t) => (
            <Link key={t.href} href={t.href} className={(t.href === '/panel' ? path === t.href : path.startsWith(t.href)) ? 'on' : ''}>
              <Icon name={t.icon} size={20} />{t.label}
            </Link>
          ))}
          <button type="button" onClick={() => setOpen(true)}><Icon name="moreinfo" size={20} />Meniu</button>
        </nav>
      </div>
    </div>
  );
}
