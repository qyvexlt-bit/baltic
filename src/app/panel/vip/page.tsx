import { getPanel } from '@/lib/panel';
import { listVipPlans } from '@/lib/shop';
import { Emoji } from '@/components/Emoji';
import { AddToCart } from '@/components/cart';

export default async function VipPage() {
  const [p, plans] = await Promise.all([getPanel(), listVipPlans()]);
  return (
    <>
      <div className="card pad2 vipstat">
        <Emoji name="vip" size={48} />
        <div>
          {p.vip ? (
            <><h2>VIP aktyvus: {p.vip.tier}</h2><p className="muted">Galioja iki {new Date(p.vip.expires * 1000).toLocaleString('lt-LT', { dateStyle: 'long', timeStyle: 'short' })}. Pirkdamas tą patį planą pratęsi laiką.</p></>
          ) : (
            <><h2>VIP neturi</h2><p className="muted">Pasirink planą žemiau. Įsidėk į krepšelį: mokama kreditais, aktyvuojama iškart.</p></>
          )}
        </div>
      </div>
      {plans.length === 0 ? <div className="card empty"><h3>VIP planų dar nėra</h3></div> : (
        <div className="vipgrid">
          {plans.map((pl: any) => (
            <div className="card vipc" key={pl.id} style={{ borderTopColor: pl.accent }}>
              <div className="vipc-h"><h3>{pl.name}</h3>{pl.popular && <span className="badge green">Populiariausias</span>}</div>
              <div className="vipc-p"><b>{pl.price}</b> kr. <small>/ {pl.days} d.</small></div>
              <ul>{String(pl.perks || '').split('\n').filter(Boolean).map((l: string, i: number) => <li key={i}><span>✓</span>{l}</li>)}</ul>
              <AddToCart id={`v${pl.id}`} label={`Į krepšelį • ${pl.price} kr.`} className="btn-block" />
            </div>
          ))}
        </div>
      )}
    </>
  );
}
