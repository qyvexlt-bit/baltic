import { query } from '@/lib/db';
import { requirePanelAdmin } from '@/lib/panel';
import { fmtDate } from '@/lib/format';
import { approvePayment, cancelPayment } from '../actions';

export default async function Payments() {
  await requirePanelAdmin();
  const rows = await query<any>(`SELECT * FROM balticrp_payment_codes ORDER BY status='pending' DESC, created_at DESC LIMIT 200`);
  const pend = rows.filter((r: any) => r.status === 'pending');
  const hist = rows.filter((r: any) => r.status !== 'pending');
  return (
    <>
      <h1 className="ph">Apmokėjimo kodai</h1>
      <p className="muted">Žaidėjas atidaro ticketą Discord ir nurodo kodą. Kai apmoka – spausk „Apmokėta“, kreditai įskaitomi iškart.</p>
      <div className="card pad2">
        <h4>Laukiantys ({pend.length})</h4>
        {pend.length === 0 ? <p className="muted">Nėra.</p> : (
          <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Kodas</th><th>Žaidėjas</th><th>Kreditai</th><th>Kaina</th><th>Sukurta</th><th /></tr></thead>
            <tbody>{pend.map((r: any) => (
              <tr key={r.code}><td><code>{r.code}</code></td><td>{r.char_name}<br /><small className="muted">{r.discord_id}</small></td>
                <td>{r.credits}{r.bonus > 0 ? ` +${r.bonus}` : ''}</td><td>{Number(r.price_eur)} €</td><td>{fmtDate(r.created_at)}</td>
                <td className="acts">
                  <form action={approvePayment}><input type="hidden" name="code" value={r.code} /><button className="btn btn-primary btn-sm">Apmokėta</button></form>
                  <form action={cancelPayment}><input type="hidden" name="code" value={r.code} /><button className="btn btn-danger btn-sm">Atmesti</button></form>
                </td></tr>))}</tbody></table></div>
        )}
      </div>
      <div className="card pad2">
        <h4>Istorija</h4>
        <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Kodas</th><th>Žaidėjas</th><th>Kreditai</th><th>Kaina</th><th>Būsena</th><th>Patvirtino</th></tr></thead>
          <tbody>{hist.map((r: any) => (
            <tr key={r.code}><td><code>{r.code}</code></td><td>{r.char_name}</td><td>{r.credits}{r.bonus > 0 ? ` +${r.bonus}` : ''}</td><td>{Number(r.price_eur)} €</td>
              <td><span className={`badge ${r.status === 'paid' ? 'ok' : 'bad'}`}>{r.status === 'paid' ? 'Apmokėta' : 'Atmesta'}</span></td><td>{r.handled_by || '—'}</td></tr>))}</tbody></table></div>
      </div>
    </>
  );
}
