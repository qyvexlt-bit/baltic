import { query } from '@/lib/db';
import { requirePanelAdmin } from '@/lib/panel';
import { fmtDate } from '@/lib/format';
import { like, readQuery } from '@/lib/search';
import { AdminSearch } from '@/components/AdminSearch';
import { PaymentTable } from '@/components/PaymentTable';
import { deliverItem } from '../actions';

export default async function AdminOrders({ searchParams }: { searchParams: { q?: string } }) {
  await requirePanelAdmin();
  const q = readQuery(searchParams.q);
  const num = /^#?(\d{1,9})$/.exec(q)?.[1]; // „12“ arba „#12“ = užsakymo numeris
  const s = like(q);
  const where = !q ? '' : num && q.startsWith('#') ? 'WHERE o.id = ?'
    : `WHERE ${num ? 'o.id = ? OR ' : ''}i.name LIKE ? OR i.info LIKE ? OR o.char_name LIKE ? OR o.discord_id LIKE ?`;
  const params = !q ? [] : num && q.startsWith('#') ? [Number(num)] : [...(num ? [Number(num)] : []), s, s, s, s];
  const [rows, codes] = await Promise.all([
    query<any>(
      `SELECT i.id, i.order_id, i.name, i.qty, i.price, i.status, i.info, o.char_name, o.discord_id, o.created_at
         FROM balticrp_order_items i JOIN balticrp_orders o ON o.id = i.order_id ${where}
        ORDER BY i.status='pending' DESC, i.id DESC LIMIT 200`, params),
    // įrašius kreditų kodą (BRP-…) parodom ir jį
    q.length >= 3 && !num ? query<any>(`SELECT * FROM balticrp_payment_codes WHERE code LIKE ? ORDER BY created_at DESC LIMIT 10`, [s]) : Promise.resolve([]),
  ]);
  return (
    <>
      <h1 className="ph">Užsakymai</h1>
      <p className="muted">Automobiliai išduodami automatiškai. Rankinės prekės laukia, kol pažymėsi kaip išduotas.</p>
      <AdminSearch path="/panel/admin/orders" q={q} placeholder="Užsakymo #, BRP kodas, numeriai, prekė, vardas ar Discord ID" />
      {codes.length > 0 && <div className="card pad2"><h4>Kreditų kodai</h4><PaymentTable rows={codes} /></div>}
      {rows.length === 0 ? (
        codes.length === 0 && <div className="card empty"><h3>{q ? 'Nieko nerasta' : 'Užsakymų dar nėra'}</h3></div>
      ) : (
        <div className="card pad2"><div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>Nr.</th><th>Prekė</th><th>Žaidėjas</th><th>Kaina</th><th>Data</th><th>Būsena</th><th /></tr></thead>
          <tbody>{rows.map((r: any) => (
            <tr key={r.id}><td><code>#{r.order_id}</code></td><td>{r.name}{r.qty > 1 ? ` ×${r.qty}` : ''}{r.info && <><br /><small className="muted">{r.info}</small></>}</td>
              <td>{r.char_name}<br /><small className="muted">{r.discord_id}</small></td><td>{Number(r.price) * Number(r.qty)} kr.</td><td>{fmtDate(r.created_at)}</td>
              <td><span className={`badge ${r.status === 'delivered' ? 'ok' : 'warn'}`}>{r.status === 'delivered' ? 'Įvykdyta' : 'Laukia'}</span></td>
              <td>{r.status === 'pending' && <form action={deliverItem}><input type="hidden" name="id" value={r.id} /><button className="btn btn-primary btn-sm">Išduota</button></form>}</td></tr>))}</tbody>
        </table></div></div>
      )}
    </>
  );
}
