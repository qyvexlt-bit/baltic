import { query } from '@/lib/db';
import { requirePanelAdmin } from '@/lib/panel';
import { like, readQuery } from '@/lib/search';
import { AdminSearch } from '@/components/AdminSearch';
import { AutoRefresh } from '@/components/AutoRefresh';
import { PaymentTable } from '@/components/PaymentTable';
import { PageHead, PayRow, Tabs } from '@/components/admin/Parts';
import { Stats } from '@/components/admin/Stats';
import { fmtEur } from '@/lib/credits';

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
  const [m] = await query<any>(
    `SELECT COALESCE(SUM(IF(status='paid', price_eur, 0)),0) eur,
            COALESCE(SUM(IF(status='paid', credits + bonus, 0)),0) kr,
            COALESCE(SUM(IF(status='paid' AND paid_at >= CURDATE(), price_eur, 0)),0) today_eur,
            COALESCE(SUM(IF(status='paid' AND paid_at >= CURDATE(), credits + bonus, 0)),0) today_kr,
            COALESCE(SUM(IF(status='paid' AND paid_at >= CURDATE() - INTERVAL 29 DAY, price_eur, 0)),0) month_eur,
            COALESCE(SUM(IF(status='pending', price_eur, 0)),0) wait_eur,
            COALESCE(SUM(IF(status='pending', credits + bonus, 0)),0) wait_kr,
            COALESCE(SUM(IF(status='pending' AND reported_at IS NOT NULL, price_eur, 0)),0) check_eur,
            COALESCE(SUM(IF(status='pending' AND reported_at IS NOT NULL, credits + bonus, 0)),0) check_kr
       FROM balticrp_payment_codes`);
  const num = (v: unknown) => Number(v) || 0;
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
      <Stats items={[
        { label: 'Iš viso papildyta', value: num(m.kr), suffix: ' kr.', note: `${fmtEur(num(m.eur))} • 30 d.: ${fmtEur(num(m.month_eur))}`, icon: 'compensation', tone: 'green' },
        { label: 'Šiandien papildyta', value: num(m.today_kr), suffix: ' kr.', note: fmtEur(num(m.today_eur)), icon: 'success', tone: 'blue' },
        { label: 'Laukia patvirtinimo', value: num(m.check_kr), suffix: ' kr.', note: `${num(c.check)} mok. • ${fmtEur(num(m.check_eur))} • pranešė, kad apmokėjo`, icon: 'claim', tone: 'gold' },
        { label: 'Visi neapmokėti kodai', value: num(m.wait_kr), suffix: ' kr.', note: `${num(c.wait)} kod. • ${fmtEur(num(m.wait_eur))}`, icon: 'ticket', tone: 'gold' },
      ]} />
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
