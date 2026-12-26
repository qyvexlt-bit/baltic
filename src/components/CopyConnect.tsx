'use client';
import { useState } from 'react';

export function CopyConnect({ address }: { address: string }) {
  const [done, setDone] = useState(false);
  const cmd = `connect ${address}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(cmd); setDone(true); setTimeout(() => setDone(false), 1500); } catch {}
  };
  return (
    <div className="f8">
      <kbd>F8</kbd><code>{cmd}</code>
      <button type="button" onClick={copy}>{done ? 'Nukopijuota ✓' : 'Kopijuoti'}</button>
    </div>
  );
}
