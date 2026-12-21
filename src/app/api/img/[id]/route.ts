import { query } from '@/lib/db';

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const r = (await query<{ mime: string; data: Buffer }>(`SELECT mime, data FROM balticrp_images WHERE id = ?`, [Number(params.id) || 0]))[0];
  if (!r) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(r.data), {
    headers: { 'Content-Type': r.mime, 'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable' },
  });
}
