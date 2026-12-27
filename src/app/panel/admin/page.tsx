import Link from 'next/link';
import { query } from '@/lib/db';
import { requirePanelAdmin } from '@/lib/panel';
import { overviewStats } from '@/lib/players';
import { getOnline } from '@/lib/online';
import { fmtEur } from '@/lib/credits';
import { Icon } from '@/components/Icon';
import { AutoRefresh } from '@/components/AutoRefresh';
import { OrderRow, PageHead, PayRow } from '@/components/admin/Parts';

const DAYS = 14;

export default async function AdminHome() {
  await requirePanelAdmin();
  const [s, online, counts, money, daily, pays, items, top] = await Promise.all([
    overviewStats(),
    getOnline(),
    query<any>(
      `SELECT (SELECT COUNT(*) FROM balticrp_payment_codes WHERE status='pending') pay,
              (SELECT COUNT(*) FROM balticrp_payment_codes WHERE status='pending' AND reported_at IS NOT NULL) reported,
              (SELECT COUNT(*) FROM balticrp_order_items WHERE status='pending') items`),
    query<any>(
      `SELECT COALESCE(SUM(price_eur),0) total,
              COALESCE(SUM(IF(paid_at >= CURDATE(), price_eur, 0)),0) today,
              COALESCE(SUM(IF(paid_at >= CURDATE() - INTERVAL 29 DAY, price_eur, 0)),0) month,
              DATE_FORMAT(CURDATE(), '%Y-%m-%d') now
         FROM balticrp_payment_codes WHERE status='paid'`),
    query<any>(
      `SELECT DATE_FORMAT(paid_at, '%Y-%m-%d') d, SUM(price_eur) e FROM balticrp_payment_codes
        WHERE status='paid' AND paid_at >= CURDATE() - INTERVAL ${DAYS - 1} DAY GROUP BY d`),
    query<any>(`SELECT * FROM balticrp_payment_codes WHERE status='pending' ORDER BY reported_at IS NULL, reported_at, created_at LIMIT 5`),
    query<any>(
      `SELECT i.id, i.order_id, i.kind, i.name, i.qty, i.price, i.status, i.info, o.char_name, o.discord_id, o.created_at
         FROM balticrp_order_items i JOIN balticrp_orders o ON o.id = i.order_id WHERE i.status='pending' ORDER BY i.id LIMIT 5`),
    query<any>(`SELECT name, sold FROM balticrp_shop_products WHERE sold > 0 ORDER BY sold DESC LIMIT 5`),
  ]);

  const byDay = new Map(daily.map((r) => [r.d, Number(r.e)]));
  const end = new Date(`${money[0].now}T00:00:00Z`).getTime(); // dienos skaičiuojamos pagal DB laiką
  const days = Array.from({ length: DAYS }, (_, i) => {
    const d = new Date(end - (DAYS - 1 - i) * 86400000).toISOString().slice(0, 10);
    return { d, e: byDay.get(d) ?? 0 };
  });
  const max = Math.max(...days.map((x) => x.e), 1);
  const sum = days.reduce((n, x) => n + x.e, 0);
  const { pay, reported, items: waiting } = counts[0];

  const kpi = [
    { label: 'Šiandien gauta', value: fmtEur(Number(money[0].today)), note: `30 d.: ${fmtEur(Number(money[0].month))}`, icon: 'compensation' },
    { label: 'Tikrinti mokėjimai', value: Number(reported), note: `Iš viso laukia: ${pay}`, icon: 'success', href: '/panel/admin/payments?tab=check', hot: Number(reported) > 0 },
    { label: 'Neišduotos prekės', value: Number(waiting), note: 'Laukia rankinio išdavimo', icon: 'claim', href: '/panel/admin/orders', hot: Number(waiting) > 0 },
    { label: 'Mieste dabar', value: online ? online.players : '—', note: online?.max ? `iš ${online.max}` : 'serveris neatsako', icon: 'team', href: '/panel/admin/monitoring' },
  ];
  const totals = [['Vartotojai', s.webUsers], ['Susieti', s.links], ['Personažai', s.characters], ['Transportas', s.vehicles]] as const;
  const quick = [
    ['/panel/admin/products', 'Prekės', 'ticket'], ['/panel/admin/vip', 'VIP planai', 'vip'], ['/panel/admin/packages', 'Paketai', 'compensation'],
    ['/panel/admin/players', 'Žaidėjai', 'team'], ['/panel/admin/anketos', 'Anketos', 'report'], ['/panel/admin/news', 'Naujienos', 'report'],
  ];

  return (
    <>
      <AutoRefresh seconds={20} />
      <PageHead title="Administravimas" sub={`Iš viso gauta ${fmtEur(Number(money[0].total))}`}>
        <form action="/panel/admin/players" className="filters"><input className="input" name="q" placeholder="Ieškoti žaidėjo…" aria-label="Ieškoti žaidėjo" /></form>
      </PageHead>

      <div className="kpis">
        {kpi.map((k) => {
          const inner = (<><span className="kpi-ico"><Icon name={k.icon} size={20} /></span><small>{k.label}</small><b>{k.value}</b><em>{k.note}</em></>);
          return k.href
            ? <Link key={k.label} href={k.href} className={`card kpi ${k.hot ? 'hot' : ''}`}>{inner}</Link>
            : <div key={k.label} className="card kpi">{inner}</div>;
        })}
      </div>

      <div className="adash">
        <section className="queue">
          <div className="row-h"><h4>Apmokėjimai</h4><Link className="lnk small" href="/panel/admin/payments">Visi →</Link></div>
          {pays.length ? pays.map((r: any) => <PayRow key={r.code} r={r} />) : <div className="card pad2 muted">Laukiančių mokėjimų nėra.</div>}
          <div className="row-h"><h4>Išduotinos prekės</h4><Link className="lnk small" href="/panel/admin/orders">Visi →</Link></div>
          {items.length ? items.map((r: any) => <OrderRow key={r.id} r={r} />) : <div className="card pad2 muted">Viskas išduota.</div>}
        </section>

        <aside className="adash-side">
          <div className="card pad2">
            <h4>Pajamos per {DAYS} d.</h4>
            <b className="big">{fmtEur(sum)}</b>
            <div className="bars" role="img" aria-label={`Pajamos per ${DAYS} dienas: ${fmtEur(sum)}`}>
              {days.map((x) => (
                <span key={x.d} title={`${x.d}: ${fmtEur(x.e)}`}><i style={{ height: `${(x.e / max) * 100}%` }} /></span>
              ))}
            </div>
            <div className="row-h muted small"><span>{days[0].d.slice(5)}</span><span>Daugiausiai per dieną: {fmtEur(max > 1 || sum ? max : 0)}</span><span>{days[DAYS - 1].d.slice(5)}</span></div>
          </div>
          <div className="card pad2">
            <h4>Perkamiausios prekės</h4>
            {top.length ? (
              <ul className="rank">{top.map((t: any) => (
                <li key={t.name}><span>{t.name}</span><b>{t.sold}×</b><i style={{ width: `${(Number(t.sold) / Number(top[0].sold)) * 100}%` }} /></li>
              ))}</ul>
            ) : <p className="muted small">Dar nieko neparduota.</p>}
          </div>
          <div className="card pad2 totals">
            {totals.map(([l, v]) => <div key={l}><small>{l}</small><b>{Number(v).toLocaleString('lt-LT')}</b></div>)}
          </div>
          <div className="shortcuts">
            {quick.map(([h, l, i]) => <Link key={h} href={h} className="card"><Icon name={i} size={18} />{l}</Link>)}
          </div>
        </aside>
      </div>
    </>
  );
}
