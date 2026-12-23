'use server';
import { redirect } from 'next/navigation';
import { query } from '@/lib/db';
import { getPanel, requirePanelAdmin } from '@/lib/panel';
import { ensureForms, lines, BANNER, type Form } from '@/lib/forms';
import { uploadImage } from '../admin/actions';

export async function apply(fd: FormData) {
  const p = await getPanel();
  await ensureForms();
  const [f] = await query<Form>(`SELECT * FROM balticrp_forms WHERE id=? AND is_open=1`, [Number(fd.get('id'))]);
  if (!f) redirect('/panel/anketos');
  const answers = lines(f.questions).map((q, i) => [q, String(fd.get(`q${i}`) || '').trim().slice(0, 1500)]);
  if (answers.some(([, a]) => !a)) redirect(`/panel/anketos/${f.slug}`);
  const uid = p.user.discordId;
  await query(`INSERT INTO balticrp_applications (form_id,discord_id,name,answers) SELECT ?,?,?,? FROM DUAL
    WHERE NOT EXISTS (SELECT 1 FROM balticrp_applications WHERE form_id=? AND discord_id=? AND status='pending')`,
    [f.id, uid, p.user.globalName || p.user.username, JSON.stringify(answers), f.id, uid]);
  redirect('/panel/anketos?sent=1');
}

export async function saveForm(fd: FormData) {
  await requirePanelAdmin();
  const text = (k: string, max: number) => String(fd.get(k) || '').trim().slice(0, max);
  let banner = text('banner', 2_000_000);
  if (banner.startsWith('data:')) banner = (await uploadImage(banner)) || BANNER;
  await query(`UPDATE balticrp_forms SET title=?,description=?,questions=?,banner=?,is_open=? WHERE id=?`,
    [text('title', 80), text('description', 300), lines(text('questions', 3000)).slice(0, 15).join('\n'), banner || BANNER, fd.get('is_open') ? 1 : 0, Number(fd.get('id'))]);
  redirect('/panel/admin/anketos?m=saved');
}

export async function decide(fd: FormData) {
  await requirePanelAdmin();
  const id = Number(fd.get('id'));
  const ok = fd.get('status') === 'accepted';
  const res: any = await query(`UPDATE balticrp_applications SET status=? WHERE id=? AND status='pending'`, [ok ? 'accepted' : 'rejected', id]);
  if (!res.affectedRows) redirect('/panel/admin/anketos');
  redirect('/panel/admin/anketos?m=done');
}
