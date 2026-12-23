import { query } from '@/lib/db';
import { requirePanelAdmin } from '@/lib/panel';
import { like, readQuery } from '@/lib/search';
import { AdminSearch } from '@/components/AdminSearch';
import { PaymentTable } from '@/components/PaymentTable';

export default async function Payments({ searchParams }: { searchParams: { q?: string } }) {
  await requirePanelAdmin();
  const q = readQuery(searchParams.q);
  const s = like(q);
  const rows = await query<any>(
    `SELECT * FROM balticrp_payment_codes
      ${q ? 'WHERE code LIKE ? OR char_name LIKE ? OR discord_id LIKE ?' : ''}
      ORDER BY status='pending' DESC, created_at DESC LIMIT 200`, q ? [s, s, s] : []);
  const pend = rows.filter((r: any) => r.status === 'pending');
  const hist = rows.filter((r: any) => r.status !== 'pending');
  return (
    <>
      <h1 className="ph">Apmokėjimo kodai</h1>
      <p className="muted">Žaidėjas atidaro ticketą Discord ir nurodo kodą. Kai apmoka – spausk „Apmokėta“, kreditai įskaitomi iškart.</p>
      <AdminSearch path="/panel/admin/payments" q={q} placeholder="Ieškoti pagal kodą (pvz. BRP-7K3M9Q), vardą ar Discord ID" />
      {q && rows.length === 0 && <div className="card empty"><h3>Nieko nerasta</h3></div>}
      {(!q || pend.length > 0) && (
        <div className="card pad2">
          <h4>Laukiantys ({pend.length})</h4>
          {pend.length === 0 ? <p className="muted">Nėra.</p> : <PaymentTable rows={pend} />}
        </div>
      )}
      {hist.length > 0 && <div className="card pad2"><h4>Istorija</h4><PaymentTable rows={hist} /></div>}
    </>
  );
}
