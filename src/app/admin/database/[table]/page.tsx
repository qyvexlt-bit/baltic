import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cfg } from '@/lib/config';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

const PAGE = 25;
const SENSITIVE = /pass|pin(code)?$|token|secret|salt/i;
const BINARY = new Set(['blob', 'tinyblob', 'mediumblob', 'longblob', 'binary', 'varbinary']);
const LONGTEXT = new Set(['text', 'tinytext', 'mediumtext', 'longtext', 'json']);

function renderCell(col: string, v: unknown) {
  if (SENSITIVE.test(col) && v != null && v !== '') return <span className="muted">••••••</span>;
  if (v === null || v === undefined) return <span className="null">NULL</span>;
  if (v instanceof Date) return v.toISOString().replace('T', ' ').slice(0, 19);
  if (typeof v === 'object') return JSON.stringify(v).slice(0, 200);
  const s = String(v);
  return s.length > 120 ? <span title={s.slice(0, 400)}>{s.slice(0, 120)}…</span> : s;
}

export default async function TablePage({
  params,
  searchParams,
}: {
  params: { table: string };
  searchParams: { page?: string };
}) {
  if (!cfg.explorer) notFound();
  const name = decodeURIComponent(params.table);

  // lentelė turi egzistuoti šioje DB (apsauga nuo injekcijos)
  const exists = await query<{ n: string }>(
    `SELECT TABLE_NAME AS n FROM information_schema.TABLES
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = 'BASE TABLE' AND TABLE_NAME = ?`,
    [name]
  );
  if (!exists.length) notFound();

  const cols = await query<{ name: string; type: string; key: string; nullable: string; dtype: string }>(
    `SELECT COLUMN_NAME AS name, COLUMN_TYPE AS type, COLUMN_KEY AS \`key\`, IS_NULLABLE AS nullable, DATA_TYPE AS dtype
       FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? ORDER BY ORDINAL_POSITION`,
    [name]
  );

  const page = Math.max(1, Number(searchParams.page) || 1);
  const select = cols
    .map((c) => {
      const id = `\`${c.name.replace(/`/g, '')}\``;
      if (BINARY.has(c.dtype)) return `CONCAT('[binary ', IFNULL(LENGTH(${id}), 0), ' B]') AS ${id}`;
      if (LONGTEXT.has(c.dtype)) return `LEFT(${id}, 400) AS ${id}`;
      return id;
    })
    .join(', ');
  const pk = cols.find((c) => c.key === 'PRI');
  const order = pk ? `ORDER BY \`${pk.name.replace(/`/g, '')}\`` : '';

  const [data, count] = await Promise.all([
    query<Record<string, unknown>>(
      `SELECT ${select} FROM \`${name}\` ${order} LIMIT ${PAGE} OFFSET ${(page - 1) * PAGE}`
    ),
    query<{ c: string }>(`SELECT COUNT(*) AS c FROM \`${name}\``),
  ]);
  const total = Number(count[0].c);
  const pages = Math.max(1, Math.ceil(total / PAGE));

  return (
    <>
      <p><Link href="/admin/database" className="muted">← Visos lentelės</Link></p>
      <div className="card pad">
        <h3 className="h3">{name} <small>{total.toLocaleString('lt-LT')} įrašų</small></h3>
        <div className="cols">
          {cols.map((c) => (
            <span key={c.name} className={`badge ${c.key === 'PRI' ? 'green' : ''}`} title={c.type}>
              {c.name} <small>{c.type}</small>
            </span>
          ))}
        </div>
      </div>

      <div className="card pad">
        <div className="tbl-wrap">
          <table className="tbl dense">
            <thead><tr>{cols.map((c) => <th key={c.name}>{c.name}</th>)}</tr></thead>
            <tbody>
              {data.map((r, i) => (
                <tr key={i}>{cols.map((c) => <td key={c.name}>{renderCell(c.name, r[c.name])}</td>)}</tr>
              ))}
              {data.length === 0 && <tr><td colSpan={cols.length} className="muted">Lentelė tuščia.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="pager">
          {page > 1 ? <Link className="btn btn-ghost btn-sm" href={`?page=${page - 1}`}>← Atgal</Link> : <span />}
          <span className="muted">{page} / {pages}</span>
          {page < pages ? <Link className="btn btn-ghost btn-sm" href={`?page=${page + 1}`}>Toliau →</Link> : <span />}
        </div>
      </div>
    </>
  );
}
