'use client';
import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const zoneOf = (p: string) => (p.startsWith('/panel/admin') ? 'admin' : p.startsWith('/panel/vip/club') ? 'vip' : p.startsWith('/panel') ? 'civ' : 'site');
/** Meniu nuorodos, kurių puslapį verta užkrauti dar prieš paspaudimą. */
const NAV = '.sn a, .tabbar a, .zones a, .nav-links a, .quick a';

/**
 * Bendros visos svetainės smulkmenos: perėjimai tarp puslapių, išankstinis užkrovimas ir bangelė nuo mygtukų.
 * Naršyklėje be View Transitions (pvz. senesnė F5) nuorodos veikia kaip įprasta.
 */
export function Motion() {
  const router = useRouter();
  const path = usePathname();
  const arrived = useRef<(() => void) | null>(null);
  const run = useRef(0);

  // naujas puslapis jau nupieštas: galima rodyti perėjimą
  useEffect(() => {
    const done = arrived.current;
    arrived.current = null;
    if (done) setTimeout(done, 0);
  }, [path]);

  useEffect(() => {
    const click = (e: MouseEvent) => {
      const doc = document as Document & { startViewTransition?: (cb: () => Promise<void>) => { finished: Promise<void> } };
      if (!doc.startViewTransition || still()) return;
      if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement).closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || a.target || a.hasAttribute('download')) return;
      const url = new URL(a.href);
      if (url.origin !== location.origin || url.pathname.startsWith('/api') || url.pathname === location.pathname) return;
      e.preventDefault();
      const root = document.documentElement;
      const id = ++run.current;
      // keičiant erdvę (Civilis / VIP / Admin) naujas vaizdas išsiskleidžia ratu nuo paspaudimo vietos
      root.classList.toggle('vt-zone', zoneOf(url.pathname) !== zoneOf(location.pathname));
      root.style.setProperty('--vx', `${e.clientX}px`);
      root.style.setProperty('--vy', `${e.clientY}px`);
      root.classList.add('vt');
      doc.startViewTransition(() => new Promise<void>((resolve) => {
        arrived.current = resolve;
        router.push(url.pathname + url.search + url.hash);
        setTimeout(resolve, 350); // lėtas serveris neturi „užšaldyti“ ekrano
      })).finished.finally(() => { if (id === run.current) root.classList.remove('vt', 'vt-zone'); });
    };

    let wait: ReturnType<typeof setTimeout>;
    const warm = (e: Event) => {
      const href = (e.target as HTMLElement).closest?.(NAV)?.getAttribute('href');
      clearTimeout(wait);
      if (!href?.startsWith('/') || href.startsWith('/panel/admin') || href === location.pathname) return;
      wait = setTimeout(() => router.prefetch(href), e.type === 'touchstart' ? 0 : 90);
    };

    const ripple = (e: PointerEvent) => {
      const b = (e.target as HTMLElement).closest?.('.btn, .fchip, .sn-item, .zone') as HTMLElement | null;
      if (!b || (b as HTMLButtonElement).disabled || still()) return;
      const r = b.getBoundingClientRect();
      const size = Math.max(r.width, r.height) * 2;
      // bangelė atskirame sluoksnyje virš mygtuko, kad neliestume React valdomo turinio
      const box = document.createElement('span');
      box.className = 'ripple';
      box.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${getComputedStyle(b).borderRadius}`;
      const dot = document.createElement('i');
      dot.style.cssText = `left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px;width:${size}px;height:${size}px`;
      box.appendChild(dot);
      document.body.appendChild(box);
      setTimeout(() => box.remove(), 550);
    };

    document.addEventListener('click', click, true);
    document.addEventListener('pointerover', warm, { passive: true });
    document.addEventListener('touchstart', warm, { passive: true });
    document.addEventListener('pointerdown', ripple, { passive: true });
    return () => {
      clearTimeout(wait);
      document.removeEventListener('click', click, true);
      document.removeEventListener('pointerover', warm);
      document.removeEventListener('touchstart', warm);
      document.removeEventListener('pointerdown', ripple);
    };
  }, [router]);

  return null;
}
