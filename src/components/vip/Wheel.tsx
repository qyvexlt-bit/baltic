'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createPortal } from 'react-dom';
import { doSpin } from '@/app/panel/actions';

interface Slice { id: number; label: string; weight: number; kind: string }

const SPIN_MS = 6500;
const WIND = 0.08;   // pirmiausia atsitraukia atgal
const SETTLE = 0.91; // gale šiek tiek pralekia ir grįžta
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

/** Sukimo kampas pagal laiką t (0..1): atsitraukimas, įsibėgėjimas su lėtėjimu, atšokimas į vietą. */
function angleAt(t: number, from: number, to: number, over: number) {
  const back = from - 18;
  if (t < WIND) return from - 18 * Math.sin((t / WIND) * (Math.PI / 2));
  if (t < SETTLE) {
    const u = (t - WIND) / (SETTLE - WIND);
    // smoothstep pradžioje, ilgas lėtėjimas pabaigoje
    const s = u < 0.12 ? u * u / 0.24 : u - 0.06;
    const e = 1 - Math.pow(1 - s / 0.94, 3.4);
    return back + (to + over - back) * e;
  }
  const u = (t - SETTLE) / (1 - SETTLE);
  return to + over * (1 - u * u * (3 - 2 * u));
}

/** Laimėjimo langas per visą ekraną. */
function WinModal({ prize, rank, color, onClose }: { prize: Slice; rank: Rarity; color: string; onClose: () => void }) {
  const lost = rank === 'none';
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);
  return createPortal(
    <div className={`winfx win-${rank}`} style={{ '--tier': color } as React.CSSProperties} role="dialog" aria-modal="true" aria-label="Rato rezultatas" onClick={onClose}>
      {!lost && <span className="winfx-rays" aria-hidden />}
      {!lost && <Confetti count={rank === 'common' ? 50 : 120} />}
      <div className="winfx-card" onClick={(e) => e.stopPropagation()}>
        <span className="winfx-ico" aria-hidden>{lost ? '😕' : prize.kind === 'credits' ? '💰' : prize.kind === 'tune' ? '🔧' : prize.kind === 'plate' ? '🔖' : '🏎️'}</span>
        <small>{lost ? 'Šį kartą nepasisekė' : `${NAMES[rank]} prizas`}</small>
        <b>{lost ? 'Kitą kartą!' : prize.label}</b>
        <button type="button" className="btn btn-primary" autoFocus onClick={onClose}>{lost ? 'Gerai' : 'Atsiimti'}</button>
      </div>
    </div>,
    document.body,
  );
}

