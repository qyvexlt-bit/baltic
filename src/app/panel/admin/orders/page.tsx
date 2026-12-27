import { query } from '@/lib/db';
import { requirePanelAdmin } from '@/lib/panel';
import { like, readQuery } from '@/lib/search';
import { AdminSearch } from '@/components/AdminSearch';
import { PaymentTable } from '@/components/PaymentTable';
import { OrderRow, PageHead, Tabs } from '@/components/admin/Parts';

export default async function AdminOrders({ searchParams }: { searchParams: { q?: string; tab?: string } }) {
  await requirePanelAdmin();
  const q = readQuery(searchParams.q);
  const num = /^#?(\d{1,9})$/.exec(q)?.[1]; // „12“ arba „#12“ = užsakymo numeris
  const s = like(q);
  const [c] = await query<any>(
    `SELECT COALESCE(SUM(status='pending'),0) pending, COALESCE(SUM(status='delivered'),0) delivered, COUNT(*) total FROM balticrp_order_items`);
  const want = searchParams.tab;
  const tab = want === 'pending' || want === 'delivered' || want === 'all' ? want : Number(c.pending) ? 'pending' : 'all';
  const where = !q ? (tab === 'all' ? '' : `WHERE i.status = '${tab}'`) : num && q.startsWith('#') ? 'WHERE o.id = ?'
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
      <PageHead title="Užsakymai" sub="Automobiliai ir VIP išduodami automatiškai. Rankinės prekės laukia, kol pažymėsi." />
      <AdminSearch path="/panel/admin/orders" q={q} placeholder="Užsakymo #, BRP kodas, numeriai, prekė, vardas ar Discord ID" />
      {!q && (
        <Tabs path="/panel/admin/orders" current={tab} items={[
          { id: 'pending', label: 'Laukia', count: Number(c.pending), hot: true },
          { id: 'delivered', label: 'Įvykdyti', count: Number(c.delivered) },
          { id: 'all', label: 'Visi', count: Number(c.total) },
        ]} />
      )}
      {codes.length > 0 && <div className="card pad2"><h4>Kreditų kodai</h4><PaymentTable rows={codes} /></div>}
      {rows.length === 0
        ? codes.length === 0 && <div className="card empty"><h3>{q ? 'Nieko nerasta' : 'Čia tuščia'}</h3></div>
        : <div className="queue">{rows.map((r: any) => <OrderRow key={r.id} r={r} />)}</div>}
    </>
  );
}
