import { cfg } from '@/lib/config';
import { getSession } from '@/lib/session';
import { getGiveaway, getOpening, GIVEAWAY_CREDITS } from '@/lib/opening';
import { Countdown } from '@/components/Countdown';
import { CreditArt } from '@/components/Art';
import { setOpening } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Atidarymas • BalticRP.lt' };

export default async function OpeningPage() {
  const s = await getSession().catch(() => null);
  const opens = await getOpening();
  const g = await getGiveaway(s?.discordId);
  const local = opens ? new Date(opens * 1000).toLocaleString('sv-SE', { timeZone: 'Europe/Vilnius' }).slice(0, 16).replace(' ', 'T') : '';

  return (
    <section className="container section">
      <div className="card opening">
        <h1 className="h2">Serverio atidarymas</h1>
        <Countdown target={opens} />
        {opens && <p className="muted">{new Date(opens * 1000).toLocaleString('lt-LT', { timeZone: 'Europe/Vilnius', dateStyle: 'long', timeStyle: 'short' })} (Lietuvos laiku)</p>}
      </div>

      <div className="card opening">
        <CreditArt size={64} />
        <h2 className="h2">Giveaway: {GIVEAWAY_CREDITS} kreditų</h2>
        <p className="muted">Privaloma turėti bent <b>1 invite</b>.</p>
        <p>Dalyvauja: <b>{g.total}</b></p>
        {g.mine && <p>Tavo invite: <b>{g.mine.invites}</b> · {g.mine.joined ? 'Tu dalyvauji' : 'Dar nedalyvauji'}</p>}
        <a className="btn btn-primary btn-lg" href={cfg.invite} target="_blank" rel="noreferrer">Dalyvauti per Discord</a>
      </div>

      <div className="grid g3">
        <div className="card step"><i>1</i><h3>Pakviesk draugą</h3><p>Discord serveryje sukurk savo kvietimą ir nusiųsk draugui.</p></div>
        <div className="card step"><i>2</i><h3>Spausk „Dalyvauti“</h3><p>Mygtukas yra Discord atidarymo žinutėje.</p></div>
        <div className="card step"><i>3</i><h3>Lauk traukimo</h3><p>Nugalėtojas paskelbiamas Discord. Draugas turi likti serveryje.</p></div>
      </div>

      {s?.role === 'admin' && (
        <form action={setOpening} className="card opening">
          <h3>Atidarymo laikas (tik admin)</h3>
          <input className="input" type="datetime-local" name="when" defaultValue={local} required />
          <button className="btn btn-primary btn-sm">Išsaugoti</button>
        </form>
      )}
    </section>
  );
}
