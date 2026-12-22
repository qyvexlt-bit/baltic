import { getPanel } from '@/lib/panel';
import { ProfileView } from '@/components/ProfileView';
import { deleteOwnCharacter } from './actions';

const MSG: Record<string, string> = {
  ok: 'Personažas ištrintas.', owner: 'Tai ne tavo personažas.', confirm: 'Patvirtinimui įrašyk TRINTI.',
  fail: 'Ištrinti nepavyko. Atsijunk nuo serverio ir bandyk dar kartą.',
};

export default async function CharactersPage({ searchParams }: { searchParams: { e?: string } }) {
  const { characters } = await getPanel();
  const msg = MSG[searchParams.e ?? ''];
  return (
    <>
      <h1 className="ph">Mano personažai</h1>
      {msg && <div className={`alert ${searchParams.e === 'ok' ? 'ok' : 'bad'}`}>{msg}</div>}
      <ProfileView characters={characters} />
      <div className="card pad2 web-only">
        <h4>Ištrinti personažą</h4>
        <p className="muted small">Ištrinamas personažas ir visas jo transportas. Prieš trindamas atsijunk nuo serverio. Patvirtinimui įrašyk TRINTI.</p>
        {characters.map((c) => (
          <form action={deleteOwnCharacter} key={c.identifier} className="ent-form inline">
            <input type="hidden" name="identifier" value={c.identifier} />
            <b>{c.firstname} {c.lastname}</b>
            <input className="input" name="confirm" placeholder="TRINTI" pattern="TRINTI" required />
            <button className="btn btn-danger btn-sm">Ištrinti</button>
          </form>
        ))}
      </div>
    </>
  );
}
