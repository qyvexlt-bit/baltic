'use client';
import { useEffect, useRef, useState } from 'react';

/** Nuotrauka, kuri neužsikrovus pakeičiama ikona (vietoj „sulūžusio“ paveikslėlio). */
export function CarImg({ src, fallback = null, alt = '', className = '', style }: {
  src: string; fallback?: React.ReactNode; alt?: string; className?: string; style?: React.CSSProperties;
}) {
  const ref = useRef<HTMLImageElement>(null);
  const [bad, setBad] = useState<string | null>(null);
  useEffect(() => {
    // klaida galėjo įvykti dar prieš užsikraunant React
    const img = ref.current;
    if (img && img.complete && !img.naturalWidth) setBad(src);
  }, [src]);
  if (bad === src) return <>{fallback}</>;
  const stock = src.startsWith('https://docs.fivem.net/') ? ' stock' : '';
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={ref} src={src} alt={alt} className={className + stock} style={style} loading="lazy" onError={() => setBad(src)} />;
}
