import { query, pool } from '@/lib/db';
import { getSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const me = await getSession();
  if (me?.role !== 'admin') return new Response(null, { status: 403 });
  const b = await req.json();
  if (b.action === 'start') {
    const license = String(b.license || '');
    if (!/^[A-Za-z0-9]{8,64}$/.test(license)) return new Response(null, { status: 400 });
    await query('SELECT 1');
    const [r] = await pool().query(`INSERT INTO balticrp_streams (license, admin_id, seen) VALUES (?, ?, NOW())`, [license, me.discordId]);
    return Response.json({ id: (r as { insertId: number }).insertId });
  }
  const id = Number(b.id) || 0;
  const own = [id, me.discordId];
  if (b.action === 'stop') await query(`UPDATE balticrp_streams SET seen = NULL WHERE id = ? AND admin_id = ?`, own);
  else if (b.action === 'answer') await query(`UPDATE balticrp_streams SET answer = ? WHERE id = ? AND admin_id = ?`, [String(b.sdp).slice(0, 65536), ...own]);
  else await query(`UPDATE balticrp_streams SET seen = NOW() WHERE id = ? AND admin_id = ?`, own);
  const r = await query<any>(`SELECT status, message, offer, cands, ice FROM balticrp_streams WHERE id = ? AND admin_id = ?`, own);
  return Response.json(r[0] ?? {});
}
