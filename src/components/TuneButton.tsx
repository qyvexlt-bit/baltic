'use client';
import { ask } from '@/lib/ask';
import { useState, useTransition } from 'react';
import { doFullTune } from '@/app/panel/actions';

export function TuneButton({ plate, price, stored }: { plate: string; price: number; stored: boolean }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; message: string } | null>(null);
  return (
    <>
      <button type="button" className="btn btn-primary btn-sm btn-block" disabled={pending || !stored}
        onClick={async () => {
          if (!(await ask(`Uždėti full tune mašinai ${plate} ${price ? `už ${price} kr.` : 'nemokamai (VIP)'}?`))) return;
          start(async () => setMsg(await doFullTune(plate)));
        }}>
        {!stored ? 'Full tune: pirma į garažą' : pending ? 'Vykdoma…' : price ? `Full tune • ${price} kr.` : 'Full tune • nemokamai'}
      </button>
      {msg && <div className={`alert sm ${msg.ok ? 'ok' : 'bad'}`}>{msg.message}</div>}
    </>
  );
}
