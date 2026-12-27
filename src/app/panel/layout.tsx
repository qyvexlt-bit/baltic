import { cfg, STAFF_NAME } from '@/lib/config';
import { query } from '@/lib/db';
import { ensureForms } from '@/lib/forms';
import { getPanel } from '@/lib/panel';
import { getOnline } from '@/lib/online';
import { avatarUrl } from '@/lib/discord';
import { PanelFrame } from '@/components/PanelFrame';
import { SideNav, type NavSection, type Zone } from '@/components/SideNav';
import { NoDataGate } from '@/components/NoDataGate';
import { Crumb } from '@/components/Crumb';
import { CreditArt } from '@/components/Art';
import { CartBadge } from '@/components/cart';
import { GiftGate } from '@/components/GiftGate';
import { pendingGifts } from '@/lib/gifts';
import { CountUp } from '@/components/CountUp';
import { setCharacter } from './actions';
import Link from 'next/link';
import { Suspense } from 'react';

export const dynamic = 'force-dynamic';

async function Online() {
  const online = await getOnline();
  if (!online) return null;
  return <span className="chip"><span className="dot" /> {online.players}{online.max ? `/${online.max}` : ''}</span>;
}

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const p = await getPanel();
  const isAdmin = p.user.role === 'admin';
  let pendingPay = 0, pendingItems = 0, pendingApps = 0;
  if (isAdmin) {
    const [r] = await query<{ pay: string; items: string }>(
      `SELECT (SELECT COUNT(*) FROM balticrp_payment_codes WHERE status = 'pending') pay,
              (SELECT COUNT(*) FROM balticrp_order_items WHERE status = 'pending') items`);
    pendingPay = Number(r.pay); pendingItems = Number(r.items);
    await ensureForms();
    const [f] = await query<{ c: string }>(`SELECT COUNT(*) c FROM balticrp_applications WHERE status = 'pending'`);
    pendingApps = Number(f.c);
  }

  const sections: NavSection[] = [
    { title: 'Pagrindinis', items: [
      { href: '/panel', label: 'Apžvalga', emoji: 'team', exact: true },
      { href: '/panel/characters', label: 'Personažai', emoji: 'adduser' },
      { href: '/panel/stats', label: 'Statistika', emoji: 'rank' },
      { href: '/panel/vehicles', label: 'Transportas', emoji: 'import' },
      { href: '/panel/anketos', label: 'Anketos', emoji: 'report' },
      { href: '/atidarymas', label: 'Atidarymas', emoji: 'vip' },
    ] },
    { title: 'Pirkti', items: [
      { href: '/panel/shop', label: 'Parduotuvė', emoji: 'ticket' },
      { href: '/panel/vip', label: 'VIP planai', emoji: 'vip', exact: true },
      { href: '/panel/topup', label: 'Papildymas', emoji: 'credits' },
      { href: '/panel/orders', label: 'Pirkimai', emoji: 'claim' },
    ] },
  ];
  const zones: Zone[] = [
    { key: 'civ', label: 'Civilis', href: '/panel', emoji: 'team', sections },
  ];
  // VIP erdvę mato tik VIP nariai; VIP pirkimas yra Civilio meniu
  if (p.tier) {
    zones.push({ key: 'vip', label: 'VIP', href: '/panel/vip/club', emoji: 'vip', sections: [
      { title: 'VIP', items: [{ href: '/panel/vip/club', label: `${p.tier.name} klubas`, emoji: 'leader' }] },
    ] });
  }
  if (isAdmin) {
    const system = [
      { href: '/panel/admin/users', label: 'Vartotojai', emoji: 'addstaff' },
      { href: '/panel/admin/news', label: 'Naujienos', emoji: 'report' },
    ];
    if (cfg.explorer) system.push({ href: '/panel/admin/database', label: 'Duomenų bazė', emoji: 'lock' });
    zones.push({ key: 'admin', label: 'Admin', href: '/panel/admin', emoji: 'staff', sections: [
      { title: 'Admin • Darbai', items: [
        { href: '/panel/admin', label: 'Apžvalga', emoji: 'staff', exact: true },
        { href: '/panel/admin/payments', label: 'Apmokėjimai', emoji: 'success', badge: pendingPay },
        { href: '/panel/admin/orders', label: 'Užsakymai', emoji: 'claim', badge: pendingItems },
        { href: '/panel/admin/anketos', label: 'Anketos', emoji: 'report', badge: pendingApps },
      ] },
      { title: 'Admin • Parduotuvė', items: [
        { href: '/panel/admin/products', label: 'Prekės', emoji: 'ticket' },
        { href: '/panel/admin/vip', label: 'VIP planai', emoji: 'vip' },
        { href: '/panel/admin/packages', label: 'Kreditų paketai', emoji: 'credits' },
      ] },
      { title: 'Admin • Serveris', items: [
        { href: '/panel/admin/players', label: 'Žaidėjai', emoji: 'team' },
        { href: '/panel/admin/monitoring', label: 'Monitoringas', emoji: 'rank' },
        { href: '/panel/admin/bans', label: 'Banai', emoji: 'lock' },
      ] },
      { title: 'Admin • Sistema', items: system },
    ] });
  }

  const a = p.active;
  const gifts = await pendingGifts(p.user.discordId);
  const sidebar = (
    <>
      <Link href="/panel" className="pf-logo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-sm.png" alt="" height={28} />
        <span className="pf-txt"><b>Baltic</b> Roleplay</span>
      </Link>
      {a ? (
        <details className="pf-user">
          <summary>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="avatar" src={avatarUrl(p.user.discordId, p.user.avatar, 64)} alt="" width={36} height={36} />
            <span className="pf-txt">
              <b>{a.firstname} {a.lastname}</b>
              <small>{a.slot} · {a.jobLabel}</small>
            </span>
          </summary>
          {p.characters.length > 1 && (
            <div className="pf-chars">
              {p.characters.map((c) => (
                <form action={setCharacter} key={c.identifier}>
                  <input type="hidden" name="identifier" value={c.identifier} />
                  <button type="submit" className={c.identifier === a.identifier ? 'on' : ''}>
                    {c.firstname} {c.lastname} <small>{c.slot}</small>
                  </button>
                </form>
              ))}
            </div>
          )}
        </details>
      ) : (
        <div className="pf-user">
          <div className="pf-nochar">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="avatar" src={avatarUrl(p.user.discordId, p.user.avatar, 64)} alt="" width={36} height={36} />
            <span className="pf-txt"><b>{p.user.globalName || p.user.username}</b><small>{STAFF_NAME[p.user.staff]}</small></span>
          </div>
        </div>
      )}
      <SideNav zones={zones} />
    </>
  );

  const actions = (
    <>
      <Crumb />
      <div className="pf-actions">
        <Suspense fallback={null}><Online /></Suspense>
        <CartBadge />
        <Link href="/panel/topup" className="chip chip-btn">Papildyti</Link>
        <span className="chip chip-credits"><CreditArt size={18} /> <CountUp value={p.credits} suffix=" kr." /></span>
        <form action="/api/auth/logout" method="post"><button className="chip chip-btn" type="submit">Atsijungti</button></form>
      </div>
    </>
  );

  return (
    <PanelFrame sidebar={sidebar} actions={actions}>
      <NoDataGate hasData={!!a}>{children}</NoDataGate>
      <GiftGate gifts={gifts} characters={p.characters.map((c) => ({ identifier: c.identifier, name: `${c.firstname} ${c.lastname}` }))} />
    </PanelFrame>
  );
}
