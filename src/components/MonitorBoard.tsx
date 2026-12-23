'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { Player } from './LiveView';
import { BanForm } from './BanForm';
import { Icon } from './Icon';

/** Kiek ekranų galima žiūrėti vienu metu. */
const MAX = 6;

export type MonPlayer = {
  license: string;
  serverId: number;
  name: string;
  ping: number;
  activity: string | null;
  group: string | null;
  webAdmin: boolean;
  inventory: { name: string; label?: string; count?: number }[];
  invAge: number | string | null;
};

function Shield({ p }: { p: MonPlayer }) {
  const cls = p.webAdmin ? 'gold' : p.group ? 'blue' : '';
  const title = p.webAdmin ? 'Svetainės adminas' : p.group ? `Admin grupė: ${p.group}` : undefined;
  return <span className={`mon-shield ${cls}`} title={title}>{cls && <Icon name="staff" size={18} />}</span>;
}

function Tile({ p, onClose }: { p: MonPlayer; onClose: () => void }) {
  const [info, setInfo] = useState(false);
  return (
    <div className="card mon-tile">
      <div className="mon-head">
        <Shield p={p} />
        <b>#{p.serverId} {p.name}</b>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setInfo(!info)}>Veiksmai</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Uždaryti">✕</button>
      </div>
      <Player license={p.license} />
      {info && (
        <div className="mon-info">
          <p className="muted small">{p.activity || 'Nieko neatidaręs'} · {p.ping} ms</p>
          <Link className="lnk" href={`/panel/admin/players/${p.license}`}>Personažai</Link>
          <BanForm license={p.license} name={p.name} />
          <h4>Inventorius</h4>
          {p.inventory.length ? (
            <>
              <p className="muted small">Atnaujinta prieš {p.invAge ?? '?'} s · daiktų: {p.inventory.length}</p>
              <div className="badges">
                {p.inventory.map((i, k) => <span className="badge" key={k}>{i.label || i.name} × {i.count ?? 1}</span>)}
              </div>
            </>
          ) : (
            <p className="muted small">Duomenų nėra. Patikrink, ar žaidimo skriptas siunčia inventorių (baltic_spectator).</p>
          )}
        </div>
      )}
    </div>
  );
}

export function MonitorBoard({ players }: { players: MonPlayer[] }) {
  const [open, setOpen] = useState<string[]>([]);
  const stage = useRef<HTMLDivElement>(null);
  // tik tie, kurie dar prisijungę (atsijungus langas užsidaro)
  const shown = open.map((l) => players.find((p) => p.license === l)).filter((p): p is MonPlayer => !!p);
  const ids = shown.map((p) => p.license);

  const toggle = (license: string) => {
    if (ids.includes(license)) setOpen(ids.filter((l) => l !== license));
    else if (ids.length < MAX) setOpen([...ids, license]);
  };

  const row = (p: MonPlayer) => (
    <button type="button" key={p.license} onClick={() => toggle(p.license)}
      className={`mon-p ${ids.includes(p.license) ? 'on' : ''} ${p.webAdmin ? 'gold' : ''}`}>
      <Shield p={p} />
      <span>
        <b>#{p.serverId} {p.name}</b>
        <small>{[p.group, p.activity, `${p.ping} ms`].filter(Boolean).join(' · ')}</small>
      </span>
    </button>
  );

  return (
    <div className="mon">
      <div className="mon-stage" ref={stage}>
        <div className="mon-bar">
          <span>Ekranai: {shown.length}/{MAX}</span>
          {shown.length > 0 && (
            <>
              <button type="button" className="btn btn-ghost btn-sm"
                onClick={() => document.fullscreenElement ? document.exitFullscreen() : stage.current?.requestFullscreen?.()}>Per visą ekraną</button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen([])}>Uždaryti visus</button>
            </>
          )}
        </div>
        {shown.length ? (
          <div className={`mon-grid n${shown.length}`}>
            {shown.map((p) => <Tile key={p.license} p={p} onClose={() => toggle(p.license)} />)}
          </div>
        ) : (
          <div className="card empty"><p className="muted">Paspausk ant žmogaus sąraše, kad matytum jo ekraną.</p></div>
        )}
      </div>
      <aside className="card mon-list">
        <h4>Prisijungę ({players.length})</h4>
        {players.map(row)}
        {!players.length && <p className="muted small">Nieko nėra. Patikrink, ar serveryje paleisti oxmysql ir baltic_spectator.</p>}
      </aside>
    </div>
  );
}
