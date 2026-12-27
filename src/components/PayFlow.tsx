'use client';
import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { doCreateCode, doCreateCustomCode } from '@/app/panel/actions';
import { CreditArt } from './Art';
import { AutoRefresh } from './AutoRefresh';

export interface PayOrder {
  credits: number; price: string; packageId?: number;
  code?: string; status?: 'pending' | 'paid' | 'cancelled';
}

/** Mokėjimo kortelė ir žingsnių gidas. Kodas sukuriamas tik paspaudus mygtuką. */
export function PayFlow({ order, invite }: { order: PayOrder; invite: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const { code, status } = order;
  const paid = status === 'paid';

  const create = () =>
    start(async () => {
      const r = order.packageId ? await doCreateCode(order.packageId) : await doCreateCustomCode(order.credits);
      if (r.ok && 'code' in r && r.code) router.replace(`/panel/topup/pay?code=${r.code}`, { scroll: false });
      else setError(r.message);
    });
  const copy = async () => {
    try { await navigator.clipboard.writeText(code!); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch {}
  };
  const state = (n: number) => (paid || (n === 1 && code) ? 'done' : (n === 1 && !code) || (n === 2 && status === 'pending') ? 'now' : '');
  const step = (n: number, title: string, children: React.ReactNode) => (
    <li className={state(n)}><i>{state(n) === 'done' ? '✓' : n}</i><div><h3>{title}</h3>{children}</div></li>
  );

  return (
    <div className="pay">
      {status === 'pending' && <AutoRefresh seconds={10} />}
      <div className="pay-left">
        <div className="paycard">
          <div className="paycard-top"><span>BALTICRP</span><CreditArt size={30} /></div>
          <div className="paycard-num">{code ?? 'BRP-••••••'}</div>
          <div className="paycard-bot">
            <div><small>Kreditai</small><b>{order.credits.toLocaleString('lt-LT')} kr.</b></div>
            <div><small>Suma</small><b>{order.price}</b></div>
          </div>
        </div>
        {status === 'pending' && <span className="badge warn">Laukia apmokėjimo</span>}
        {paid && <span className="badge ok">Apmokėta, kreditai įskaityti</span>}
        {status === 'cancelled' && <span className="badge bad">Kodas atmestas</span>}
        <Link className="cart-more" href="/panel/topup">← Grįžti prie paketų</Link>
      </div>

      <div className="card pad2">
        {status === 'cancelled' ? (
          <><h3>Šis kodas atmestas</h3><p className="muted">Grįžk prie paketų ir pasirink iš naujo.</p></>
        ) : (
          <ol className="guide">
            {step(1, 'Gauk mokėjimo kodą', code ? (
              <><p>Tavo kodas paruoštas. Nusikopijuok jį.</p><button type="button" className="btn btn-ghost btn-sm" onClick={copy}>{copied ? 'Nukopijuota ✓' : 'Kopijuoti kodą'}</button></>
            ) : (
              <>
                <p>Kodas susieja mokėjimą su tavo personažu.</p>
                <button type="button" className="btn btn-primary" disabled={pending} onClick={create}>{pending ? 'Kuriama…' : 'Gauti kodą'}</button>
                {error && <div className="alert sm bad" role="alert">{error}</div>}
              </>
            ))}
            {step(2, 'Atidaryk Paramos centrą', (
              <>
                <p>Discord serveryje spausk „Apmokėjimas“ ir įvesk kodą.</p>
                <a className={`btn btn-sm ${status === 'pending' ? 'btn-primary' : 'btn-ghost'}`} href={invite} target="_blank" rel="noreferrer">Atidaryti Discord</a>
              </>
            ))}
            {step(3, 'Apmokėk per PayPal', <p>Pasirink PayPal – botas parodys sumą, el. paštą ir mokėjimo paskirtį.</p>)}
            {step(4, 'Gauk kreditus', <p>{paid ? 'Viskas baigta, gali apsipirkti.' : 'Administracija patvirtins mokėjimą ir kreditai bus įskaityti. Būsena čia atsinaujina pati.'}</p>)}
          </ol>
        )}
        {paid && <Link className="btn btn-primary" href="/panel/shop">Į parduotuvę</Link>}
      </div>
    </div>
  );
}
