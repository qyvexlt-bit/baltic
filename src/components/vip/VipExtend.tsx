'use client';
import { useState } from 'react';
import { AddToCart } from '@/components/cart';
import { afterBuy, durationText, untilText } from '@/lib/vip-shared';

export function VipExtend({ vip, plans, now }: { vip: { tier: string; expires: number }; plans: { id: number; price: number; days: number }[]; now: number }) {
  const [id, setId] = useState(plans[0].id);
  const plan = plans.find((x) => x.id === id) ?? plans[0];
  const r = afterBuy(vip, vip.tier, plan.days, now);
  return (
    <div className="card pad" id="pratesti">
      <h3>Pratęsti VIP</h3>
      <div className="dur" role="radiogroup" aria-label="Kiek pratęsti">
        {plans.map((x) => (
          <button type="button" key={x.id} role="radio" aria-checked={x.id === plan.id} className={x.id === plan.id ? 'on' : ''} onClick={() => setId(x.id)}>
            <span>{durationText(x.days)}</span><b>{x.price} kr.</b>
          </button>
        ))}
      </div>
      <p>Dabar galioja {untilText(vip.expires)} (liko {Math.ceil((vip.expires - now) / 86400)} d.)</p>
      <p>Po pratęsimo galios <b>{r.until}</b>, iš viso <b>{r.total}</b></p>
      <p>Kaina: <b>{plan.price} kr.</b></p>
      <AddToCart id={`v${plan.id}`} label="Pratęsti (į krepšelį)" />
    </div>
  );
}
