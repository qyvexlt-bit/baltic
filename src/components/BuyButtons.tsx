'use client';
import { ask } from '@/lib/ask';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { doBuyVip, doCreateCode } from '@/app/panel/actions';

export function BuyVip({ planId, name, price, days }: { planId: number; name: string; price: number; days: number }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const router = useRouter();
  return (
    <>
      <button
        className="btn btn-primary btn-block"
        disabled={pending}
        onClick={async () => {
          if (!(await ask(`Pirkti VIP „${name}“ už ${price} kr. (${days} d.)?`))) return;
          start(async () => {
            const r = await doBuyVip(planId);
            setMsg({ ok: r.ok, text: r.message });
            if (r.ok) router.refresh();
          });
        }}
      >
        {pending ? 'Vykdoma…' : `Pirkti • ${price} kr.`}
      </button>
      {msg && <div className={`alert sm ${msg.ok ? 'ok' : 'bad'}`}>{msg.text}</div>}
    </>
  );
}

export function BuyPackage({ packageId, primary }: { packageId: number; primary?: boolean }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const router = useRouter();
  return (
    <>
      <button
        className={`btn btn-sm ${primary ? 'btn-primary' : 'btn-ghost'}`}
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await doCreateCode(packageId);
            setMsg({ ok: r.ok, text: r.ok && 'code' in r && r.code ? `Tavo kodas: ${r.code}` : r.message });
            router.refresh();
          })
        }
      >
        {pending ? '…' : 'Pirkti'}
      </button>
      {msg && <div className={`alert sm ${msg.ok ? 'ok' : 'bad'}`}>{msg.text}</div>}
    </>
  );
}
