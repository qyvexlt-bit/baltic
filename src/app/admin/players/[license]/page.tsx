import Link from 'next/link';
import { notFound } from 'next/navigation';
import { discordOfLicense, loadCharacters } from '@/lib/players';
import { ProfileView } from '@/components/ProfileView';
import { avatarUrl } from '@/lib/discord';

export const dynamic = 'force-dynamic';

export default async function PlayerPage({ params }: { params: { license: string } }) {
  const license = params.license;
  if (!/^[A-Za-z0-9]{8,64}$/.test(license)) notFound();
  const [chars, link] = await Promise.all([loadCharacters([license]), discordOfLicense(license)]);
  if (!chars.length && !link) notFound();
  return (
    <>
      <p><Link href="/admin/players" className="muted">← Atgal į žaidėjus</Link></p>
      <div className="card pad">
        <div className="user-cell">
          {link ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="avatar" src={avatarUrl(link.discord_id, null, 64)} alt="" width={36} height={36} />
              <b>{link.discord_name || link.discord_id}</b> <code>{link.discord_id}</code>
            </>
          ) : (
            <b>Discord nesusietas</b>
          )}
          <small>license: <code>{license}</code></small>
        </div>
      </div>
      <ProfileView characters={chars} />
    </>
  );
}
