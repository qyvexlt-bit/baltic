'use client';
import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { doCreateCode, doCreateCustomCode, doReportPaid } from '@/app/panel/actions';
import { CreditArt } from './Art';
import { AutoRefresh } from './AutoRefresh';
import { GiftPicker, type Friend } from './GiftPicker';

export interface PayOrder {
  credits: number; price: string; packageId?: number;
  code?: string; status?: 'pending' | 'paid' | 'cancelled';
  ticketUrl?: string; reported?: boolean; giftTo?: string;
}

/** Mokėjimo kortelė ir žingsnių gidas. Kodas sukuriamas tik paspaudus mygtuką. */
export function PayFlow({ order, invite, gift = false }: { order: PayOrder; invite: string; gift?: boolean }) {
  const [friend, setFriend] = useState<Friend | null>(null);
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const { code, status, ticketUrl, reported } = order;
  const paid = status === 'paid';

  const create = () =>
    start(async () => {
      const to = gift ? friend?.id : undefined;
      if (gift && !to) return;
      const r = order.packageId ? await doCreateCode(order.packageId, to) : await doCreateCustomCode(order.credits, to);
      if (r.ok && 'code' in r && r.code) router.replace(`/panel/topup/pay?code=${r.code}`, { scroll: false });
      else setError(r.message);
    });
  const copy = async () => {
    try { await navigator.clipboard.writeText(code!); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch {}
  };
  const report = () =>
    start(async () => {
      const r = await doReportPaid(code!);
      setError(r.ok ? '' : r.message);
      router.refresh();
    });
  // kiek žingsnių jau atlikta: kodas → ticketas → „Apmokėjau“ → įskaityta
  const stage = paid ? 4 : reported ? 3 : ticketUrl ? 2 : code ? 1 : 0;
  const state = (n: number) => (n <= stage ? 'done' : n === stage + 1 ? 'now' : '');
  const step = (n: number, title: string, children: React.ReactNode) => (
    <li className={state(n)}><i>{state(n) === 'done' ? '✓' : n}</i><div><h3>{title}</h3>{children}</div></li>
  );

  return (
    <div className="pay">
      {status === 'pending' && <AutoRefresh seconds={5} />}
      <div className="pay-left">
        <div className="paycard">
          <div className="paycard-top"><span>BALTICRP</span><CreditArt size={30} /></div>
          <div className="paycard-num">{code ?? 'BRP-••••••'}</div>
          <div className="paycard-bot">
            <div><small>Kreditai</small><b>{order.credits.toLocaleString('lt-LT')} kr.</b></div>
            <div><small>Suma</small><b>{order.price}</b></div>
          </div>
        </div>
        {status === 'pending' && <span className="badge warn">{reported ? 'Tikrinama administracijos' : 'Laukia apmokėjimo'}</span>}
        {paid && <span className="badge ok">{order.giftTo ? 'Apmokėta, dovana išsiųsta' : 'Apmokėta, kreditai įskaityti'}</span>}
        {(order.giftTo || (gift && !code)) && <span className="badge gold">🎁 {order.giftTo ? `Dovana → ${order.giftTo}` : 'Dovana draugui'}</span>}
        {status === 'cancelled' && <span className="badge bad">Kodas atmestas</span>}
        {paid && <span className="paid-mark" aria-hidden>✓</span>}
        <Link className="cart-more" href="/panel/topup">← Grįžti prie paketų</Link>
      </div>

      <div className="card pad2">
        {status === 'cancelled' ? (
          <><h3>Šis kodas atmestas</h3><p className="muted">Grįžk prie paketų ir pasirink iš naujo.</p></>
        ) : (
          <>
          <div className="progress" role="progressbar" aria-label="Mokėjimo eiga" aria-valuemin={0} aria-valuemax={4} aria-valuenow={stage}>
            <span><i style={{ width: `${stage * 25}%` }} /></span><b>{stage}/4</b>
          </div>
          <ol className="guide">
            {step(1, 'Gauk mokėjimo kodą', code ? (
              <><p>Tavo kodas paruoštas. Nusikopijuok jį.</p><button type="button" className="btn btn-ghost btn-sm" onClick={copy}>{copied ? 'Nukopijuota ✓' : 'Kopijuoti kodą'}</button></>
            ) : (
              <>
                <p>{gift ? 'Kreditus gaus draugas, kai administracija patvirtins mokėjimą.' : 'Kodas susieja mokėjimą su tavo personažu.'}</p>
                {gift && <GiftPicker onChange={setFriend} />}
                <button type="button" className="btn btn-primary" disabled={pending || (gift && !friend)} onClick={create}>{pending ? 'Kuriama…' : 'Gauti kodą'}</button>
                {error && <div className="alert sm bad" role="alert">{error}</div>}
              </>
            ))}
            {step(2, 'Atidaryk Paramos centrą', (
              <>
                <p>{ticketUrl ? 'Ticketas atidarytas.' : 'Discord serveryje spausk „Apmokėjimas“ ir įvesk kodą. Ticketas atsidarys pats.'}</p>
                <a className={`btn btn-sm ${stage === 1 ? 'btn-primary' : 'btn-ghost'}`} href={ticketUrl ?? invite} target="_blank" rel="noreferrer">{ticketUrl ? 'Eiti į ticketą' : 'Atidaryti Discord'}</a>
              </>
            ))}
            {step(3, 'Apmokėk per PayPal', (
              <>
                <p>Mokėk per PayPal „Goods and Services“. Sumą, el. paštą ir paskirtį rasi tickete.</p>
                {!paid && (
                  <button type="button" className={`btn btn-sm ${stage === 2 ? 'btn-primary' : 'btn-ghost'}`} disabled={pending || stage !== 2} onClick={report}>
                    {reported ? 'Pranešta ✓' : pending && stage === 2 ? 'Siunčiama…' : 'Apmokėjau'}
                  </button>
                )}
                {stage === 2 && error && <div className="alert sm bad" role="alert">{error}</div>}
              </>
            ))}
            {step(4, gift || order.giftTo ? 'Draugas gauna dovaną' : 'Gauk kreditus', <p>{paid ? (order.giftTo ? 'Draugas pamatys dovaną prisijungęs.' : 'Viskas baigta, gali apsipirkti.') : 'Administracija patvirtins mokėjimą. Būsena čia atsinaujina pati.'}</p>)}
          </ol>
          </>
        )}
        {paid && <Link className="btn btn-primary" href="/panel/shop">Į parduotuvę</Link>}
      </div>
    </div>
  );
}
