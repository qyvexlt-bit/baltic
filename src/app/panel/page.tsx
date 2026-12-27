import { untilText } from '@/lib/vip-shared';
import Link from 'next/link';
import { query } from '@/lib/db';
import { getPanel } from '@/lib/panel';
import { avatarUrl } from '@/lib/discord';
import { vehicleImages } from '@/lib/shop';
import { fmtDay, money, playtimeText } from '@/lib/format';
import { VehicleCard } from '@/components/VehicleCard';
import { OpeningCard } from '@/components/OpeningCard';
import { Emoji } from '@/components/Emoji';
import { cfg } from '@/lib/config';

export default async function Overview() {
  const p = await getPanel();
  if (!p.active) return null; // be personažo pranešimą parodo layout
  const c = p.active;
  const [images, orders, news] = await Promise.all([
    vehicleImages(),
    query<any>(`SELECT i.name, i.qty, i.price, o.created_at FROM balticrp_order_items i JOIN balticrp_orders o ON o.id = i.order_id
                 WHERE o.identifier = ? ORDER BY o.id DESC, i.id DESC LIMIT 4`, [c.identifier]),
    query<any>(`SELECT title, body, created_at FROM balticrp_news ORDER BY id DESC LIMIT 4`),
  ]);

  return (
    <div className="ov">
      <OpeningCard />
      <div className="card welcome">
        <div><h1>Sveikas, {c.firstname}!</h1><p className="muted">Štai kas vyksta su tavo personažu.</p></div>
        <div className="cta">
          {cfg.fivemConnect && <a className="btn btn-primary web-only" href={`fivem://connect/${cfg.fivemConnect}`}>▷ Jungtis į serverį</a>}
          <a className="btn btn-ghost web-only" href={cfg.invite} target="_blank" rel="noreferrer">Discord</a>
        </div>
      </div>

      <div className="quick">
        <Link className="card" href="/panel/shop"><Emoji name="ticket" size={36} />Parduotuvė</Link>
        <Link className="card" href="/panel/vip"><Emoji name="vip" size={36} />VIP planai</Link>
        <Link className="card" href="/panel/topup"><Emoji name="credits" size={36} />Papildyti</Link>
        <Link className="card" href="/panel/anketos"><Emoji name="report" size={36} />Anketos</Link>
      </div>

      <div className="card hero-card">
        <div className="hc-top">
          <div className="hc-ava">{(c.firstname[0] || '?') + (c.lastname[0] || '')}</div>
          <div>
            <h2>{c.firstname} {c.lastname}</h2>
            <div className="badges"><span className="badge green">{c.jobLabel}</span><span className="badge">{c.gradeLabel}</span>
              {c.group !== 'user' && <span className="badge gold">{c.group}</span>}</div>
          </div>
        </div>
        <div className="hc-grid">
          <div><span>Gimimo data</span><b>{c.dateofbirth || '—'}</b></div>
          <div><span>Telefonas</span><b>{c.phone || '—'}</b></div>
          <div><span>Pražaista laiko</span><b>{playtimeText(c.playtime)}</b></div>
          <div><span>Registracija</span><b>{fmtDay(c.createdAt)}</b></div>
        </div>
      </div>

      <div className="card acct">
        <h4>Paskyra</h4>
        <div className="acct-user">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="avatar" src={avatarUrl(p.user.discordId, p.user.avatar, 64)} alt="" width={36} height={36} />
          <div><small>Discord</small><b>{p.user.globalName || p.user.username}</b></div>
        </div>
        <div className="acct-credits"><small>Kreditai</small><b>{p.credits.toLocaleString('lt-LT')} kr.</b></div>
        <p className="muted small">
          {p.vip ? <>VIP: <b>{p.tier?.name ?? p.vip.tier}</b> {untilText(p.vip.expires)}{p.tier && <> • <Link href="/panel/vip/club">VIP klubas</Link></>}</> : <>VIP neturi. <Link href="/panel/vip">Peržiūrėti planus</Link></>}
        </p>
        <Link href="/panel/topup" className="btn btn-primary btn-block">Papildyti kreditus</Link>
      </div>

      <div className="tiles3">
        <div className="card mini"><small>Grynieji</small><b>{money(c.cash)}</b></div>
        <div className="card mini"><small>Bankas</small><b>{money(c.bank)}</b></div>
        <div className="card mini"><small>Transporto priemonės</small><b>{c.vehicles.length}</b></div>
      </div>

      <div className="card pad2">
        <h4>Paskutiniai pirkimai</h4>
        {orders.length === 0 ? (
          <div className="empty-in"><Emoji name="claim" size={40} /><b>Pirkimų dar nėra</b><small className="muted">Čia matysi paskutinius savo pirkinius.</small>
            <Link className="btn btn-ghost btn-sm" href="/panel/shop">Į parduotuvę</Link></div>
        ) : (
          <ul className="plain">{orders.map((o: any, i: number) => (
            <li key={i}><span>{o.name}{o.qty > 1 ? ` ×${o.qty}` : ''}</span><b>{Number(o.price) * Number(o.qty)} kr.</b></li>))}</ul>
        )}
      </div>

      <div className="card pad2 span2">
        <div className="row-h"><h4>Mano garažas</h4><Link href="/panel/vehicles" className="muted small">Visi ({c.vehicles.length})</Link></div>
        {c.vehicles.length === 0 ? <p className="muted">Transporto priemonių neturi.</p> : (
          <div className="vgrid">{c.vehicles.slice(0, 3).map((v) => <VehicleCard key={v.plate} v={v} image={images.get(v.hash)} compact />)}</div>
        )}
      </div>

      <div className="card pad2 span2">
        <h4>Naujienos</h4>
        {news.length === 0 ? <p className="muted">Naujienų kol kas nėra.</p> : (
          <ul className="news">{news.map((n: any, i: number) => (
            <li key={i}><b>{n.title}</b><small>{fmtDay(n.created_at)}</small><p>{n.body}</p></li>))}</ul>
        )}
      </div>
    </div>
  );
}
