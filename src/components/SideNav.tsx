'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon } from './Icon';

export interface NavItem { href: string; label: string; emoji: string; exact?: boolean; badge?: number }
export interface NavSection { title: string; items: NavItem[] }
export interface Zone { key: 'civ' | 'vip' | 'admin'; label: string; href: string; emoji: string; sections: NavSection[] }

/** Erdvės: Civilis visiems, VIP tik VIP nariams, Admin tik adminams. Meniu rodo tik tos, kurioje esi. */
export function SideNav({ zones }: { zones: Zone[] }) {
  const path = usePathname();
  const active = (i: NavItem) => (i.exact ? path === i.href : path === i.href || path.startsWith(i.href + '/'));
  const key = path.startsWith('/panel/admin') ? 'admin' : path.startsWith('/panel/vip/club') ? 'vip' : 'civ';
  const zone = zones.find((z) => z.key === key) ?? zones[0];
  return (
    <>
      {zones.length > 1 && <div className="zones" role="navigation" aria-label="Erdvės">
        {zones.map((z) => (
          <Link key={z.key} href={z.href} className={`zone zone-${z.key} ${z.key === zone.key ? 'on' : ''}`} aria-current={z.key === zone.key ? 'page' : undefined} title={z.label}>
            <Icon name={z.emoji} size={18} />
            <span className="pf-txt">{z.label}</span>
          </Link>
        ))}
      </div>}
      <nav className="sn" key={zone.key}>
        {zone.sections.map((s) => (
          <div key={s.title} className="sn-sec">
            <div className="sn-title">{s.title}</div>
            {s.items.map((i) => (
              <Link key={i.href} href={i.href} className={`sn-item ${active(i) ? 'on' : ''}`} title={i.label}>
                <Icon name={i.emoji} size={18} />
                <span className="pf-txt">{i.label}</span>
                {!!i.badge && <b className="sn-badge">{i.badge}</b>}
              </Link>
            ))}
          </div>
        ))}
      </nav>
    </>
  );
}
