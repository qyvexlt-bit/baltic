import { redirect } from 'next/navigation';
import { cfg } from '@/lib/config';
import { getSession } from '@/lib/session';
import { Emoji } from '@/components/Emoji';
import { CopyConnect } from '@/components/CopyConnect';
import { getOnline } from '@/lib/online';

export const dynamic = 'force-dynamic';

const ERRORS: Record<string, string> = {
  denied: 'Prisijungimas atšauktas.',
  state: 'Sesija pasibaigė. Bandyk dar kartą.',
  discord: 'Discord atmetė prisijungimą (patikrink DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET ir SITE_URL).',
  db: 'Nepavyko pasiekti duomenų bazės (patikrink DB_HOST, DB_USER, DB_PASSWORD, DB_NAME).',
  session: 'Nepavyko sukurti sesijos (SESSION_SECRET turi būti bent 16 simbolių).',
};

export default async function Home({ searchParams }: { searchParams: { error?: string } }) {
  const s = await getSession().catch(() => null);
  if (s && !searchParams.error) redirect('/panel');
  const err = searchParams.error ? ERRORS[searchParams.error] : null;

  const online = await getOnline();
  const connect = cfg.fivemConnect;

  return (
    <>
      <section className="lp-hero">
        <div className="lp-bg" aria-hidden />
        <div className="container lp-in">
          {online && (
            <span className="lp-pill"><span className="dot" /> <b>{online.players}{online.max > 0 ? ` / ${online.max}` : ''}</b> žaidėjų mieste</span>
          )}
          <h1>Tavo gyvenimas<br /><em>prasideda StoryX.</em></h1>
          <p>Lietuviška FiveM roleplay bendruomenė. Žaisk mieste, o čia valdyk personažus, garažą ir pirkinius.</p>
          {err && <div className="alert bad">{err}</div>}
          <div className="lp-cta">
            {connect && <a className="btn btn-primary btn-lg wide" href={`fivem://connect/${connect}`}>▷ Jungtis į serverį</a>}
            <a className={`btn btn-lg ${connect ? 'btn-ghost' : 'btn-primary wide'}`} href="/api/auth/login">Panelis</a>
            <a className={`btn btn-ghost btn-lg ${connect ? '' : 'wide'}`} href={cfg.invite} target="_blank" rel="noreferrer">Discord</a>
          </div>
          {connect && <CopyConnect address={connect} />}
          <a className="newbie" href="#pradeti">Naujas? Kaip pradėti ↓</a>
        </div>
      </section>

      <section className="container lp-sec">
        <h2>Viskas vienoje vietoje</h2>
        <div className="lp-feats">
          <div className="card"><Emoji name="team" size={44} /><h3>Personažai</h3><p>Pinigai, darbas ir žaidimo laikas.</p></div>
          <div className="card"><Emoji name="import" size={44} /><h3>Garažas</h3><p>Numeriai, kuras ir variklio būklė.</p></div>
          <div className="card"><Emoji name="ticket" size={44} /><h3>Parduotuvė</h3><p>Automobiliai ir prekės už kreditus.</p></div>
          <div className="card"><Emoji name="vip" size={44} /><h3>VIP planai</h3><p>Privilegijos aktyvuojamos iškart.</p></div>
        </div>
      </section>

      <section className="container section" id="pradeti">
        <h2 className="h2">Kaip pradėti?</h2>
        <div className="grid g3">
          <div className="card step"><i>1</i><h3>Prisijunk į serverį</h3><p>Žaidime ekrane pamatysi savo kodą.</p></div>
          <div className="card step"><i>2</i><h3>Prisijunk čia su Discord</h3><p>Paspausk mygtuką viršuje.</p></div>
          <div className="card step"><i>3</i><h3>Įvesk kodą</h3><p>Paskyros susiejamos ir panelis paruoštas.</p></div>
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
