import Link from 'next/link';
import { fmtDate } from '@/lib/format';
import { fmtEur } from '@/lib/credits';
import { cfg } from '@/lib/config';
import { approvePayment, cancelPayment, deliverItem } from '@/app/panel/admin/actions';
import { ActionButton } from './Actions';
import { Icon } from '@/components/Icon';

export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || '?';

export function Avatar({ name }: { name: string }) {
  return <span className="ini" aria-hidden>{initials(name)}</span>;
}

export function PageHead({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="ahead">
      <div><h1 className="ph">{title}</h1>{sub && <p className="muted small">{sub}</p>}</div>
      {children}
    </div>
  );
}

export function Tabs({ path, current, items }: { path: string; current: string; items: { id: string; label: string; count?: number; hot?: boolean }[] }) {
  return (
    <nav className="chips" aria-label="Filtras">
      {items.map((i) => (
        <Link key={i.id} href={`${path}?tab=${i.id}`} className={`fchip ${current === i.id ? 'on' : ''} ${i.hot && i.count ? 'hot' : ''}`}>
          {i.label}{i.count !== undefined && <i>{i.count}</i>}
        </Link>
      ))}
    </nav>
  );
}

/** Vienas laukiantis apmokėjimas su veiksmais. */
export function PayRow({ r }: { r: any }) {
  const total = Number(r.credits) + Number(r.bonus);
  const eur = fmtEur(Number(r.price_eur));
  return (
    <div className={`card qrow ${r.reported_at ? 'hot' : ''}`}>
      <Avatar name={r.char_name || r.discord_id} />
      <div className="qmain">
        <b>{r.char_name || '—'} <code>{r.code}</code></b>
        <small>{total.toLocaleString('lt-LT')} kr. • sukurta {fmtDate(r.created_at)}</small>
        {r.gift_to && <small><span className="badge gold">🎁 Dovana → {r.gift_to}</span></small>}
        <small>
          {r.reported_at ? <span className="badge ok">Pranešė, kad apmokėjo {fmtDate(r.reported_at)}</span> : <span className="badge">Dar nepranešė</span>}
          {r.channel_id && <> <a className="lnk" href={`https://discord.com/channels/${cfg.guildId}/${r.channel_id}`} target="_blank" rel="noreferrer">Ticketas ↗</a></>}
        </small>
      </div>
      <b className="qsum">{eur}</b>
      <div className="acts">
        <ActionButton action={approvePayment.bind(null, r.code)} confirm={`Ar PayPal tikrai gavai ${eur} (${r.code})? ${r.gift_to ? `Draugui bus išsiųsta ${total} kr. dovana` : `Žaidėjui bus įskaityta ${total} kr`}.`}>Apmokėta</ActionButton>
        <ActionButton action={cancelPayment.bind(null, r.code)} confirm={`Atmesti kodą ${r.code}?`} className="btn btn-danger btn-sm">Atmesti</ActionButton>
      </div>
    </div>
  );
}

const KIND: Record<string, [string, string]> = {
  vehicle: ['Automobilis', 'import'], vip: ['VIP', 'vip'], tune: ['Full tune', 'quick'], plate: ['Numeriai', 'rename'], manual: ['Rankinė prekė', 'ticket'], gift: ['Dovana draugui', 'ticket'], credits: ['Kreditai', 'credits'],
};

/** Užsakyta prekė: laukiančią galima pažymėti išduota. */
export function OrderRow({ r }: { r: any }) {
  const waiting = r.status === 'pending';
  const [kind, icon] = KIND[r.kind] ?? KIND.manual;
  const name = r.char_name || r.discord_id;
  return (
    <article className={`card order ${waiting ? 'wait' : 'done'}`}>
      <header>
        <span className="order-ico"><Icon name={icon} size={22} /></span>
        <div><b>{r.name}{r.qty > 1 ? ` ×${r.qty}` : ''}</b><small>{kind} • #{r.order_id}</small></div>
        <span className={`badge ${waiting ? 'warn' : 'ok'}`}>{waiting ? 'Laukia' : 'Įvykdyta'}</span>
      </header>
      <div className="order-who">
        <Avatar name={name} />
        <div><b>{name}</b><small>{r.discord_id}</small></div>
      </div>
      {r.info && <p className="order-info">{r.info}</p>}
      <footer>
        <div><b>{(Number(r.price) * Number(r.qty)).toLocaleString('lt-LT')} kr.</b><small>{fmtDate(r.created_at)}</small></div>
        {waiting && <ActionButton action={deliverItem.bind(null, Number(r.id))} confirm={`Ar „${r.name}“ jau išduota žaidėjui ${r.char_name}?`}>Išduota</ActionButton>}
      </footer>
    </article>
  );
}
