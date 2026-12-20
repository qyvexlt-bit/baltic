import { cfg } from '@/lib/config';
import { requireUser } from '@/lib/session';
import { avatarUrl } from '@/lib/discord';
import { licensesOfDiscord, loadCharacters } from '@/lib/players';
import { ProfileView } from '@/components/ProfileView';
import { Emoji } from '@/components/Emoji';

export const dynamic = 'force-dynamic';

export default async function Dashboard() {
  const user = await requireUser();
  let licenses: string[] = [];
  let characters: Awaited<ReturnType<typeof loadCharacters>> = [];
  let failed = false;
  try {
    licenses = await licensesOfDiscord(user.discordId);
    characters = await loadCharacters(licenses);
  } catch (e) {
    console.error(e);
    failed = true;
  }

  return (
    <div className="container page">
      <div className="page-head">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="avatar lg" src={avatarUrl(user.discordId, user.avatar, 128)} alt="" width={64} height={64} />
        <div>
          <h1>Sveikas, {user.globalName || user.username}</h1>
          <p className="muted">Tavo žaidėjo profilis</p>
        </div>
      </div>

      {failed && <div className="alert bad">Nepavyko pasiekti duomenų bazės. Bandyk vėliau.</div>}

      {!failed && licenses.length === 0 ? (
        <div className="card link-card">
          <Emoji name="lock" size={56} />
          <h2>Paskyra dar nesusieta</h2>
          <p>Kad matytum savo personažus ir garažą, susiek žaidimo paskyrą su Discord:</p>
          <ol className="how">
            <li><i>1</i> Prisijunk į FiveM serverį. Ekrane pamatysi kodą.</li>
            <li><i>2</i> Discord serveryje parašyk <code>/connect</code> ir įvesk kodą.</li>
            <li><i>3</i> Atnaujink šį puslapį.</li>
          </ol>
          <a className="btn btn-primary" href={cfg.invite} target="_blank" rel="noreferrer">Atidaryti Discord</a>
        </div>
      ) : (
        !failed && <ProfileView characters={characters} />
      )}
    </div>
  );
}
