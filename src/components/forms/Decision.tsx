'use client';
import { useState } from 'react';

const QUICK = ['Sveikiname! Administracija su tavimi susisieks Discord.', 'Atsakymai per trumpi, aprašyk plačiau.', 'Trūksta RP patirties.', 'Šiuo metu pozicija jau užimta.'];

export function Decision() {
  const [reason, setReason] = useState('');
  return (
    <>
      <label className="fld"><span>Komentaras žaidėjui (neprivaloma)</span><textarea className="input" name="reason" maxLength={600} value={reason} onChange={(e) => setReason(e.target.value)} /></label>
      <div className="an-row">{QUICK.map((q) => <button type="button" key={q} className="btn btn-ghost btn-sm" onClick={() => setReason(q)}>{q}</button>)}</div>
      <div className="an-row">
        <button className="btn btn-primary" name="status" value="accepted">Priimti</button>
        <button className="btn btn-danger" name="status" value="rejected">Atmesti</button>
        <button className="btn btn-ghost" name="status" value="note">Tik išsaugoti pastabą</button>
      </div>
    </>
  );
}
