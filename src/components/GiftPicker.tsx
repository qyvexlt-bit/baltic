'use client';
import { useEffect, useState } from 'react';
import { doFriendName } from '@/app/panel/actions';
import { DISCORD_ID } from '@/lib/vip-shared';

export interface Friend { id: string; name: string | null }

/** Draugo Discord ID laukas. Grąžina draugą tik kai ID teisingas. */
export function GiftPicker({ onChange }: { onChange: (f: Friend | null) => void }) {
  const [id, setId] = useState('');
  const [name, setName] = useState<string | null | undefined>(undefined);
  const valid = DISCORD_ID.test(id);
  useEffect(() => {
    setName(undefined);
    onChange(null);
    if (!valid) return;
    let off = false;
    doFriendName(id).then((n) => { if (!off) { setName(n); onChange({ id, name: n }); } }).catch(() => {});
    return () => { off = true; };
    // onChange sąmoningai ne priklausomybė: tikrinam tik pasikeitus ID
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  return (
    <div className="gift-pick">
      <label>Draugo Discord ID
        <input className="input num" inputMode="numeric" autoFocus placeholder="pvz. 123456789012345678" value={id} onChange={(e) => setId(e.target.value.replace(/\D/g, '').slice(0, 20))} />
      </label>
      {!valid ? <small className="muted">Discord: Nustatymai → Išplėstiniai → įjunk „Developer Mode“, tada dešiniu pelės mygtuku ant draugo → „Copy User ID“.</small>
        : name === undefined ? <small className="muted">Tikrinama…</small>
        : name ? <small className="gift-ok">✓ Gavėjas: <b>{name}</b></small>
        : <small className="gift-warn">Šis ID dar nėra jungęsis. Patikrink, ar teisingas: dovaną gaus tik šio ID savininkas, kai prisijungs.</small>}
    </div>
  );
}
