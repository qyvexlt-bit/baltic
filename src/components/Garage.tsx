'use client';
import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { VehicleCard } from './VehicleCard';
import { TuneButton } from './TuneButton';
import { doVanityPlate } from '@/app/panel/actions';
import { ask } from '@/lib/ask';
import type { VehicleInfo } from '@/lib/players';

type Item = { v: VehicleInfo; image?: string };
type Msg = { ok: boolean; message: string } | null;

const WHERE = {
  garage: ['ok', 'Garaže, nekonfiskuota'],
  out: ['warn', 'Išvažiavusi, nekonfiskuota'],
  pound: ['bad', 'Konfiskuota (aikštelėje)'],
};

export function Garage({ items, tunePrice, plates }: { items: Item[]; tunePrice: number; plates: number }) {
  const [sel, setSel] = useState<string | null>(null);
  const [next, setNext] = useState('');
  const [msg, setMsg] = useState<Msg>(null);
  const [pending, start] = useTransition();
  const car = items.find((x) => x.v.plate === sel);
  const open = (plate: string) => { setSel(plate); setNext(''); setMsg(null); };
  useEffect(() => {
    if (!sel) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setSel(null); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [sel]);

  const rename = async (old: string) => {
    const plate = next.toUpperCase().trim().replace(/\s+/g, ' ');
    if (!(await ask(`Pakeisti numerius ${old} į ${plate}? Viena keitimo teisė bus panaudota.`))) return;
    start(async () => {
      try {
        const r = await doVanityPlate(old, plate);
        setMsg(r);
        if (r.ok) { setSel(plate); setNext(''); }
      } catch {
        setMsg({ ok: false, message: 'Ryšio klaida. Patikrink numerius prieš bandydamas dar kartą.' });
      }
    });
  };

  return (
    <>
      <div className="vgrid wide">
        {items.map(({ v, image }) => (
          <div key={v.plate} className="vopen" role="button" tabIndex={0} onClick={() => open(v.plate)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(v.plate); } }}>
            <VehicleCard v={v} image={image} />
          </div>
        ))}
      </div>
      {car && (
        <div className="modal" onClick={(e) => { if (e.target === e.currentTarget) setSel(null); }}>
          <div className="card modal-box" role="dialog" aria-modal="true" aria-label={car.v.label}>
            <div className="modal-head">
              <h3>{car.v.customName || car.v.label}</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSel(null)} autoFocus>Uždaryti</button>
            </div>
            <div className={`alert sm ${car.v.state === 'pound' ? 'bad' : 'ok'}`}><b>{WHERE[car.v.state][1]}</b></div>
            <VehicleCard v={car.v} image={car.image} />
            <p className="muted">
              Rida: {Math.round(car.v.mileage)}{car.v.parking ? `. Vieta: ${car.v.parking}` : ''}. Full tune: {car.v.tuned ? 'uždėtas' : 'neuždėtas'}.
            </p>
            {!car.v.tuned && <TuneButton key={car.v.plate} plate={car.v.plate} price={tunePrice} stored={car.v.state === 'garage'} />}
            <form className="vplate" onSubmit={(e) => { e.preventDefault(); rename(car.v.plate); }}>
              <b>Keisti numerius</b>
              <small>Turi keitimų: {plates}</small>
              {plates < 1 ? <p className="muted">Keitimą gauni su VIP arba laimėjęs VIP rate. <Link href="/panel/vip">VIP planai</Link></p>
                : car.v.state !== 'garage' ? <p className="muted">Pirma pastatyk mašiną į garažą.</p>
                : (
                  <>
                    <input className="input plate-in" aria-label="Nauji numeriai" placeholder="BALTIC" minLength={2} maxLength={8} pattern="[A-Za-z0-9 ]{2,8}" required value={next} onChange={(e) => setNext(e.target.value.toUpperCase())} />
                    <button className="btn btn-primary btn-sm" disabled={pending}>{pending ? 'Keičiama…' : 'Pakeisti numerius'}</button>
                  </>
                )}
              {msg && <div className={`alert sm ${msg.ok ? 'ok' : 'bad'}`} role="status">{msg.message}</div>}
            </form>
          </div>
        </div>
      )}
    </>
  );
}
