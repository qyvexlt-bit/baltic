import { fmtDate } from '@/lib/format';
import { fmtEur } from '@/lib/credits';
import { approvePayment, cancelPayment } from '@/app/panel/admin/actions';
import { ActionButton } from './admin/Actions';

const ST: Record<string, [string, string]> = { pending: ['Laukia', 'warn'], paid: ['Apmokėta', 'ok'], cancelled: ['Atmesta', 'bad'] };

/** Apmokėjimo kodų lentelė su „Apmokėta / Atmesti“ laukiantiems. */
export function PaymentTable({ rows }: { rows: any[] }) {
  return (
    <div className="tbl-wrap"><table className="tbl">
      <thead><tr><th>Kodas</th><th>Žaidėjas</th><th>Kreditai</th><th>Kaina</th><th>Sukurta</th><th>Būsena</th><th /></tr></thead>
      <tbody>{rows.map((r) => (
        <tr key={r.code}><td><code>{r.code}</code></td><td>{r.char_name}<br /><small className="muted">{r.discord_id}</small></td>
          <td>{r.credits}{r.bonus > 0 ? ` +${r.bonus}` : ''}</td><td>{fmtEur(Number(r.price_eur))}</td><td>{fmtDate(r.created_at)}</td>
          <td><span className={`badge ${ST[r.status][1]}`}>{ST[r.status][0]}</span>{r.status === 'pending' && r.reported_at && <><br /><span className="badge ok">Pranešė: apmokėjo</span></>}{r.handled_by && <><br /><small className="muted">{r.handled_by}</small></>}</td>
          <td>{r.status === 'pending' && (
            <div className="acts">
              <ActionButton action={approvePayment.bind(null, r.code)} confirm={`Ar tikrai gavai pinigus už ${r.code}?`}>Apmokėta</ActionButton>
              <ActionButton action={cancelPayment.bind(null, r.code)} confirm={`Atmesti kodą ${r.code}?`} className="btn btn-danger btn-sm">Atmesti</ActionButton>
            </div>)}</td></tr>))}</tbody>
    </table></div>
  );
}
