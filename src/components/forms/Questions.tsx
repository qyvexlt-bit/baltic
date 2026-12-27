'use client';
import { useState } from 'react';
import type { Question } from '@/lib/form-shared';

const EMPTY: Question = { text: '', type: 'long', min: 0, options: [] };

export function Questions({ initial }: { initial: Question[] }) {
  const [list, setList] = useState<Question[]>(initial.length ? initial : [EMPTY]);
  const edit = (i: number, p: Partial<Question>) => setList((l) => l.map((q, n) => (n === i ? { ...q, ...p } : q)));
  const up = (i: number) => setList((l) => { const n = [...l]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; return n; });
  return (
    <div className="fld">
      <span>Klausimai</span>
      <input type="hidden" name="questions" value={JSON.stringify(list)} />
      {list.map((q, i) => (
        <div key={i} className="an-q">
          <input className="input" value={q.text} maxLength={200} placeholder={`${i + 1} klausimas`} onChange={(e) => edit(i, { text: e.target.value })} />
          <select className="input" value={q.type} onChange={(e) => edit(i, { type: e.target.value as Question['type'] })}>
            <option value="long">Ilgas atsakymas</option><option value="short">Trumpas atsakymas</option><option value="choice">Pasirinkimas</option>
          </select>
          {q.type === 'long' && <label className="fld"><small>Mažiausiai simbolių (0 – neribojama)</small><input className="input" type="number" min={0} max={500} value={q.min} onChange={(e) => edit(i, { min: Number(e.target.value) })} /></label>}
          {q.type === 'choice' && <input className="input" value={q.options.join(';')} placeholder="Bent du variantai, atskirti ; (Taip;Ne)" onChange={(e) => edit(i, { options: e.target.value.split(';') })} />}
          <div className="an-row">
            <button type="button" className="btn btn-ghost btn-sm" disabled={!i} onClick={() => up(i)}>Aukštyn</button>
            <button type="button" className="btn btn-danger btn-sm" disabled={list.length === 1} onClick={() => setList((l) => l.filter((_, n) => n !== i))}>Šalinti</button>
          </div>
        </div>
      ))}
      <button type="button" className="btn btn-ghost btn-sm" disabled={list.length >= 15} onClick={() => setList((l) => [...l, EMPTY])}>Pridėti klausimą</button>
    </div>
  );
}
