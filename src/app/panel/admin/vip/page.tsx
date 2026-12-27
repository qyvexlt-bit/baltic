import { cfg } from '@/lib/config';
import { query } from '@/lib/db';
import { fmtDate } from '@/lib/format';
import { requirePanelAdmin } from '@/lib/panel';
import { ENTITIES } from '@/lib/entities';
import { activeVips, listGiveaways, listTiers } from '@/lib/vip';
import { untilText } from '@/lib/vip-shared';
import { EntityAdmin } from '@/components/EntityAdmin';
import { WheelEditor, type TierInfo } from '@/components/vip/WheelEditor';
import { listVipPlans } from '@/lib/shop';
import { ActionButton } from '@/components/admin/Actions';
import { PanelTabs } from '@/components/admin/PanelTabs';
import { Avatar, PageHead } from '@/components/admin/Parts';
import { GiveVip, GiveawayForm, TierForm } from '@/components/vip/AdminForms';
import { deleteGiveawayAction, drawGiveawayAction, removeVipAction } from '../actions';
import { doResetSpins } from '../dev-actions';

export default async function Page() {
  const { user } = await requirePanelAdmin();
  const [tiers, vips, giveaways, people, prizes, plans] = await Promise.all([
    listTiers(), activeVips(), listGiveaways(),
    query<any>(`SELECT identifier, firstname, lastname FROM \`${cfg.t.users}\` ORDER BY last_seen DESC LIMIT 1000`).catch(() => []),
    query<any>(`SELECT id, label, kind, amount, weight, tier, enabled FROM balticrp_wheel_prizes ORDER BY sort, id`),
    listVipPlans(),
  ]);
  const wheelRows = prizes.map((r: any) => ({ id: Number(r.id), label: r.label, kind: r.kind, amount: Number(r.amount), weight: Number(r.weight), tier: r.tier, enabled: !!Number(r.enabled) }));
  const wheelTiers: TierInfo[] = tiers.filter((t) => t.tier === 'elite' || t.tier === 'legendary').map((t) => ({
    tier: t.tier as TierInfo['tier'], name: t.name, color: t.color, spins: t.spins,
    price: plans.find((p: any) => p.tier === t.tier && p.days === 30)?.price ?? null,
  }));
  const tierName = new Map(tiers.map((t) => [t.tier, t]));
  return (
    <>
      <PageHead title="VIP" sub={`Aktyvių VIP: ${vips.length}`} />
      <PanelTabs initial="give" tabs={[
        { id: 'give', label: 'Duoti ir nuimti', content: (<>
          <GiveVip people={people.map((u: any) => ({ identifier: u.identifier, name: `${u.firstname} ${u.lastname}` }))} />
          <div className="queue">
            {vips.length === 0 && <div className="card pad2 muted">Aktyvių VIP nėra.</div>}
            {vips.map((v) => (
              <div className="card qrow" key={v.identifier}>
                <Avatar name={v.name} />
                <div className="qmain"><b>{v.name}</b><small>Galioja {untilText(v.expires)}</small></div>
                <span className="badge" style={{ color: tierName.get(v.tier)?.color }}>{tierName.get(v.tier)?.name ?? v.tier}</span>
                <div className="acts"><ActionButton action={removeVipAction.bind(null, v.identifier)} confirm={`Nuimti VIP nuo ${v.name}?`} className="btn btn-danger btn-sm">Nuimti</ActionButton></div>
              </div>
            ))}
          </div>
        </>) },
        { id: 'plans', label: 'Planai ir kainos', content: <EntityAdmin entity={ENTITIES.vip} /> },
        { id: 'tiers', label: 'Lygiai', content: <div className="adm-grid">{tiers.map((t) => <TierForm key={t.tier + t.name + t.color + t.discount + t.spins + t.role_id} t={t} />)}</div> },
        { id: 'wheel', label: 'Ratas', content: <WheelEditor initial={wheelRows} tiers={wheelTiers} /> },
        { id: 'give-away', label: 'Giveaway', content: (<>
          <GiveawayForm />
          <div className="queue">
            {giveaways.map((g: any) => (
              <div className="card qrow" key={g.id}>
                <div className="qmain"><b>{g.title}</b><small>{g.prize}</small>
                  <small>{g.winner_name ? `Laimėjo: ${g.winner_name} (${g.winner_discord})` : `Iki ${fmtDate(g.ends_at)}`} • dalyvių: {Number(g.entries)}</small></div>
                <div className="acts">
                  {!g.drawn_at && <ActionButton action={drawGiveawayAction.bind(null, Number(g.id))} confirm={Number(g.ended) ? 'Išrinkti nugalėtoją?' : 'Giveaway dar nesibaigė. Išrinkti nugalėtoją dabar?'}>Traukti</ActionButton>}
                  <ActionButton action={deleteGiveawayAction.bind(null, Number(g.id))} confirm={`Ištrinti „${g.title}“?`} className="btn btn-danger btn-sm">Ištrinti</ActionButton>
                </div>
              </div>
            ))}
          </div>
        </>) },
        ...(user.staff === 'dev' ? [{ id: 'dev', label: 'Dev', content: (
          <form action={doResetSpins} className="card pad2 club-form dev-reset">
            <h4>Atstatyti rato sukimus</h4>
            <p className="muted small">Grąžina pasirinkto personažo šiandienos sukimus testavimui. Šį skirtuką mato tik dev.</p>
            <select className="input" name="identifier" aria-label="Personažas" required>
              {people.map((u: any) => <option key={u.identifier} value={u.identifier}>{u.firstname} {u.lastname}</option>)}
            </select>
            <button className="btn btn-primary">Atstatyti sukimus</button>
          </form>
        ) }] : []),
      ]} />
    </>
  );
}
