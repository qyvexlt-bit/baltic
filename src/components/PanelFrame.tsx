'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

export function PanelFrame({ sidebar, actions, children }: { sidebar: React.ReactNode; actions: React.ReactNode; children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false);
  const path = usePathname();

  useEffect(() => {
    try { setCollapsed(localStorage.getItem('brp_collapsed') === '1'); } catch {}
  }, []);
  useEffect(() => setOpen(false), [path]);

  const toggle = () => {
    setCollapsed((c) => {
      try { localStorage.setItem('brp_collapsed', c ? '0' : '1'); } catch {}
      return !c;
    });
  };

  return (
    <div className={`pf ${collapsed ? 'collapsed' : ''} ${open ? 'open' : ''}`}>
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
      </div>
    </div>
  );
}
