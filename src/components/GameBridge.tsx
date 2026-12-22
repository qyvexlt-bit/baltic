'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/** Kai svetainė atidaryta žaidime (iframe): ESC / F5 uždaro, o atidarius iš naujo atnaujinami tik duomenys. */
export function GameBridge() {
  const router = useRouter();
  useEffect(() => {
    if (window.parent === window) return;
    document.body.classList.add('ingame');
    const send = (m: string) => window.parent.postMessage(m, '*');
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' && e.key !== 'F5') return;
      e.preventDefault();
      if (!e.repeat) send('brp:close');
    };
    const onMsg = (e: MessageEvent) => {
      if (e.source !== window.parent) return;
      if (e.data === 'brp:show') { delete document.body.dataset.hidden; router.refresh(); }
      if (e.data === 'brp:hide') document.body.dataset.hidden = '1';
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('message', onMsg);
    // tik panelė laikoma atmintyje (ne klaidos ar prisijungimo puslapis)
    if (window.location.pathname.startsWith('/panel')) send('brp:ready');
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('message', onMsg);
    };
  }, [router]);
  return null;
}
