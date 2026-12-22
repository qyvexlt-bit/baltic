'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';

export interface TableRow {
  name: string;
  rows: number;
  sizeKb: number;
  group: string;
}

export function TableFilter({ tables }: { tables: TableRow[] }) {
  const [q, setQ] = useState('');
  const [grp, setGrp] = useState('all');
  const groups = useMemo(() => ['all', ...Array.from(new Set(tables.map((t) => t.group)))], [tables]);
  const list = tables.filter(
    (t) => (grp === 'all' || t.group === grp) && t.name.toLowerCase().includes(q.toLowerCase())
  );
  return (
    <>
      <div className="toolbar">
        <input className="input" placeholder="Ieškoti lentelės…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input" value={grp} onChange={(e) => setGrp(e.target.value)}>
          {groups.map((g) => (
            <option key={g} value={g}>{g === 'all' ? 'Visos grupės' : g}</option>
          ))}
        </select>
        <span className="muted">{list.length} / {tables.length}</span>
      </div>
      <div className="grid g3 tiles">
        {list.map((t) => (
          <Link key={t.name} className="card tile" href={`/panel/admin/database/${t.name}`}>
            <b>{t.name}</b>
            <span>{t.rows.toLocaleString('lt-LT')} įrašų • {t.sizeKb > 1024 ? (t.sizeKb / 1024).toFixed(1) + ' MB' : t.sizeKb + ' KB'}</span>
          </Link>
        ))}
      </div>
    </>
  );
}
