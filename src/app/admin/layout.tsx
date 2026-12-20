import Link from 'next/link';
import { requireAdmin } from '@/lib/session';
import { cfg } from '@/lib/config';
import { Emoji } from '@/components/Emoji';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="container page">
      <div className="page-head">
        <Emoji name="staff" size={52} />
        <div>
          <h1>Administravimas</h1>
          <p className="muted">Žaidėjai, prieigos ir duomenų bazė</p>
        </div>
      </div>
      <div className="tabs">
        <Link href="/admin"><Emoji name="rank" size={20} /> Apžvalga</Link>
        <Link href="/admin/players"><Emoji name="team" size={20} /> Žaidėjai</Link>
        {cfg.explorer && <Link href="/admin/database"><Emoji name="ticket" size={20} /> Duomenų bazė</Link>}
      </div>
      {children}
    </div>
  );
}
