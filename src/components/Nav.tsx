import Link from 'next/link';
import { cfg } from '@/lib/config';
import { getSession } from '@/lib/session';
import { avatarUrl } from '@/lib/discord';
import { Emoji } from './Emoji';

export async function Nav() {
  const s = await getSession().catch(() => null);
  return (
    <header className="nav">
      <div className="container nav-in">
        <Link href="/" className="brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="" height={30} />
          <span>BALTIC<b>RP</b></span>
        </Link>
        <nav className="nav-links">
          {s && (
            <Link href="/dashboard"><Emoji name="team" size={20} /> Profilis</Link>
          )}
          {s?.role === 'admin' && (
            <Link href="/admin"><Emoji name="staff" size={20} /> Admin</Link>
          )}
          <a href={cfg.invite} target="_blank" rel="noreferrer"><Emoji name="support" size={20} /> Discord</a>
        </nav>
        <div className="nav-user">
          {s ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="avatar" src={avatarUrl(s.discordId, s.avatar, 64)} alt="" width={34} height={34} />
              <span className="uname">{s.globalName || s.username}</span>
              <form action="/api/auth/logout" method="post">
                <button className="btn btn-ghost btn-sm" type="submit">Atsijungti</button>
              </form>
            </>
          ) : (
            <a className="btn btn-primary btn-sm" href="/api/auth/login">Prisijungti</a>
          )}
        </div>
      </div>
    </header>
  );
}
