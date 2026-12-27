'use client';
import { useTransition } from 'react';
import { ask } from '@/lib/ask';

function toast(ok: boolean, text: string) {
  const t = document.createElement('div');
  t.className = `toast ${ok ? 'ok' : 'bad'}`;
  t.setAttribute('role', 'status');
  t.textContent = text;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 4000);
}

/** Mygtukas serverio veiksmui: paklausia patvirtinimo ir parodo, kuo baigėsi. */
export function ActionButton({ action, confirm, className = 'btn btn-primary btn-sm', children }: {
  action: () => Promise<{ ok: boolean; message: string }>; confirm?: string; className?: string; children: React.ReactNode;
}) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button" className={className} disabled={pending}
      onClick={async () => {
        if (confirm && !(await ask(confirm))) return;
        start(async () => {
          try {
            const r = await action();
            toast(r.ok, r.message);
          } catch {
            toast(false, 'Nepavyko. Pabandyk dar kartą.');
          }
        });
      }}
    >
      {pending ? '…' : children}
    </button>
  );
}

/** Paprastos formos mygtukas, kuris prieš siunčiant paklausia. */
export function ConfirmSubmit({ confirm, className, disabled, children }: {
  confirm: string; className: string; disabled?: boolean; children: React.ReactNode;
}) {
  return (
    <button
      type="submit" className={className} disabled={disabled}
      onClick={async (e) => {
        e.preventDefault();
        const b = e.currentTarget;
        if (await ask(confirm)) b.form?.requestSubmit();
      }}
    >
      {children}
    </button>
  );
}
