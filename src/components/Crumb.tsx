'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAMES: Record<string, string> = {
  panel: 'Apžvalga', stats: 'Statistika', vehicles: 'Transportas', shop: 'Parduotuvė', vip: 'VIP planai', club: 'VIP klubas',
  topup: 'Papildymas', orders: 'Pirkimai', cart: 'Krepšelis', admin: 'Administravimas', products: 'Prekės',
  packages: 'Kreditų paketai', payments: 'Apmokėjimai', players: 'Žaidėjai', users: 'Vartotojai', news: 'Naujienos',
  database: 'Duomenų bazė', characters: 'Personažai', anketos: 'Anketos', bans: 'Banai', formos: 'Anketų kūrimas', isvaizda: 'Puslapio išvaizda', monitoring: 'Monitoringas',
};

export function Crumb() {
  const parts = usePathname().split('/').filter(Boolean).slice(1);
  const last = parts.length ? parts[parts.length - 1] : 'panel';
  const title = NAMES[last] ?? (/^\d+$/.test(last) ? `#${last}` : decodeURIComponent(last));
  const parent = parts.length > 1 ? NAMES[parts[0]] : null;
  return (
    <div className="crumb">
      <small>
        <Link href="/panel">Panelis</Link>
        {parent && <> / <Link href={`/panel/${parts[0]}`}>{parent}</Link></>} / {title}
      </small>
      <b>{title}</b>
    </div>
  );
}
