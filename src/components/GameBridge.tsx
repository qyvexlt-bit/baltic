'use client';
import { useEffect } from 'react';

/** Kai svetainė atidaryta žaidime (iframe), ESC / F5 uždaro meniu. */
export function GameBridge() {
  useEffect(() => {
    if (window.parent === window) return;
    document.body.classList.add('ingame');
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' && e.key !== 'F5') return;
      e.preventDefault();
      window.parent.postMessage('brp:close', '*');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return null;
}
