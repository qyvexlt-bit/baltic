import Link from 'next/link';
import { query } from '@/lib/db';
import { requirePanelAdmin } from '@/lib/panel';
import { overviewStats } from '@/lib/players';
import { Emoji } from '@/components/Emoji';

export default async function AdminHome() {
  await requirePanelAdmin();
  const [s, pay, items, rev] = await Promise.all([
    overviewStats(),
    query<any>(`SELECT COUNT(*) c FROM balticrp_payment_codes WHERE status='pending'`),
    query<any>(`SELECT COUNT(*) c FROM balticrp_order_items WHERE status='pending'`),
    query<any>(`SELECT COALESCE(SUM(price_eur),0) e FROM balticrp_payment_codes WHERE status='paid'`),
  ]);
  const tiles = [
    ['Žaidėjų su paskyra', s.webUsers], ['Susieti žaidėjai', s.links], ['Personažai', s.characters], ['Transportas', s.vehicles],
    ['Laukiantys apmokėjimai', Number(pay[0].c)], ['Neišduotos prekės', Number(items[0].c)], ['Gauta €', Number(rev[0].e)],
  ];
  const links = [
    ['/panel/admin/products', 'Prekės ir kategorijos', 'ticket'], ['/panel/admin/vip', 'VIP planai', 'vip'],
    ['/panel/admin/packages', 'Kreditų paketai', 'compensation'], ['/panel/admin/payments', 'Apmokėjimo kodai', 'success'],
    ['/panel/admin/orders', 'Užsakymai', 'claim'], ['/panel/admin/players', 'Žaidėjai', 'team'],
    ['/panel/admin/users', 'Vartotojai ir adminai', 'addstaff'], ['/panel/admin/news', 'Naujienos', 'report'],
  ];
  return (
    <>
      <h1 className="ph">Administravimas</h1>
      <div className="tiles4">{tiles.map(([l, v]) => <div className="card mini" key={String(l)}><small>{l}</small><b>{Number(v).toLocaleString('lt-LT')}</b></div>)}</div>
      <h3>Ką nori tvarkyti?</h3>
      <div className="cats">{links.map(([h, l, e]) => (
        <Link key={h} href={h} className="card cat"><Emoji name={e} size={36} /><div><b>{l}</b></div><span className="arr">↗</span></Link>))}</div>
    </>
  );
}
