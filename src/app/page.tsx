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
  if (s && !searchParams.error) redirect('/dashboard');
  const err = searchParams.error ? ERRORS[searchParams.error] : null;

  return (
    <>
      <section className="hero">
        <div className="container hero-in">
          <div className="hero-text">
            <span className="pill"><span className="dot" /> {cfg.serverName} žaidėjo portalas</span>
            <h1>Tavo personažai.<br /><em>Tavo garažas.</em><br />Viena vieta.</h1>
            <p>Prisijunk su Discord ir pamatyk savo personažų vardus, pavardes, pinigus, darbus bei visas transporto priemones, kurias turi serveryje.</p>
            {err && <div className="alert bad">{err}</div>}
            <div className="cta">
              {s ? (
                <a className="btn btn-primary btn-lg" href="/dashboard">Į profilį</a>
              ) : (
                <a className="btn btn-primary btn-lg" href="/api/auth/login">
                  <Emoji name="team" size={22} /> Prisijungti su Discord
                </a>
              )}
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
          <div className="card feat"><Emoji name="team" size={44} /><h3>Personažai</h3><p>Visi tavo slotai su vardu, pavarde, gimimo data ir darbu.</p></div>
          <div className="card feat"><Emoji name="import" size={44} /><h3>Garažas</h3><p>Numeriai, modeliai ir kur šiuo metu stovi kiekviena mašina.</p></div>
          <div className="card feat"><Emoji name="compensation" size={44} /><h3>Finansai</h3><p>Grynieji, bankas ir licencijos, aiškiai vienoje kortelėje.</p></div>
          <div className="card feat"><Emoji name="lock" size={44} /><h3>Saugu</h3><p>Duomenis mato tik tu ir administracija. Prisijungimas per Discord.</p></div>
        </div>
      </section>

      <section className="container section">
        <h2 className="h2">Kaip susieti paskyrą?</h2>
        <div className="grid g3">
          <div className="card step"><i>1</i><h3>Prisijunk į serverį</h3><p>Žaidime per visą ekraną pamatysi savo kodą.</p></div>
          <div className="card step"><i>2</i><h3>Discord'e parašyk /connect</h3><p>Įvesk kodą ir paskyros susiejamos automatiškai.</p></div>
          <div className="card step"><i>3</i><h3>Prisijunk čia</h3><p>Gauk visą savo informaciją šioje svetainėje.</p></div>
        </div>
      </section>
    </>
  );
}
