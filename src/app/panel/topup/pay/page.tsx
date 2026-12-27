import { redirect } from 'next/navigation';
import { PayFlow, type PayOrder } from '@/components/PayFlow';
import { cfg } from '@/lib/config';
import { creditsError, creditsToEur, fmtEur } from '@/lib/credits';
import { query } from '@/lib/db';
import { getPanel } from '@/lib/panel';
import { listPackages } from '@/lib/shop';

export default async function PayPage({ searchParams }: { searchParams: { p?: string; kr?: string; code?: string; gift?: string } }) {
  const p = await getPanel();
  if (!p.active) return null;
  let order: PayOrder | null = null;

  if (searchParams.code) {
    // tik savo kodas
    const [c] = await query<any>(
      `SELECT code, credits, bonus, price_eur, status, channel_id, reported_at, gift_to FROM balticrp_payment_codes WHERE code = ? AND discord_id = ?`,
      [String(searchParams.code), p.user.discordId]);
    if (c) order = { code: c.code, status: c.status, credits: Number(c.credits) + Number(c.bonus), price: fmtEur(Number(c.price_eur)),
      ticketUrl: c.channel_id ? `https://discord.com/channels/${cfg.guildId}/${c.channel_id}` : undefined, reported: !!c.reported_at, giftTo: c.gift_to || undefined };
  } else if (searchParams.p) {
    const x = (await listPackages()).find((k) => k.id === Number(searchParams.p));
    if (x) order = { packageId: x.id, credits: x.credits + x.bonus, price: fmtEur(x.price) };
  } else {
    const n = Number(searchParams.kr);
    if (!creditsError(n)) order = { credits: n, price: fmtEur(creditsToEur(n)) };
  }
  if (!order) redirect('/panel/topup');

  return (
    <>
      <h1 className="ph">Mokėjimas</h1>
      <PayFlow order={order} invite={cfg.invite} gift={searchParams.gift === '1'} />
    </>
  );
}
