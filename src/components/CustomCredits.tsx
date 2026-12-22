'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { doCreateCustomCode } from '@/app/panel/actions';
import { CREDIT_MAX, CREDIT_MIN, CREDIT_STEP, creditsError, creditsToEur, fmtEur } from '@/lib/credits';

const QUICK = [50, 100, 500, 1000, 2000, 5000];

export function CustomCredits() {
  const [text, setText] = useState('100');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const n = Number(text || 0);
  const error = creditsError(n);

  const set = (v: number) => { setText(String(v)); setMsg(null); };
  // mygtukai visada palieka kiekį, kuris dalinasi iš žingsnio ir telpa į ribas
  const bump = (d: number) => set(Math.min(CREDIT_MAX, Math.max(CREDIT_MIN, Math.round((n + d) / CREDIT_STEP) * CREDIT_STEP)));
  const rounded = Math.min(CREDIT_MAX, Math.max(CREDIT_MIN, Math.round(n / CREDIT_STEP) * CREDIT_STEP));

  return (
    <form
      className="card pad2 custom"
      onSubmit={(e) => {
        e.preventDefault();
        if (error || pending) return;
        start(async () => {
          const r = await doCreateCustomCode(n);
          setMsg({ ok: r.ok, text: r.ok && 'code' in r && r.code ? `Tavo kodas: ${r.code} (${n} kr.)` : r.message });
          router.refresh();
        });
      }}
    >
      <h4>Savo dydžio paketas</h4>
      <p className="muted small">Įrašyk, kiek kreditų nori. Galima pirkti tik dešimtimis arba šimtais, pvz. 70, 250 ar 1300.</p>
      <div className="stepper">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => bump(-100)}>−100</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => bump(-10)}>−10</button>
        <input
          className="input" inputMode="numeric" aria-label="Kreditų kiekis" aria-invalid={!!error}
          value={text} onChange={(e) => { setText(e.target.value.replace(/\D/g, '').slice(0, 6)); setMsg(null); }}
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
        <button className="btn btn-primary" disabled={!!error || pending}>{pending ? 'Vykdoma…' : 'Gauti kodą'}</button>
      </div>
      {msg && <div className={`alert sm ${msg.ok ? 'ok' : 'bad'}`} role="status">{msg.text}</div>}
    </form>
  );
}
