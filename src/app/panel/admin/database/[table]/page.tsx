import Link from 'next/link';
import { notFound } from 'next/navigation';
import { query } from '@/lib/db';
import { cfg } from '@/lib/config';
import { requirePanelAdmin } from '@/lib/panel';

const SECRET = /pass|pin(code)?$|token|secret|salt/i;
const PER = 25;

function cell(col: string, v: unknown): string {
  if (v === null || v === undefined) return '∅';
  if (SECRET.test(col)) return '••••••';
  if (Buffer.isBuffer(v)) return `[binary ${v.length} B]`;
  if (v instanceof Date) return v.toISOString().replace('T', ' ').slice(0, 19);
  const s = typeof v === 'object' ? JSON.stringify(v) : String(v);
  return s.length > 120 ? s.slice(0, 120) + '…' : s;
}

export default async function TablePage({ params, searchParams }: { params: { table: string }; searchParams: { p?: string } }) {
  await requirePanelAdmin();
  if (!cfg.explorer) notFound();
  const ok = await query<any>(`SELECT TABLE_NAME n FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?`, [params.table]);
  if (!ok.length) notFound();
  const t = ok[0].n as string;
  const page = Math.max(1, parseInt(searchParams.p || '1', 10) || 1);
  const [cnt, rows] = await Promise.all([
    query<any>(`SELECT COUNT(*) c FROM \`${t}\``),
    query<any>(`SELECT * FROM \`${t}\` LIMIT ${PER} OFFSET ${(page - 1) * PER}`),
  ]);
  const total = Number(cnt[0].c);
  const cols = rows[0] ? Object.keys(rows[0]) : [];
  const pages = Math.max(1, Math.ceil(total / PER));
  return (
    <>
      <p><Link href="/panel/admin/database" className="muted">← Lentelės</Link></p>
      <h1 className="ph">{t}</h1>
      <p className="muted small">{total.toLocaleString('lt-LT')} įrašų • puslapis {page}/{pages}</p>
      <div className="card pad2"><div className="tbl-wrap"><table className="tbl dbt">
        <thead><tr>{cols.map((c) => <th key={c}>{c}</th>)}</tr></thead>
        <tbody>{rows.map((r: any, i: number) => <tr key={i}>{cols.map((c) => <td key={c}>{cell(c, r[c])}</td>)}</tr>)}</tbody>
      </table></div></div>
      <div className="pager">
        {page > 1 && <Link className="btn btn-ghost btn-sm" href={`?p=${page - 1}`}>← Atgal</Link>}
        {page < pages && <Link className="btn btn-ghost btn-sm" href={`?p=${page + 1}`}>Toliau →</Link>}
      </div>
    </>
  );
}
