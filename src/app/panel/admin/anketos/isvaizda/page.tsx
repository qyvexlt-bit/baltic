import Link from 'next/link';
import { requirePanelAdmin } from '@/lib/panel';
import { getLook } from '@/lib/forms';
import { LookEditor } from '@/components/forms/LookEditor';

export default async function Page({ searchParams }: { searchParams: { m?: string } }) {
  await requirePanelAdmin();
  const look = await getLook();
  return (
    <div className="an-narrow">
      <p><Link className="muted" href="/panel/admin/anketos">Grįžti į gautas anketas</Link></p>
      <div className="page-head"><h1>Puslapio išvaizda</h1><Link className="btn btn-ghost btn-sm" href="/anketos">Atidaryti /anketos</Link></div>
      {searchParams.m === 'saved' && <div className="alert ok">Išvaizda išsaugota.</div>}
      <LookEditor initial={look} />
    </div>
  );
}
