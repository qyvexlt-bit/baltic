'use client';
import { useState } from 'react';
import { useFormState, useFormStatus } from 'react-dom';
import { createGiveawayAction, giveVipAction, saveTierAction } from '@/app/panel/admin/actions';

function Save({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return <button className="btn btn-primary" disabled={pending}>{pending ? 'Vykdoma…' : label}</button>;
}
const Note = ({ state }: { state: { ok: boolean; message: string } | null }) =>
  state ? <div className={`alert sm ${state.ok ? 'ok' : 'bad'}`} role="status">{state.message}</div> : null;

export function GiveVip({ people, target }: { people?: { identifier: string; name: string }[]; target?: { identifier: string; name: string }[] }) {
  const [state, action] = useFormState(giveVipAction, null);
  const [days, setDays] = useState('30');
  const [tier, setTier] = useState('elite');
  const perks = tier === 'legendary' ? 1 : 0;
  return (
    <form action={action} className="card pad2 adm-form">
      <h4>Duoti VIP</h4>
      {target ? (
        <label>Personažas
          <select className="input" name="target">{target.map((t) => <option key={t.identifier} value={t.identifier}>{t.name}</option>)}</select>
        </label>
      ) : (
        <label>Žaidėjas (vardas iš sąrašo arba Discord ID)
          <input className="input" name="target" list="vip-people" required placeholder="Pradėk rašyti vardą…" />
          <datalist id="vip-people">{people?.map((t) => <option key={t.identifier} value={t.identifier}>{t.name}</option>)}</datalist>
        </label>
      )}
      <label>Lygis
        <select className="input" name="tier" value={tier} onChange={(e) => setTier(e.target.value)}><option value="elite">Elite</option><option value="legendary">Legenda</option></select>
      </label>
      <label>Trukmė
        <select className="input" name="days" value={days} onChange={(e) => setDays(e.target.value)}>
          <option value="7">1 savaitė</option><option value="30">1 mėnuo</option><option value="90">3 mėnesiai</option><option value="0">Visam laikui</option>
        </select>
      </label>
      <label>Vardiniai numeriai <input key={`p${tier}`} className="input" name="plates" type="number" min={0} max={20} defaultValue={perks} /></label>
      <label>Nemokami full tune <input key={`t${tier}`} className="input" name="tunes" type="number" min={0} max={20} defaultValue={perks} /></label>
      <Save label="Suteikti VIP" />
      <Note state={state} />
    </form>
  );
}

export function TierForm({ t }: { t: { tier: string; name: string; color: string; discount: number; spins: number; role_id: string | null } }) {
  const [state, action] = useFormState(saveTierAction, null);
  return (
    <form action={action} className="card pad2 adm-form" style={{ borderTop: `3px solid ${t.color}` }}>
      <h4>{t.name}</h4>
      <input type="hidden" name="tier" value={t.tier} />
      <label>Pavadinimas <input className="input" name="name" defaultValue={t.name} required /></label>
      <label>Spalva <input className="input color" name="color" type="color" defaultValue={t.color} /></label>
      <label>Nuolaida % <input className="input" name="discount" type="number" min={0} max={90} defaultValue={t.discount} required /></label>
      <label>Prasukimų per dieną <input className="input" name="spins" type="number" min={0} max={20} defaultValue={t.spins} required /></label>
      <label>Discord rolės ID <input className="input" name="role_id" defaultValue={t.role_id ?? ''} /></label>
      <Save label="Išsaugoti" />
      <Note state={state} />
    </form>
  );
}

export function GiveawayForm() {
  const [state, action] = useFormState(createGiveawayAction, null);
  return (
    <form action={action} className="card pad2 adm-form">
      <h4>Naujas VIP giveaway</h4>
      <label>Pavadinimas <input className="input" name="title" required maxLength={100} /></label>
      <label>Prizas <input className="input" name="prize" required maxLength={200} /></label>
      <label>Kam <select className="input" name="min_tier"><option value="elite">Elite ir Legenda</option><option value="legendary">Tik Legenda</option></select></label>
      <label>Trukmė valandomis <input className="input" name="hours" type="number" min={1} max={2160} defaultValue={72} required /></label>
      <Save label="Paskelbti" />
      <Note state={state} />
    </form>
  );
}
