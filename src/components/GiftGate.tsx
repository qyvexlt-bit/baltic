'use client';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { doClaimGift } from '@/app/panel/actions';
import type { GiftItem } from '@/lib/gifts';

const COLORS = ['#22c55e', '#f5b301', '#3b82f6', '#c084fc', '#ff5277', '#fff'];

/** Gauta dovana per visą ekraną: paspaudus dėžutę iškrenta konfeti ir tai, kas padovanota. */
export function GiftGate({ gifts, characters }: { gifts: { id: number; from: string }[]; characters: { identifier: string; name: string }[] }) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [done, setDone] = useState<number[]>([]);
  const [later, setLater] = useState(false);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<{ id: number; items: GiftItem[]; note: string } | null>(null);
  const [error, setError] = useState('');
  const [who, setWho] = useState(characters[0]?.identifier ?? '');
  useEffect(() => setMounted(true), []);

  const rest = gifts.filter((g) => !done.includes(g.id));
  const gift = open ? gifts.find((g) => g.id === open.id) ?? { id: open.id, from: '' } : rest[0];
  if (!mounted || !gift || later) return null;

  const unwrap = async () => {
    if (busy || open || !who) return;
    setBusy(true);
    setError('');
    try {
      // dėžutė bent sekundę krato, kad būtų įtampos
      const [r] = await Promise.all([doClaimGift(gift.id, who), new Promise((x) => setTimeout(x, 1000))]);
      if (r.ok) { setOpen({ id: gift.id, items: r.items, note: r.note }); navigator.vibrate?.([30, 60, 120]); }
      else setError(r.message);
    } catch {
      setError('Ryšio klaida. Pabandyk dar kartą.');
    }
    setBusy(false);
  };
  const next = () => {
    setDone((d) => [...d, gift.id]);
    setOpen(null);
    router.refresh();
  };

  return createPortal(
    <div className={`gift ${open ? 'opened' : ''}`} role="dialog" aria-modal="true" aria-label="Gavai dovaną">
      <span className="gift-rays" aria-hidden />
      {open && (
        <div className="gift-confetti" aria-hidden>
          {Array.from({ length: 140 }, (_, i) => (
            <i key={i} style={{ left: `${(i * 61) % 100}%`, background: COLORS[i % COLORS.length], animationDelay: `${(i % 35) * 0.05}s`, animationDuration: `${2.2 + (i % 9) * 0.25}s` }} />
          ))}
        </div>
      )}
      <div className="gift-in">
        <h2>{open ? 'Tau padovanojo!' : 'Gavai dovaną!'}</h2>
        {gift.from && <p>Nuo <b>{gift.from}</b></p>}
        <button type="button" className={`gift-box ${busy ? 'shake' : ''} ${open ? 'open' : ''}`} onClick={unwrap} disabled={busy || !!open || !who} aria-label="Atidaryti dovaną">
          <span className="gift-lid"><span className="gift-bow" /></span>
          <span className="gift-body" />
        </button>
        {open ? (
          <>
            <ul className="gift-items">{open.items.map((it, i) => <li key={i} style={{ animationDelay: `${0.25 + i * 0.2}s` }}><i aria-hidden>{it.icon}</i>{it.label}</li>)}</ul>
            {open.note && <p className="gift-note">{open.note}</p>}
            <button type="button" className="btn btn-primary btn-lg" autoFocus onClick={next}>{rest.length > 1 ? 'Kita dovana' : 'Ačiū!'}</button>
          </>
        ) : (
          <>
            <p className="gift-hint">{who ? (busy ? 'Atidaroma…' : 'Paspausk dėžutę') : 'Dovaną galėsi atsiimti, kai turėsi personažą mieste.'}</p>
            {characters.length > 1 && (
              <select className="input" aria-label="Kuriam personažui" value={who} onChange={(e) => setWho(e.target.value)}>
                {characters.map((c) => <option key={c.identifier} value={c.identifier}>Gaus: {c.name}</option>)}
              </select>
            )}
            {error && <div className="alert sm bad" role="alert">{error}</div>}
            <button type="button" className="linkbtn" onClick={() => setLater(true)}>Vėliau</button>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
