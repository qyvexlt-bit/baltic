import Link from 'next/link';
import { cfg } from '@/lib/config';
import { getSession } from '@/lib/session';
import { avatarUrl } from '@/lib/discord';
import { getOnline } from '@/lib/online';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const s = await getSession().catch(() => null);
  const online = await getOnline();
  return (
    <div className="site">
      <div className="snow" aria-hidden />
      <header className="nav">
        <div className="container nav-in">
          <Link href="/" className="brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-sm.png" alt="" height={30} />
            <span>BALTIC<b>RP</b></span>
          </Link>
          <nav className="nav-links">
            {s && <Link href="/panel">Panelis</Link>}
            <Link href="/anketos">Anketos</Link>
            <Link href="/atidarymas">Atidarymas</Link>
            <a href={cfg.invite} target="_blank" rel="noreferrer">Discord</a>
          </nav>
          <div className="nav-end">
            {online && <span className="chip"><span className="dot" /> <b>{online.players}</b> mieste</span>}
            <div className="nav-user desk">
            {s ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="avatar" src={avatarUrl(s.discordId, s.avatar, 64)} alt="" width={34} height={34} />
                <form action="/api/auth/logout" method="post"><button className="btn btn-ghost btn-sm" type="submit">Atsijungti</button></form>
              </>
            ) : (
              <a className="btn btn-primary btn-sm" href="/api/auth/login">Prisijungti</a>
            )}
            </div>
            <details className="nav-menu">
              <summary aria-label="Meniu">☰</summary>
              <div>
                {s ? <Link href="/panel">Panelis</Link> : <a href="/api/auth/login">Prisijungti</a>}
                <Link href="/anketos">Anketos</Link>
            <Link href="/atidarymas">Atidarymas</Link>
                <a href="/#pradeti">Kaip pradėti</a>
                <a href={cfg.invite} target="_blank" rel="noreferrer">Discord</a>
                {s && <form action="/api/auth/logout" method="post"><button className="btn btn-ghost btn-sm btn-block" type="submit">Atsijungti</button></form>}
              </div>
            </details>
          </div>
        </div>
      </header>
      <main>{children}</main>
      <footer className="footer"><div className="container">© {new Date().getFullYear()} BalticRP.lt • Baltic Roleplay</div></footer>
    </div>
  );
}
