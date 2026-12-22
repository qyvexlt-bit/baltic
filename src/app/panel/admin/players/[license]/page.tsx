import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requirePanelAdmin } from '@/lib/panel';
import { loadCharacters, discordOfLicense } from '@/lib/players';
import { getCredits } from '@/lib/shop';
import { ProfileView } from '@/components/ProfileView';
import { BanForm } from '@/components/BanForm';
import { cfg } from '@/lib/config';
import { query } from '@/lib/db';
import { changePlate, deleteCharacter } from '../../mod-actions';
import { adjustCredits } from '../../actions';

const PLATE_MSG: Record<string, string> = {
  ok: 'Numeriai pakeisti.', format: 'Numeriai: 1–8 simboliai (A–Z, 0–9, tarpas).',
  taken: 'Tokie numeriai jau užimti.', missing: 'Mašina nerasta.', out: 'Mašina turi būti garaže.',
};

export default async function PlayerPage({ params, searchParams }: { params: { license: string }; searchParams: { plate?: string } }) {
  await requirePanelAdmin();
  if (!/^[A-Za-z0-9]{8,64}$/.test(params.license)) notFound();
  const [chars, link] = await Promise.all([loadCharacters([params.license]), discordOfLicense(params.license)]);
    const credits = await Promise.all(chars.map((c) => getCredits(c.identifier)));
  const cars = chars.length
    ? await query<{ plate: string; owner: string }>(`SELECT plate, owner FROM \`${cfg.t.ownedVehicles}\` WHERE owner IN (?)`, [chars.map((c) => c.identifier)])
    : [];
  const msg = PLATE_MSG[searchParams.plate ?? ''];
  return (
    <>
      <p><Link href="/panel/admin/players" className="muted">← Žaidėjai</Link></p>
      <h1 className="ph">{link?.discord_name || params.license}</h1>
      <div className="card pad2">
        <h4>Kreditai</h4>
        {chars.map((c, i) => (
          <form action={adjustCredits} key={c.identifier} className="ent-form inline">
            <input type="hidden" name="identifier" value={c.identifier} />
            <span><b>{c.firstname} {c.lastname}</b> — {credits[i]} kr.</span>
            <input className="input" name="amount" type="number" placeholder="+100 / -50" required />
            <button className="btn btn-primary btn-sm">Pakeisti</button>
          </form>
        ))}
      </div>
      <div className="card pad2">
        <h4>Mašinų numeriai</h4>
        {msg && <div className={`alert sm ${searchParams.plate === 'ok' ? 'ok' : 'bad'}`}>{msg}</div>}
        {!cars.length && <p className="muted small">Mašinų nėra.</p>}
        {cars.map((v) => (
          <form action={changePlate} key={v.plate} className="ent-form inline">
            <input type="hidden" name="license" value={params.license} />
            <input type="hidden" name="old" value={v.plate} />
            <span><b>{v.plate}</b></span>
            <input className="input" name="plate" maxLength={8} placeholder="Nauji numeriai" required />
            <button className="btn btn-primary btn-sm">Keisti</button>
          </form>
        ))}
      </div>
      <div className="card pad2"><h4>Banas</h4><BanForm license={params.license} name={link?.discord_name ?? ''} /></div>
      <div className="card pad2">
        <h4>Ištrinti personažą</h4>
        <p className="muted small">Ištrinamas personažas ir jo transportas. Kopija lieka lentelėje balticrp_deleted_chars. Patvirtinimui įrašyk TRINTI.</p>
        {chars.map((c) => (
          <form action={deleteCharacter} key={c.identifier} className="ent-form inline">
            <input type="hidden" name="identifier" value={c.identifier} />
            <b>{c.firstname} {c.lastname}</b>
            <input className="input" name="confirm" placeholder="TRINTI" pattern="TRINTI" required />
            <button className="btn btn-danger btn-sm">Ištrinti</button>
          </form>
        ))}
      </div>
      <ProfileView characters={chars} />
    </>
  );
}
