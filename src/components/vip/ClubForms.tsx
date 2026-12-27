'use client';
import { useState, useTransition } from 'react';
import { doJoinGiveaway, doVanityPlate } from '@/app/panel/actions';
import { ask } from '@/lib/ask';

export function VanityPlate({ cars }: { cars: { plate: string; label: string }[] }) {
  const [old, setOld] = useState(cars[0]?.plate ?? '');
  const [next, setNext] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, start] = useTransition();
  if (!cars.length) return <p className="muted small">Garaže nėra mašinos. Pastatyk mašiną į garažą ir grįžk.</p>;
  return (
    <form
      className="club-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!(await ask(`Pakeisti ${old} į ${next.toUpperCase()}? Teisė bus panaudota.`))) return;
        start(async () => setMsg(await doVanityPlate(old, next)));
      }}
    >
      <select className="input" aria-label="Mašina" value={old} onChange={(e) => setOld(e.target.value)}>
        {cars.map((c) => <option key={c.plate} value={c.plate}>{c.label} ({c.plate})</option>)}
      </select>
      <input className="input plate-in" aria-label="Nauji numeriai" placeholder="BALTIC" maxLength={8} required value={next} onChange={(e) => setNext(e.target.value.toUpperCase())} />
      <button className="btn btn-primary" disabled={pending}>{pending ? 'Keičiama…' : 'Pakeisti'}</button>
      {msg && <div className={`alert sm ${msg.ok ? 'ok' : 'bad'}`} role="status">{msg.message}</div>}
    </form>
  );
}

export function JoinButton({ id }: { id: number }) {
  const [msg, setMsg] = useState('');
  const [pending, start] = useTransition();
  return (
    <>
      <button type="button" className="btn btn-primary btn-sm" disabled={pending} onClick={() => start(async () => setMsg((await doJoinGiveaway(id)).message))}>Dalyvauti</button>
      {msg && <small className="muted" role="status">{msg}</small>}
    </>
  );
}
