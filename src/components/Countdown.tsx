'use client';
import { useEffect, useState } from 'react';

const pad = (n: number) => String(n).padStart(2, '0');

/** Laikmatis DD:HH:MM:SS iki atidarymo. */
export function Countdown({ target }: { target: number | null }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Math.floor(Date.now() / 1000));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);

  if (!target) return <p className="muted">Atidarymo data bus paskelbta netrukus.</p>;
  const left = now === null ? null : Math.max(0, target - now);
  if (left === 0) return <p className="cd-open">Serveris atidarytas!</p>;
  const parts = left === null ? null : [Math.floor(left / 86400), Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60];
  return (
    <div className="cd" role="timer">
      {['Dienos', 'Valandos', 'Minutės', 'Sekundės'].map((label, i) => (
        <div key={label}><b>{parts ? pad(parts[i]) : '--'}</b><small>{label}</small></div>
      ))}
    </div>
  );
}
