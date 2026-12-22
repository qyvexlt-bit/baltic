'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getPanel } from '@/lib/panel';
import { removeCharacter } from '@/lib/delete-char';

export async function deleteOwnCharacter(fd: FormData) {
  const p = await getPanel();
  const id = String(fd.get('identifier') || '');
  // žaidėjas gali trinti tik savo personažą
  if (!p.characters.some((c) => c.identifier === id)) redirect('/panel/characters?e=owner');
  if (String(fd.get('confirm') || '').trim() !== 'TRINTI') redirect('/panel/characters?e=confirm');
  let e = 'ok';
  try {
    await removeCharacter(id, p.user.discordId);
  } catch (err) {
    console.error('personažo trynimas:', err);
    e = 'fail';
  }
  revalidatePath('/panel', 'layout');
  redirect(`/panel/characters?e=${e}`);
}
