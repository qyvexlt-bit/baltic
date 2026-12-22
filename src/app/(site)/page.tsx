import { redirect } from 'next/navigation';
import { cfg } from '@/lib/config';
import { getSession } from '@/lib/session';
import { Emoji } from '@/components/Emoji';

export const dynamic = 'force-dynamic';

const ERRORS: Record<string, string> = {
  denied: 'Prisijungimas atšauktas.',
  state: 'Sesija pasibaigė. Bandyk dar kartą.',
  login: 'Nepavyko prisijungti. Bandyk dar kartą arba kreipkis į administraciją.',
};

export default async function Home({ searchParams }: { searchParams: { error?: string } }) {
  const s = await getSession().catch(() => null);
  if (s && !searchParams.error) redirect('/panel');
  const err = searchParams.error ? ERRORS[searchParams.error] : null;

  return (
    <>
      <section className="hero">
        <div className="container hero-in">
          <div className="hero-text">
            <span className="pill"><span className="dot" /> {cfg.serverName} žaidėjo panelis</span>
            <h1>Tavo personažai.<br /><em>Tavo garažas.</em><br />Tavo parduotuvė.</h1>
            <p>Prisijunk su Discord: matyk savo pinigus, transportą, perk automobilius ir VIP už kreditus.</p>
            {err && <div className="alert bad">{err}</div>}
            <div className="cta">
              <a className="btn btn-primary btn-lg" href="/api/auth/login"><Emoji name="team" size={22} /> Prisijungti su Discord</a>
              <a className="btn btn-ghost btn-lg" href={cfg.invite} target="_blank" rel="noreferrer">Discord serveris</a>
            </div>
          </div>
          <div className="hero-art">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="BalticRP" />
          </div>
        </div>
      </section>

      <section className="container section">
        <div className="grid g4">
          <div className="card feat"><Emoji name="team" size={44} /><h3>Personažai</h3><p>Pinigai, darbas, žaidimo laikas ir visa informacija.</p></div>
          <div className="card feat"><Emoji name="import" size={44} /><h3>Transportas</h3><p>Garažas su numeriais, kuro ir variklio būkle.</p></div>
          <div className="card feat"><Emoji name="ticket" size={44} /><h3>Parduotuvė</h3><p>Automobiliai ir kitos prekės už kreditus.</p></div>
          <div className="card feat"><Emoji name="vip" size={44} /><h3>VIP planai</h3><p>Privilegijos, kurios aktyvuojamos iškart.</p></div>
        </div>
      </section>

      <section className="container section">
        <h2 className="h2">Kaip pradėti?</h2>
        <div className="grid g3">
          <div className="card step"><i>1</i><h3>Prisijunk į serverį</h3><p>Žaidime ekrane pamatysi savo kodą.</p></div>
          <div className="card step"><i>2</i><h3>Prisijunk čia su Discord</h3><p>Paspausk mygtuką viršuje.</p></div>
          <div className="card step"><i>3</i><h3>Įvesk kodą</h3><p>Paskyros susiejamos ir panelis paruoštas.</p></div>
        </div>
      </section>
    </>
  );
}
