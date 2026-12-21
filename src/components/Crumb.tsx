'use client';
import { usePathname } from 'next/navigation';

const NAMES: Record<string, string> = {
  panel: 'Apžvalga', stats: 'Statistika', vehicles: 'Transportas', shop: 'Parduotuvė', vip: 'VIP planai',
  topup: 'Papildymas', orders: 'Pirkimai', cart: 'Krepšelis', admin: 'Administravimas', products: 'Prekės',
  packages: 'Kreditų paketai', payments: 'Apmokėjimai', players: 'Žaidėjai', users: 'Vartotojai', news: 'Naujienos',
  database: 'Duomenų bazė',
};

export function Crumb() {
  const parts = usePathname().split('/').filter(Boolean).slice(1);
  const last = parts.length ? parts[parts.length - 1] : 'panel';
  const title = NAMES[last] ?? decodeURIComponent(last);
  const parent = parts.length > 1 ? NAMES[parts[0]] : null;
  return (
    <div className="crumb">
      <small>Panelis{parent ? ` / ${parent}` : ''} / {title}</small>
      <b>{title}</b>
    </div>
  );
}
