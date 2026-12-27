import Link from 'next/link';
import { getPanel } from '@/lib/panel';
import { listVipPlans } from '@/lib/shop';
import { listTiers } from '@/lib/vip';
import { INVENTORY_KG, untilText } from '@/lib/vip-shared';
import { VipNews } from '@/components/vip/VipNews';
import { AddToCart } from '@/components/cart';
import { Icon } from '@/components/Icon';

export default async function VipPage() {
  const [p, plans, tiers] = await Promise.all([getPanel(), listVipPlans(), listTiers()]);
  return (
    <>
      <div className="card pad2 row-h">
        {p.vip ? (
          <><div><h2>Tavo VIP: {p.tier?.name ?? p.vip.tier}</h2><p className="muted">Galioja {untilText(p.vip.expires)}. Pirkdamas tą patį lygį pratęsi laiką.</p></div>
            {p.tier && <Link className="btn btn-primary" href="/panel/vip/club">Į VIP klubą</Link>}</>
        ) : (
          <div><h2>Pasirink VIP lygį</h2><p className="muted">Mokama kreditais, aktyvuojama iškart. Nupirkęs gausi VIP klubą su ratu ir Discord rolę.</p></div>
        )}
      </div>

      <VipNews />

      <div className="tiers">
        {tiers.map((t) => {
          const own = plans.filter((x: any) => x.tier === t.tier);
          const gift = own[0];
          const top = t.tier === 'legendary';
          const prices = own.map((x: any) => Number(x.price));
          const min = Math.min(...prices), max = Math.max(...prices);
          const perks = [
            `${t.spins} VIP rato ${t.spins === 1 ? 'prasukimas' : 'prasukimai'} kasdien`,
            `${t.discount}% nuolaida parduotuvėje ir full tune`,
            ...(INVENTORY_KG[t.tier] ? [`Inventorius ${INVENTORY_KG[t.tier]} kg`] : []),
            'Išskirtiniai VIP giveaway',
            `Discord rolė „${t.name}“`,
            ...(top ? ['Viskas, ką gauna Elite'] : []),
            ...(gift?.plates ? [`Vardiniai numeriai ×${gift.plates} su kiekvienu pirkimu`] : []),
            ...(gift?.tunes ? [`Nemokamas full tune ×${gift.tunes} su kiekvienu pirkimu`] : []),
            ...String(gift?.perks || '').split('\n').filter(Boolean),
          ];
          return (
            <section key={t.tier} className={`card tier ${top ? 'top' : ''}`} style={{ '--tier': t.color } as React.CSSProperties}>
              <header><span className="tier-ico"><Icon name="vip" size={28} /></span><div><h3>{t.name}</h3><small>{t.discount}% nuolaida • {t.spins}× ratas per dieną</small></div></header>
              {gift && <p className="tier-range">{min === max ? <b>{min} kr.</b> : <>nuo <b>{min}</b> iki <b>{max}</b> kreditų</>}</p>}
              <ul>{perks.map((l, i) => <li key={i}>{l}</li>)}</ul>
              {gift
                ? <AddToCart id={`v${gift.id}`} label="Į krepšelį" className="btn-block" />
                : <p className="muted small">Šiuo metu neparduodama.</p>}
              {gift && <p className="muted small tier-hint">Trukmę pasirinksi krepšelyje.</p>}
            </section>
          );
        })}
      </div>
    </>
  );
}
