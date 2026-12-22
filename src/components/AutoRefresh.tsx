'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/** Periodiškai perkrauna serverio duomenis (puslapio perkrauti nereikia). */
export function AutoRefresh({ seconds = 5 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden && !document.body.dataset.hidden) router.refresh(); }, seconds * 1000);
    return () => clearInterval(t);
  }, [router, seconds]);
  return null;
}
