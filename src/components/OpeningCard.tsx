import Link from 'next/link';
import { getGiveaway, getOpening, GIVEAWAY_CREDITS } from '@/lib/opening';
import { Countdown } from './Countdown';

export async function OpeningCard() {
  const opens = await getOpening();
  const { total } = await getGiveaway();
  return (
    <div className="card opening">
      <h2 className="h2">Iki atidarymo</h2>
      <Countdown target={opens} />
      <p className="muted">Giveaway: <b>{GIVEAWAY_CREDITS} kreditų</b> · invite nereikia</p>
      <p>Dalyvauja: <b>{total}</b></p>
      <Link className="btn btn-primary" href="/atidarymas">Plačiau</Link>
    </div>
  );
}
