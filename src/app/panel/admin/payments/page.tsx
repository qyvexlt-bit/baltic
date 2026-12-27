import { query } from '@/lib/db';
import { requirePanelAdmin } from '@/lib/panel';
import { like, readQuery } from '@/lib/search';
import { AdminSearch } from '@/components/AdminSearch';
import { AutoRefresh } from '@/components/AutoRefresh';
import { PaymentTable } from '@/components/PaymentTable';
import { PageHead, PayRow, Tabs } from '@/components/admin/Parts';

const WHERE: Record<string, string> = {
  check: `status='pending' AND reported_at IS NOT NULL`,
  wait: `status='pending'`,
  paid: `status='paid'`,
  cancelled: `status='cancelled'`,
};

export default async function Payments({ searchParams }: { searchParams: { q?: string; tab?: string } }) {
  await requirePanelAdmin();
  const q = readQuery(searchParams.q);
  const s = like(q);
  const [c] = await query<any>(
    `SELECT COALESCE(SUM(${WHERE.check}),0) \`check\`, COALESCE(SUM(${WHERE.wait}),0) wait,
            COALESCE(SUM(${WHERE.paid}),0) paid, COALESCE(SUM(${WHERE.cancelled}),0) cancelled FROM balticrp_payment_codes`);
  const tab = WHERE[searchParams.tab ?? ''] ? searchParams.tab! : Number(c.check) ? 'check' : 'wait';
  const rows = await query<any>(
    `SELECT * FROM balticrp_payment_codes
      WHERE ${q ? '(code LIKE ? OR char_name LIKE ? OR discord_id LIKE ?)' : WHERE[tab]}
      ORDER BY status='pending' DESC, reported_at IS NULL, created_at DESC LIMIT 200`, q ? [s, s, s] : []);
  const pend = rows.filter((r: any) => r.status === 'pending');
  const hist = rows.filter((r: any) => r.status !== 'pending');
  return (
    <>
      <AutoRefresh seconds={15} />
      <PageHead title="Apmokėjimai" sub="Pirma patikrink PayPal, tada spausk „Apmokėta“. Kreditai įskaitomi iškart." />
      <AdminSearch path="/panel/admin/payments" q={q} placeholder="Kodas (BRP-7K3M9Q), vardas ar Discord ID" />
      {!q && (
        <Tabs path="/panel/admin/payments" current={tab} items={[
          { id: 'check', label: 'Reikia patikrinti', count: Number(c.check), hot: true },
          { id: 'wait', label: 'Visi laukiantys', count: Number(c.wait) },
          { id: 'paid', label: 'Apmokėti', count: Number(c.paid) },
          { id: 'cancelled', label: 'Atmesti', count: Number(c.cancelled) },
        ]} />
      )}
      {rows.length === 0 && <div className="card empty"><h3>{q ? 'Nieko nerasta' : 'Čia tuščia'}</h3></div>}
      {pend.length > 0 && <div className="queue">{pend.map((r: any) => <PayRow key={r.code} r={r} />)}</div>}
      {hist.length > 0 && <div className="card pad2"><h4>Istorija</h4><PaymentTable rows={hist} /></div>}
    </>
  );
}
