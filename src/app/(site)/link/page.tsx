import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/session';
import { licensesOfDiscord } from '@/lib/players';
import { Emoji } from '@/components/Emoji';
import { linkAccount } from './actions';

export const dynamic = 'force-dynamic';

const MSG: Record<string, string> = {
  format: 'Neteisingas kodo formatas.',
  bad: 'Kodas neteisingas arba pasibaigęs. Pažiūrėk žaidime, ar rodomas tas pats kodas.',
  locked: 'Per daug klaidingų bandymų. Palauk 10 min. ir bandyk dar kartą.',
  taken: 'Ši žaidimo paskyra jau susieta su kitu Discord. Kreipkis į administraciją.',
};

export default async function LinkPage({ searchParams }: { searchParams: { e?: string } }) {
  const user = await requireUser();
  if ((await licensesOfDiscord(user.discordId)).length) redirect('/panel');
  const err = searchParams.e ? MSG[searchParams.e] : null;
  return (
    <div className="container page narrow">
      <div className="card link-card">
        <Emoji name="lock" size={56} />
        <h2>Susiek žaidimo paskyrą</h2>
        <p>Prisijunk į serverį. Ekrane pamatysi kodą (pvz. <code>BALTIC47</code>). Įvesk jį čia.</p>
        {err && <div className="alert bad">{err}</div>}
        <form action={linkAccount} className="link-form">
          <input className="input code-in" name="code" placeholder="BALTIC00" maxLength={16} autoComplete="off" autoCapitalize="characters" required />
          <button className="btn btn-primary" type="submit">Susieti</button>
        </form>
        <p className="muted small">Kodas galioja ribotą laiką. Jei pasibaigė, žaidime bus parodytas naujas.</p>
      </div>
    </div>
  );
}
