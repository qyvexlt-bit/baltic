'use client';
import { useEffect, useRef, useState } from 'react';

/** Skaičius „prisisuka“ iki reikšmės; atsinaujinus duomenims – nuo senos iki naujos. */
export function CountUp({ value, eur = false, suffix = '' }: { value: number; eur?: boolean; suffix?: string }) {
  const [shown, setShown] = useState(value);
  const from = useRef(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(value); return; }
    const a = from.current;
    const start = performance.now();
    let id = requestAnimationFrame(function tick(now) {
      const t = Math.min((now - start) / 900, 1);
      const v = a + (value - a) * (1 - (1 - t) ** 3);
      from.current = v;
      setShown(t === 1 ? value : v);
      if (t < 1) id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [value]);
  const n = eur ? shown : Math.round(shown);
  return <>{n.toLocaleString('lt-LT', eur ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : {})}{eur ? ' €' : suffix}</>;
}
