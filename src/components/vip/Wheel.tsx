'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { doSpin } from '@/app/panel/actions';

interface Slice { id: number; label: string; weight: number }

/** Skiltys vienodo dydžio, o tikrosios tikimybės parašytos po ratu. */
export function Wheel({ prizes, left }: { prizes: Slice[]; left: number }) {
  const router = useRouter();
  const [angle, setAngle] = useState(0);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; message: string } | null>(null);
  const turns = useRef(0);
  const n = prizes.length;
  const step = 360 / Math.max(n, 1);
  const total = prizes.reduce((s, p) => s + p.weight, 0);
  const slices = prizes.map((_, i) => `${i % 2 ? '#141a17' : 'color-mix(in srgb, var(--tier) 30%, #101512)'} ${i * step}deg ${(i + 1) * step}deg`).join(',');

  const spin = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await doSpin();
      const i = 'prizeId' in r ? prizes.findIndex((p) => p.id === r.prizeId) : -1;
      if (!r.ok || i < 0) { setMsg(r); setBusy(false); router.refresh(); return; }
      turns.current += 6;
      setAngle(turns.current * 360 - (i * step + step / 2)); // laimėta skiltis sustoja ties rodykle
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setTimeout(() => { setMsg(r); setBusy(false); router.refresh(); }, still ? 0 : 4600);
    } catch {
      setMsg({ ok: false, message: 'Nepavyko. Pabandyk dar kartą.' });
      setBusy(false);
    }
  };

  if (!n) return <p className="muted">Rate dar nėra prizų.</p>;
  return (
    <div className="wheel-box">
      <div className="wheel-wrap">
        <span className="wheel-pin" aria-hidden />
        <div className="wheel-disc" aria-hidden style={{ transform: `rotate(${angle}deg)`, background: `conic-gradient(${slices})` }}>
          {prizes.map((p, i) => <span key={p.id} style={{ transform: `rotate(${i * step + step / 2}deg)` }}><b>{p.label}</b></span>)}
        </div>
        <button type="button" className="wheel-go" disabled={busy || left <= 0} onClick={spin}>{busy ? '…' : left > 0 ? 'SUKTI' : 'Rytoj'}</button>
      </div>
      <p className="muted small">Šiandien liko prasukimų: <b>{Math.max(left, 0)}</b></p>
      {msg && <div className={`alert sm ${msg.ok ? 'ok' : 'bad'}`} role="status">{msg.message}</div>}
      <details className="odds">
        <summary>Tikimybės</summary>
        <ul>{prizes.map((p) => <li key={p.id}><span>{p.label}</span><b>{((p.weight / total) * 100).toLocaleString('lt-LT', { maximumFractionDigits: 1 })}%</b></li>)}</ul>
      </details>
    </div>
  );
}
