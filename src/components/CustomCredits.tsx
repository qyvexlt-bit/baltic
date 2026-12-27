'use client';
import { useState } from 'react';
import Link from 'next/link';
import { PayButton } from '@/components/PaySwipe';
import { CREDIT_MAX, CREDIT_MIN, CREDIT_STEP, creditsError, creditsToEur, fmtEur } from '@/lib/credits';

const QUICK = [50, 100, 500, 1000, 2000, 5000];

export function CustomCredits() {
  const [text, setText] = useState('100');
  const n = Number(text || 0);
  const error = creditsError(n);

  const set = (v: number) => setText(String(v));
  // mygtukai visada palieka kiekį, kuris dalinasi iš žingsnio ir telpa į ribas
  const bump = (d: number) => set(Math.min(CREDIT_MAX, Math.max(CREDIT_MIN, Math.round((n + d) / CREDIT_STEP) * CREDIT_STEP)));
  const rounded = Math.min(CREDIT_MAX, Math.max(CREDIT_MIN, Math.round(n / CREDIT_STEP) * CREDIT_STEP));

  return (
    <div className="card pad2 custom">
      <h4>Savo dydžio paketas</h4>
      <p className="muted small">Įrašyk, kiek kreditų nori. Galima pirkti tik dešimtimis arba šimtais, pvz. 70, 250 ar 1300.</p>
      <div className="stepper">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => bump(-100)}>−100</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => bump(-10)}>−10</button>
        <input
          className="input" inputMode="numeric" aria-label="Kreditų kiekis" aria-invalid={!!error}
          value={text} onChange={(e) => setText(e.target.value.replace(/\D/g, '').slice(0, 6))}
        />
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => bump(10)}>+10</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => bump(100)}>+100</button>
      </div>
      <div className="chips">
        {QUICK.map((q) => (
          <button type="button" key={q} className={`fchip ${n === q ? 'on' : ''}`} onClick={() => set(q)}>{q.toLocaleString('lt-LT')} kr.</button>
        ))}
      </div>
      {error && (
        <p className="bad-t small" role="alert">
          {error}
          {text !== '' && rounded !== n && <> <button type="button" className="linkbtn" onClick={() => set(rounded)}>Naudoti {rounded} kr.</button></>}
        </p>
      )}
      <div className="custom-foot">
        <div><small>Mokėsi</small><b>{error ? '—' : fmtEur(creditsToEur(n))}</b></div>
        <PayButton href={`/panel/topup/pay?kr=${n}`} label={`${n} kr.`} price={error ? '' : fmtEur(creditsToEur(n))} disabled={!!error} primary />
        {!error && <Link className="btn btn-ghost btn-sm" href={`/panel/topup/pay?kr=${n}&gift=1`}>🎁 Dovanoti draugui</Link>}
      </div>
    </div>
  );
}
