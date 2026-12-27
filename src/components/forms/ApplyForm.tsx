'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useFormState, useFormStatus } from 'react-dom';
import { apply, type ApplyState } from '@/app/panel/anketos/actions';
import type { Question } from '@/lib/form-shared';

function Send({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return <button className="btn btn-primary" disabled={disabled || pending}>{pending ? 'Siunčiama…' : 'Siųsti anketą'}</button>;
}

export function ApplyForm({ id, questions, draftKey }: { id: number; questions: Question[]; draftKey: string }) {
  const [state, action] = useFormState<ApplyState, FormData>(apply, {});
  const [val, setVal] = useState<Record<string, string>>({});
  const [agree, setAgree] = useState(false);
  useEffect(() => { try { setVal(JSON.parse(localStorage.getItem(draftKey) || '{}')); } catch {} }, [draftKey]);
  useEffect(() => { if (state.ok) try { localStorage.removeItem(draftKey); } catch {} }, [state, draftKey]);
  const set = (k: string, v: string) => setVal((old) => {
    const next = { ...old, [k]: v };
    try { localStorage.setItem(draftKey, JSON.stringify(next)); } catch {}
    return next;
  });
  const done = questions.filter((q) => { const v = (val[q.text] || '').trim(); return v && v.length >= q.min; }).length;

  if (state.ok) return (
    <div className="card empty">
      <h3>Anketa išsiųsta</h3>
      <p className="muted">Atsakymą gausi Discord žinute, o būseną matysi svetainėje.</p>
      <Link className="btn btn-primary" href="/panel/anketos">Mano anketos</Link>
    </div>
  );
  return (
    <>
      <div className="card an-bar">
        <small>Atsakyta {done} iš {questions.length}. Juodraštis saugomas šiame įrenginyje.</small>
        <progress value={done} max={questions.length} />
      </div>
      <form action={action} className="card pad an-form">
        <input type="hidden" name="id" value={id} />
        {questions.map((q, i) => {
          const v = val[q.text] || '';
          const props = { className: 'input', name: `q${i}`, value: v, required: true,
            onChange: (e: { target: { value: string } }) => set(q.text, e.target.value) };
          return (
            <label key={i} className="fld">
              <span>{q.text}</span>
              {q.type === 'choice' ? (
                <select {...props}><option value="">Pasirink…</option>{q.options.map((o) => <option key={o}>{o}</option>)}</select>
              ) : q.type === 'short' ? <input {...props} maxLength={200} /> : (
                <>
                  <textarea {...props} rows={4} maxLength={1500} />
                  <small>{v.trim().length < q.min ? `Dar bent ${q.min - v.trim().length} simb.` : `${v.length} / 1500`}</small>
                </>
              )}
            </label>
          );
        })}
        <label className="an-check"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /> Patvirtinu, kad atsakiau sąžiningai ir pats.</label>
        {state.error && <div className="alert bad" role="alert">{state.error}</div>}
        <Send disabled={!agree} />
      </form>
    </>
  );
}
