'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export interface NavItem { href: string; label: string; emoji: string; exact?: boolean; badge?: number }
export interface NavSection { title: string; items: NavItem[] }

export function SideNav({ sections }: { sections: NavSection[] }) {
  const path = usePathname();
  const active = (i: NavItem) => (i.exact ? path === i.href : path === i.href || path.startsWith(i.href + '/'));
  return (
    <nav className="sn">
      {sections.map((s) => (
        <div key={s.title} className="sn-sec">
          <div className="sn-title">{s.title}</div>
          {s.items.map((i) => (
            <Link key={i.href} href={i.href} className={`sn-item ${active(i) ? 'on' : ''}`} title={i.label}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/emojis/${i.emoji}.png`} width={22} height={22} alt="" />
              <span className="pf-txt">{i.label}</span>
              {!!i.badge && <b className="sn-badge">{i.badge}</b>}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
}
