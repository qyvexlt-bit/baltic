import { getPanel } from '@/lib/panel';
import { CartView } from '@/components/cart';

export default async function CartPage() {
  const p = await getPanel();
  if (!p.active) return null;
  return (
    <>
      <h1 className="ph">Krepšelis</h1>
      <p className="muted">Pirkinys įvykdomas personažui: <b>{p.active!.firstname} {p.active!.lastname}</b>. Automobiliai iškart atsiranda garaže, VIP aktyvuojamas iškart.</p>
      <CartView credits={p.credits} vipTier={p.vip?.tier} vipExpires={p.vip?.expires} discount={p.tier?.discount ?? 0} />
    </>
  );
}
