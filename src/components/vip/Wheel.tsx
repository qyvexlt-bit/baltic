'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { doSpin } from '@/app/panel/actions';

interface Slice { id: number; label: string; weight: number; kind: string }

const SPIN_MS = 5200;
const COLORS = { common: '#18201c', rare: '#1d4f8f', epic: '#6b2fa8', legend: '#b7800a', none: '#101412' };
const NAMES = { common: 'Įprastas', rare: 'Retas', epic: 'Epinis', legend: 'Legendinis', none: '' };
type Rarity = keyof typeof COLORS;

/** Retumas pagal tikrąją tikimybę. */
function rarity(p: Slice, total: number): Rarity {
  if (p.kind === 'nothing') return 'none';
  const c = p.weight / total;
  return c < 0.005 ? 'legend' : c < 0.015 ? 'epic' : c < 0.07 ? 'rare' : 'common';
}

/** Laikas iki vidurnakčio Lietuvoje, kai atsinaujina sukimai. */
function Reset() {
  const [text, setText] = useState('');
  useEffect(() => {
    const tick = () => {
      const [h, m, s] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Vilnius', hourCycle: 'h23', hour: '2-digit', minute: '2-digit', second: '2-digit' })
        .format(new Date()).split(':').map(Number);
      const left = 86400 - (h * 3600 + m * 60 + s);
      setText([Math.floor(left / 3600), Math.floor(left / 60) % 60, left % 60].map((n) => String(n).padStart(2, '0')).join(':'));
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);
  return <p className="muted small">Nauji sukimai po <b className="num">{text}</b></p>;
}

function Confetti({ count }: { count: number }) {
  return (
    <div className="confetti" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <i key={i} style={{
          left: `${(i * 37) % 100}%`, animationDelay: `${(i % 12) * 0.07}s`, animationDuration: `${1.8 + (i % 7) * 0.22}s`,
          background: ['var(--tier)', '#22c55e', '#fff', '#3b82f6', '#c084fc'][i % 5],
        }} />
      ))}
    </div>
  );
}

/** Skiltys vienodo dydžio, o tikrosios tikimybės parašytos po ratu. */
export function Wheel({ prizes, left, total: spins }: { prizes: Slice[]; left: number; total: number }) {
  const router = useRouter();
  const [angle, setAngle] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [won, setWon] = useState<Slice | null>(null);
  const turns = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);

  const n = prizes.length;
  const step = 360 / Math.max(n, 1);
  const total = prizes.reduce((s, p) => s + p.weight, 0);
  const slices = prizes.map((p, i) => {
    const c = COLORS[rarity(p, total)];
    return `#050806 ${i * step}deg ${i * step + 0.8}deg, ${i % 2 ? c : `color-mix(in srgb, ${c} 80%, #fff 6%)`} ${i * step + 0.8}deg ${(i + 1) * step}deg`;
  }).join(',');

  const spin = async () => {
    setBusy(true);
    setError('');
    setWon(null);
    try {
      const r = await doSpin();
      const i = 'prizeId' in r ? prizes.findIndex((p) => p.id === r.prizeId) : -1;
      if (!r.ok || i < 0) { setError(r.message); setBusy(false); router.refresh(); return; }
      turns.current += 7;
      setAngle(turns.current * 360 - (i * step + step / 2)); // laimėta skiltis sustoja ties rodykle
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      timer.current = setTimeout(() => { setWon(prizes[i]); setBusy(false); router.refresh(); }, still ? 0 : SPIN_MS + 100);
    } catch {
      setError('Nepavyko. Perkrauk puslapį ir patikrink, ar sukimas panaudotas.');
      setBusy(false);
    }
  };

  if (!n) return <p className="muted">Rate dar nėra prizų.</p>;
  const wonRarity = won ? rarity(won, total) : 'none';
  return (
    <div className="wheel-box">
      <div className={`wheel-wrap ${busy ? 'spinning' : ''}`}>
        <div className="wheel-lights" aria-hidden>
          {Array.from({ length: 24 }, (_, i) => <i key={i} style={{ transform: `rotate(${i * 15}deg)`, animationDelay: `${(i % 3) * 0.12}s` }} />)}
        </div>
        <span className="wheel-pin" aria-hidden />
        <div className="wheel-disc" aria-hidden style={{ transform: `rotate(${angle}deg)`, transitionDuration: `${SPIN_MS}ms`, background: `conic-gradient(${slices})` }}>
          {prizes.map((p, i) => <span key={p.id} style={{ transform: `rotate(${i * step + step / 2}deg)` }}><b>{p.label}</b></span>)}
        </div>
        <button type="button" className="wheel-go" disabled={busy || left <= 0} onClick={spin}>{busy ? '…' : left > 0 ? 'SUKTI' : 'Rytoj'}</button>
      </div>
      <div className="pips" role="status" aria-label={`Šiandien liko sukimų: ${Math.max(left, 0)} iš ${spins}`}>
        {Array.from({ length: spins }, (_, i) => <i key={i} className={i < left ? 'on' : ''} />)}
        <span>Liko {Math.max(left, 0)} iš {spins}</span>
      </div>
      <Reset />
      {error && <div className="alert sm bad" role="alert">{error}</div>}
      {won && (
        <div className={`win win-${wonRarity}`} role="status">
          {wonRarity !== 'none' && <Confetti count={wonRarity === 'common' ? 24 : 70} />}
          <small>{wonRarity === 'none' ? 'Šį kartą nepasisekė' : `${NAMES[wonRarity]} prizas`}</small>
          <b>{won.label}</b>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setWon(null)}>Uždaryti</button>
        </div>
      )}
      <details className="odds">
        <summary>Tikimybės</summary>
        <ul>{prizes.map((p) => (
          <li key={p.id}><span><em style={{ background: COLORS[rarity(p, total)] }} />{p.label}</span><b>{((p.weight / total) * 100).toLocaleString('lt-LT', { maximumFractionDigits: 1 })}%</b></li>
        ))}</ul>
      </details>
    </div>
  );
}
