import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getPanel } from '@/lib/panel';
import { query } from '@/lib/db';
import { fmtDate } from '@/lib/format';
import { getPerks, listGiveaways, recentWins, spinsUsed, wheelPrizes } from '@/lib/vip';
import { RANK, untilText, isLifetime } from '@/lib/vip-shared';
import { Icon } from '@/components/Icon';
import { Wheel } from '@/components/vip/Wheel';
import { JoinButton, VanityPlate } from '@/components/vip/ClubForms';
import { VipNews } from '@/components/vip/VipNews';
import { INVENTORY_KG } from '@/lib/vip-shared';

export default async function Club() {
  const p = await getPanel();
  if (!p.active) return null;
  if (!p.vip || !p.tier) redirect('/panel/vip');
  const id = p.active.identifier;
  const [prizes, used, perks, giveaways, joined, spins, wins] = await Promise.all([
    wheelPrizes(p.tier.tier),
    spinsUsed(id),
    getPerks(id),
    listGiveaways(),
    query<any>(`SELECT giveaway_id FROM balticrp_vip_entries WHERE discord_id = ?`, [p.user.discordId]),
    query<any>(`SELECT prize_label, created_at FROM balticrp_wheel_spins WHERE identifier = ? ORDER BY id DESC LIMIT 6`, [id]),
    recentWins(),
  ]);
  const mine = new Set(joined.map((r: any) => Number(r.giveaway_id)));
  const cars = p.active.vehicles.filter((v) => v.state === 'garage').map((v) => ({ plate: v.plate, label: v.customName || v.label }));
  return (
    <div className="club" style={{ '--tier': p.tier.color } as React.CSSProperties}>
      <div className="card club-head">
        <span className="tier-ico"><Icon name="vip" size={32} /></span>
        <div><h1 className="ph">{p.tier.name} klubas</h1><p className="muted">Galioja {untilText(p.vip.expires)}</p></div>
        <div className="club-stats">
          <div><small>Nuolaida</small><b>{p.tier.discount}%</b></div>
          <div><small>Full tune</small><b>{perks.tunes}×</b></div>
          <div><small>Numeriai</small><b>{perks.plates}×</b></div>
        </div>
        {!isLifetime(p.vip.expires) && <Link className="btn btn-ghost btn-sm" href="/panel/vip#pratesti">Pratęsti</Link>}
      </div>

      <VipNews />

      <div className="club-grid">
        <section className="card pad2">
          <h4>VIP ratas</h4>
          <Wheel prizes={prizes} left={p.tier.spins - used} total={p.tier.spins} color={p.tier.color} />
          {spins.length > 0 && (
            <ul className="plain">{spins.map((s: any, i: number) => <li key={i}><span>{s.prize_label}</span><small className="muted">{fmtDate(s.created_at)}</small></li>)}</ul>
          )}
        </section>

        <div className="club-side">
          {wins.length > 0 && (
            <section className="card pad2">
              <h4>Ką laimėjo kiti</h4>
              <ul className="plain">{wins.map((w) => <li key={w.id}><span>{w.name}</span><b>{w.prize}</b></li>)}</ul>
            </section>
          )}
          <section className="card pad2">
            <h4>VIP giveaway</h4>
            {giveaways.length === 0 && <p className="muted small">Šiuo metu nėra. Užsuk vėliau.</p>}
            {giveaways.map((g: any) => (
              <div key={g.id} className="give">
                <div><b>{g.title}</b><small>{g.prize}</small>
                  <small>{g.winner_name ? `Laimėjo: ${g.winner_name}` : Number(g.ended) ? 'Baigėsi, renkamas nugalėtojas' : `Iki ${fmtDate(g.ends_at)}`} • dalyvių: {Number(g.entries)}</small>
                </div>
                {g.drawn_at || Number(g.ended) ? <span className="badge">Baigta</span>
                  : (RANK[p.tier!.tier] ?? 0) < (RANK[g.min_tier] ?? 1) ? <span className="badge gold">Tik Legenda</span>
                  : mine.has(Number(g.id)) ? <span className="badge ok">Dalyvauji</span>
                  : <JoinButton id={Number(g.id)} />}
              </div>
            ))}
          </section>

          {perks.plates > 0 && <section className="card pad2"><h4>Vardiniai numeriai</h4><VanityPlate cars={cars} /></section>}

          <section className="card pad2">
            <h4>Tavo privilegijos</h4>
            <ul className="plain">
              <li><span>{p.tier.discount}% nuolaida pritaikoma krepšelyje</span><Link className="lnk" href="/panel/shop">Parduotuvė</Link></li>
              <li><span>{perks.tunes > 0 ? `Nemokamas full tune: ${perks.tunes}×` : `Full tune su ${p.tier.discount}% nuolaida`}</span><Link className="lnk" href="/panel/vehicles">Garažas</Link></li>
              <li><span>Inventorius žaidime: {INVENTORY_KG[p.tier.tier] ?? 30} kg</span></li>
              <li><span>Discord rolė suteikiama automatiškai per kelias minutes</span></li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
