'use server';
import { slugify } from '@/lib/slug';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { query } from '@/lib/db';
import { getPanel, requirePanelAdmin } from '@/lib/panel';
import { ensureForms, setLook, BANNER, type Form } from '@/lib/forms';
import { LOOK } from '@/lib/look';
import { parseQuestions } from '@/lib/form-shared';
import { uploadImage } from '../admin/actions';

const ADMIN = '/panel/admin/anketos';
const text = (fd: FormData, k: string, max: number) => String(fd.get(k) || '').trim().slice(0, max);

export type ApplyState = { ok?: boolean; error?: string };

export async function apply(_: ApplyState, fd: FormData): Promise<ApplyState> {
  const p = await getPanel();
  await ensureForms();
  const [f] = await query<Form>(`SELECT * FROM balticrp_forms WHERE id=? AND is_open=1`, [Number(fd.get('id'))]);
  if (!f) return { error: 'Ši anketa jau uždaryta.' };
  const answers: string[][] = [];
  for (const [i, q] of parseQuestions(f.questions).entries()) {
    const a = text(fd, `q${i}`, 1500);
    if (!a) return { error: `Neatsakytas klausimas: ${q.text}` };
    if (a.length < q.min) return { error: `Per trumpas atsakymas (bent ${q.min} simb.): ${q.text}` };
    if (q.type === 'choice' && !q.options.includes(a)) return { error: `Pasirink variantą: ${q.text}` };
    answers.push([q.text, a]);
  }
  const uid = p.user.discordId;
  const res: any = await query(`INSERT INTO balticrp_applications (form_id,discord_id,name,answers) SELECT ?,?,?,? FROM DUAL
    WHERE NOT EXISTS (SELECT 1 FROM balticrp_applications WHERE form_id=? AND discord_id=?
      AND (status='pending' OR (status='rejected' AND decided_at > NOW() - INTERVAL ? DAY)))`,
    [f.id, uid, (p.user.globalName || p.user.username).slice(0, 80), JSON.stringify(answers), f.id, uid, f.cooldown_days]);
  if (!res.affectedRows) return { error: 'Šiuo metu šios anketos siųsti negali: ji jau laukia sprendimo arba dar galioja laukimo laikas.' };
  revalidatePath('/panel/anketos');
  return { ok: true };
}

export async function withdraw(fd: FormData) {
  const p = await getPanel();
  await ensureForms();
  await query(`DELETE FROM balticrp_applications WHERE id=? AND discord_id=? AND status='pending'`, [Number(fd.get('id')), p.user.discordId]);
  redirect('/panel/anketos?m=withdrawn');
}

export async function decide(fd: FormData) {
  const { user } = await requirePanelAdmin();
  await ensureForms();
  const id = Number(fd.get('id'));
  const status = String(fd.get('status'));
  const reason = text(fd, 'reason', 600);
  const note = text(fd, 'note', 1000);
  if (status === 'note') {
    await query(`UPDATE balticrp_applications SET note=? WHERE id=?`, [note || null, id]);
    redirect(`${ADMIN}/${id}?m=note`);
  }
  if (status === 'pending') {
    await query(`UPDATE balticrp_applications SET status='pending',reason=NULL,decided_by=NULL,decided_at=NULL,notified=0 WHERE id=?`, [id]);
    redirect(`${ADMIN}/${id}?m=reopened`);
  }
  if (status !== 'accepted' && status !== 'rejected') redirect(ADMIN);
  const res: any = await query(`UPDATE balticrp_applications SET status=?,reason=?,note=?,decided_by=?,decided_at=NOW(),notified=0 WHERE id=? AND status='pending'`,
    [status, reason || null, note || null, (user.globalName || user.username).slice(0, 80), id]);
  if (!res.affectedRows) redirect(`${ADMIN}/${id}?m=taken`);
  const [next] = await query<{ id: number }>(`SELECT id FROM balticrp_applications WHERE status='pending' ORDER BY id LIMIT 1`);
  redirect(next ? `${ADMIN}/${next.id}?m=next` : `${ADMIN}?m=done`);
}

export async function saveForm(fd: FormData) {
  await requirePanelAdmin();
  await ensureForms();
  const id = Number(fd.get('id'));
  const title = text(fd, 'title', 80);
  const questions = parseQuestions(text(fd, 'questions', 20000));
  if (!title || !questions.length) redirect(`${ADMIN}/formos?m=empty`);
  let banner = text(fd, 'banner', 2_000_000);
  if (banner.startsWith('data:')) banner = (await uploadImage(banner)) || BANNER;
  const vals = [title, text(fd, 'description', 300), JSON.stringify(questions), banner || BANNER, fd.get('is_open') ? 1 : 0,
    Math.max(0, Math.min(365, Math.floor(Number(fd.get('cooldown_days')) || 0)))];
  const typed = text(fd, 'slug', 80).replace(/^.*\//, '');
  const base = slugify(typed || title).slice(0, 28);
  const reserved = [] as string[];
  const taken = new Set((await query<{ slug: string }>(`SELECT slug FROM balticrp_forms WHERE id <> ?`, [id || 0])).map((r) => r.slug.toLowerCase()));
  let slug = base;
  for (let n = 2; taken.has(slug) || reserved.includes(slug); n++) slug = `${base}-${n}`;
  if (id) await query(`UPDATE balticrp_forms SET title=?,description=?,questions=?,banner=?,is_open=?,cooldown_days=?,slug=? WHERE id=?`, [...vals, slug, id]);
  else await query(`INSERT INTO balticrp_forms (title,description,questions,banner,is_open,cooldown_days,slug) VALUES (?,?,?,?,?,?,?)`, [...vals, slug]);
  redirect(`${ADMIN}/formos?m=saved`);
}

export async function deleteForm(fd: FormData) {
  await requirePanelAdmin();
  await ensureForms();
  const id = Number(fd.get('id'));
  const res: any = await query(`DELETE FROM balticrp_forms WHERE id=? AND NOT EXISTS (SELECT 1 FROM balticrp_applications WHERE form_id=?)`, [id, id]);
  redirect(`${ADMIN}/formos?m=${res.affectedRows ? 'deleted' : 'used'}`);
}

export async function saveLook(fd: FormData) {
  await requirePanelAdmin();
  let header = text(fd, 'header', 2_000_000);
  if (header.startsWith('data:')) header = (await uploadImage(header)) || '';
  const accent = text(fd, 'accent', 7);
  await setLook({
    title: text(fd, 'title', 60) || LOOK.title,
    intro: text(fd, 'intro', 500),
    header,
    accent: /^#[0-9a-f]{6}$/i.test(accent) ? accent : LOOK.accent,
    layout: fd.get('layout') === 'list' ? 'list' : 'grid',
    images: !!fd.get('images'),
    button: text(fd, 'button', 30) || LOOK.button,
  });
  revalidatePath('/anketos');
  redirect(`${ADMIN}/isvaizda?m=saved`);
}