/** Skiltys vienodo dydžio, o tikrosios tikimybės parašytos po ratu. */
export function Wheel({ prizes, left, total: spins, color }: { prizes: Slice[]; left: number; total: number; color: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [won, setWon] = useState<Slice | null>(null);
  const [landed, setLanded] = useState(-1);
  const [open, setOpen] = useState(false);
  const angle = useRef(0);
  const disc = useRef<HTMLDivElement>(null);
  const pin = useRef<HTMLSpanElement>(null);
  const ticker = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => { cancelAnimationFrame(frame.current); clearTimeout(timer.current); }, []);

  const n = prizes.length;
  const step = 360 / Math.max(n, 1);
  const total = prizes.reduce((s, p) => s + p.weight, 0);
  const slices = prizes.map((p, i) => {
    const c = COLORS[rarity(p, total)];
    return `#050806 ${i * step}deg ${i * step + 0.8}deg, ${i % 2 ? c : `color-mix(in srgb, ${c} 80%, #fff 6%)`} ${i * step + 0.8}deg ${(i + 1) * step}deg`;
  }).join(',');

  /** Suka ratą; kiekvieną kartą praėjus skiltį rodyklė spragteli ir pasikeičia užrašas. */
  const run = (i: number, done: () => void) => {
    const from = angle.current;
    const jitter = (Math.random() - 0.5) * step * 0.5;
    const want = 360 - (i * step + step / 2) + jitter; // laimėta skiltis sustoja ties rodykle
    const to = from + 8 * 360 + ((((want - from) % 360) + 360) % 360);
    // Sukama visada, net kai įrenginyje išjungtos animacijos: žaidėjas pats paspaudė „SUKTI“
    let start = 0, last = -1;
    const tick = (now: number) => {
      start ||= now;
      const t = Math.min((now - start) / SPIN_MS, 1);
      const a = t === 1 ? to : angleAt(t, from, to, step * 0.32);
      angle.current = a;
      if (disc.current) disc.current.style.transform = `rotate(${a}deg)`;
      const under = Math.floor(((((-a) % 360) + 360) % 360) / step) % n;
      if (under !== last) {
        last = under;
        if (ticker.current) ticker.current.textContent = prizes[under].label;
        pin.current?.animate([{ transform: 'translateX(-50%) rotate(-24deg)' }, { transform: 'translateX(-50%) rotate(0deg)' }], { duration: 110, easing: 'ease-out' });
      }
      if (t < 1) frame.current = requestAnimationFrame(tick);
      else done();
    };
    frame.current = requestAnimationFrame(tick);
  };

  // kol nesukama, ratas lėtai sukasi pats; laimėjus lieka ties prizu
  useEffect(() => {
    if (busy || landed >= 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let id = 0, prev = 0;
    const idle = (now: number) => {
      if (prev) angle.current += Math.min(now - prev, 50) * 0.006; // 6° per sekundę
      prev = now;
      if (disc.current) disc.current.style.transform = `rotate(${angle.current}deg)`;
      id = requestAnimationFrame(idle);
    };
    id = requestAnimationFrame(idle);
    return () => cancelAnimationFrame(id);
  }, [busy, landed]);

  const spin = async () => {
    setBusy(true);
    setError('');
    setWon(null);
    setOpen(false);
    setLanded(-1);
    try {
      const r = await doSpin();
      const i = 'prizeId' in r ? prizes.findIndex((p) => p.id === r.prizeId) : -1;
      if (!r.ok || i < 0) { setError(r.message); setBusy(false); router.refresh(); return; }
      run(i, () => {
        setLanded(i);
        navigator.vibrate?.([30, 50, 80]);
        // trumpa pauzė, kad matytųsi nušvitusi skiltis
        timer.current = setTimeout(() => { setWon(prizes[i]); setOpen(true); setBusy(false); router.refresh(); }, 800);
      });
    } catch {
      setError('Nepavyko. Perkrauk puslapį ir patikrink, ar sukimas panaudotas.');
      setBusy(false);
    }
  };

  if (!n) return <p className="muted">Rate dar nėra prizų.</p>;
  const wonRarity = won ? rarity(won, total) : 'none';
  return (
    <div className="wheel-box">
      <div className="wheel-ticker" ref={ticker} aria-hidden>Sėkmės!</div>
      <div className={`wheel-wrap ${busy ? 'spinning' : ''} ${landed >= 0 ? 'landed' : ''}`}>
        <div className="wheel-glow" aria-hidden />
        <div className="wheel-lights" aria-hidden>
          {Array.from({ length: 24 }, (_, i) => <i key={i} style={{ transform: `rotate(${i * 15}deg)`, '--d': i % 8 } as React.CSSProperties} />)}
        </div>
        <span className="wheel-pin" ref={pin} aria-hidden />
        <div className="wheel-disc" ref={disc} aria-hidden style={{ background: `conic-gradient(${slices})` }}>
          {landed >= 0 && <em className="wheel-hit" style={{ background: `conic-gradient(rgba(0,0,0,.68) 0 ${landed * step}deg, rgba(255,255,255,.28) ${landed * step}deg ${(landed + 1) * step}deg, rgba(0,0,0,.68) ${(landed + 1) * step}deg 360deg)` }} />}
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
          <small>{wonRarity === 'none' ? 'Šį kartą nepasisekė' : `${NAMES[wonRarity]} prizas`}</small>
          <b>{won.label}</b>
        </div>
      )}
      {won && open && <WinModal prize={won} rank={wonRarity} color={color} onClose={() => setOpen(false)} />}
      <details className="odds">
        <summary>Tikimybės</summary>
        <p className="muted small">Ratas neduoda daugiau kaip 2 full tune ir 2 vardinių numerių: jau turint tiek, iškrenta „Nieko“.</p>
        <ul>{prizes.map((p) => (
          <li key={p.id}><span><em style={{ background: COLORS[rarity(p, total)] }} />{p.label}</span><b>{((p.weight / total) * 100).toLocaleString('lt-LT', { maximumFractionDigits: 1 })}%</b></li>
        ))}</ul>
      </details>
    </div>
  );
}
