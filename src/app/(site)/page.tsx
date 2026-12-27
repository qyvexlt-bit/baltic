import { redirect } from 'next/navigation';
import { cfg } from '@/lib/config';
import { getSession } from '@/lib/session';
import { Emoji } from '@/components/Emoji';
import { CopyConnect } from '@/components/CopyConnect';
import { OpeningCard } from '@/components/OpeningCard';
import { getOnline } from '@/lib/online';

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

  const online = await getOnline();
  const connect = cfg.fivemConnect;
  const percent = online?.max ? Math.min(100, (online.players / online.max) * 100) : 0;

  return (
    <>
      <section className="hero">
        <div className="container hero-in">
          <div className="hero-text">
            <h1>Tavo gyvenimas<br />prasideda Baltic.</h1>
            <p>Prisijunk prie {cfg.serverName} – lietuviškos FiveM roleplay bendruomenės. O čia valdyk savo personažus, garažą ir pirkinius.</p>
            {err && <div className="alert bad">{err}</div>}
            <div className="cta">
              {connect && <a className="btn btn-primary btn-lg" href={`fivem://connect/${connect}`}>▷ Jungtis į serverį</a>}
              <a className={`btn btn-lg ${connect ? 'btn-ghost' : 'btn-primary'}`} href="/api/auth/login">Prisijungti su Discord</a>
              <a className="btn btn-ghost btn-lg" href={cfg.invite} target="_blank" rel="noreferrer">Discord serveris</a>
            </div>
            {connect && <CopyConnect address={connect} />}
            <a className="newbie" href="#pradeti">Naujas? Kaip pradėti</a>
          </div>
          <div className="shot-wrap">
            <div className="shot" role="img" aria-label={`${cfg.serverName} miestas`} />
            <div className="live-card">
              {online ? (
                <>
                  <small>Žaidėjai mieste dabar</small>
                  <b>{online.players}</b>{online.max > 0 && <span> / {online.max}</span>}
                  <div className="meter"><i style={{ width: `${percent}%` }} /></div>
                </>
              ) : (
                <><small>{cfg.serverName}</small><b>More than a game</b></>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="container section">
        <OpeningCard />
      </section>

      <section className="container section">
        <div className="grid g4">
          <div className="card feat"><Emoji name="team" size={44} /><h3>Personažai</h3><p>Pinigai, darbas, žaidimo laikas ir visa informacija.</p></div>
          <div className="card feat"><Emoji name="import" size={44} /><h3>Transportas</h3><p>Garažas su numeriais, kuro ir variklio būkle.</p></div>
          <div className="card feat"><Emoji name="ticket" size={44} /><h3>Parduotuvė</h3><p>Automobiliai ir kitos prekės už kreditus.</p></div>
          <div className="card feat"><Emoji name="vip" size={44} /><h3>VIP planai</h3><p>Privilegijos, kurios aktyvuojamos iškart.</p></div>
        </div>
      </section>

      <section className="container section" id="pradeti">
        <h2 className="h2">Kaip pradėti?</h2>
        <div className="grid g3">
          <div className="card step"><i>1</i><h3>Prisijunk į serverį</h3><p>Prieš jungdamasis įsijunk Discord programą.</p></div>
          <div className="card step"><i>2</i><h3>Prisijunk čia su Discord</h3><p>Paspausk mygtuką viršuje.</p></div>
          <div className="card step"><i>3</i><h3>Viskas paruošta</h3><p>Paskyros susiejamos automatiškai, kodų nereikia.</p></div>
        </div>
      </section>

      <section className="container section">
        <div className="card join">
          <div><h2 className="h2">Pasiruošęs?</h2><p className="muted">Užsuk į Discord – ten naujienos, anketos ir pagalba.</p></div>
          <div className="cta">
            <a className="btn btn-primary btn-lg" href={cfg.invite} target="_blank" rel="noreferrer">Prisijungti į Discord</a>
          </div>
        </div>
      </section>
    </>
  );
}
