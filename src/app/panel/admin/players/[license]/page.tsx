import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requirePanelAdmin } from '@/lib/panel';
import { loadCharacters, discordOfLicense } from '@/lib/players';
import { getCredits } from '@/lib/shop';
import { ProfileView } from '@/components/ProfileView';
import { adjustCredits } from '../../actions';

export default async function PlayerPage({ params }: { params: { license: string } }) {
  await requirePanelAdmin();
  if (!/^[A-Za-z0-9]{8,64}$/.test(params.license)) notFound();
  const [chars, link] = await Promise.all([loadCharacters([params.license]), discordOfLicense(params.license)]);
  if (!chars.length) notFound();
  const credits = await Promise.all(chars.map((c) => getCredits(c.identifier)));
  return (
    <>
      <p><Link href="/panel/admin/players" className="muted">← Žaidėjai</Link></p>
      <h1 className="ph">{link?.discord_name || params.license}</h1>
      <div className="card pad2">
        <h4>Kreditai</h4>
        {chars.map((c, i) => (
          <form action={adjustCredits} key={c.identifier} className="ent-form inline">
            <input type="hidden" name="identifier" value={c.identifier} />
            <span><b>{c.firstname} {c.lastname}</b> — {credits[i]} kr.</span>
            <input className="input" name="amount" type="number" placeholder="+100 / -50" required />
            <button className="btn btn-primary btn-sm">Pakeisti</button>
          </form>
        ))}
      </div>
      <ProfileView characters={chars} />
    </>
  );
}
