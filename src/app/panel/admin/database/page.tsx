import { notFound } from 'next/navigation';
import { query } from '@/lib/db';
import { cfg } from '@/lib/config';
import { requirePanelAdmin } from '@/lib/panel';
import { TableFilter } from '@/components/TableFilter';

export default async function Database() {
  await requirePanelAdmin();
  if (!cfg.explorer) notFound();
  const rows = await query<any>(
    `SELECT TABLE_NAME n, TABLE_ROWS r, ROUND((DATA_LENGTH+INDEX_LENGTH)/1024) kb FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() ORDER BY TABLE_NAME`);
  const group = (n: string) => n.startsWith('balticrp_') ? 'Baltic' : n.includes('f5') ? 'F5' : n.startsWith('user') || n === 'users' ? 'Žaidėjai' : n.startsWith('owned') || n.startsWith('vehicle') ? 'Transportas' : 'Kita';
  const tables = rows.map((t: any) => ({ name: t.n, rows: Number(t.r) || 0, sizeKb: Number(t.kb) || 0, group: group(t.n) }));
  const used = Object.values(cfg.t);
  return (
    <>
      <h1 className="ph">Duomenų bazė</h1>
      <p className="muted small">Tik skaitymas. Slaptažodžiai ir tokenai paslėpti. Naudojamos lentelės: {used.join(', ')}</p>
      <TableFilter tables={tables} />
    </>
  );
}
