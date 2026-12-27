import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requirePanelAdmin } from '@/lib/panel';
import { loadCharacters, discordOfLicense } from '@/lib/players';
import { getCredits } from '@/lib/shop';
import { ProfileView } from '@/components/ProfileView';
import { BanForm } from '@/components/BanForm';
import { cfg } from '@/lib/config';
import { query } from '@/lib/db';
import { changePlate, deleteCharacter, editCharacter, removeLink, setLink } from '../../mod-actions';
import { adjustCredits } from '../../actions';
import { GiveVip } from '@/components/vip/AdminForms';
import { PanelTabs } from '@/components/admin/PanelTabs';
import { Avatar } from '@/components/admin/Parts';

const PLATE_MSG: Record<string, string> = {
  ok: 'Numeriai pakeisti.', format: 'Numeriai: 1–8 simboliai (A–Z, 0–9, tarpas).',
  taken: 'Tokie numeriai jau užimti.', missing: 'Mašina nerasta.', out: 'Mašina turi būti garaže.',
};

const MSG: Record<string, string> = {
  linked: 'Discord susietas.', unlinked: 'Susiejimas pašalintas.', badid: 'Neteisingas Discord ID.',
  saved: 'Personažas išsaugotas.', online: 'Žaidėjas prisijungęs. Pirma jį atjunk.',
  job: 'Tokio darbo ar rango nėra.', invalid: 'Neteisingi duomenys.',
};

export default async function PlayerPage({ params, searchParams }: { params: { license: string }; searchParams: { plate?: string; m?: string } }) {
  await requirePanelAdmin();
  if (!/^[A-Za-z0-9]{8,64}$/.test(params.license)) notFound();
  const [chars, link] = await Promise.all([loadCharacters([params.license]), discordOfLicense(params.license)]);
  const credits = await Promise.all(chars.map((c) => getCredits(c.identifier)));
  const cars = chars.length
    ? await query<{ plate: string; owner: string }>(`SELECT plate, owner FROM \`${cfg.t.ownedVehicles}\` WHERE owner IN (?)`, [chars.map((c) => c.identifier)])
    : [];
  const grades = new Map(
    (chars.length
      ? await query<{ identifier: string; job_grade: number }>(`SELECT identifier, job_grade FROM \`${cfg.t.users}\` WHERE identifier IN (?)`, [chars.map((c) => c.identifier)])
      : []
    ).map((r) => [r.identifier, Number(r.job_grade)]));
  const msg = PLATE_MSG[searchParams.plate ?? ''];
  const m = searchParams.m ?? '';
  const tab = searchParams.plate ? 'money' : ['saved', 'online', 'job', 'invalid'].includes(m) ? 'edit' : 'view';
  const title = chars[0] ? `${chars[0].firstname} ${chars[0].lastname}` : link?.discord_name || params.license;
  return (
    <>
      <p><Link href="/panel/admin/players" className="muted">← Žaidėjai</Link></p>
      <div className="card pad2 phead">
        <Avatar name={title} />
        <div className="qmain"><h1 className="ph">{title}</h1><small>{link ? `Discord: ${link.discord_name || link.discord_id}` : 'Discord nesusietas'} • {params.license}</small></div>
        <div className="sumrow">
          <div><small className="muted">Personažai</small><b>{chars.length}</b></div>
          <div><small className="muted">Kreditai</small><b>{credits.reduce((n, x) => n + x, 0).toLocaleString('lt-LT')}</b></div>
          <div><small className="muted">Mašinos</small><b>{cars.length}</b></div>
        </div>
      </div>
      {MSG[m] && <div className={`alert sm ${['linked', 'unlinked', 'saved'].includes(m) ? 'ok' : 'bad'}`}>{MSG[m]}</div>}
      <PanelTabs key={`${tab}${m}`} initial={tab} tabs={[
        { id: 'view', label: 'Apžvalga', content: (<>
          <div className="card pad2">
            <h4>Discord susiejimas</h4>
            <p className="muted small">{link ? <>Susieta su <b>{link.discord_name || '—'}</b> ({link.discord_id})</> : 'Nesusieta.'}</p>
            <form action={setLink} className="ent-form inline">
              <input type="hidden" name="license" value={params.license} />
              <input className="input" name="discord_id" placeholder="Discord ID" pattern="\d{15,22}" defaultValue={link?.discord_id ?? ''} required />
              <button className="btn btn-primary btn-sm">Susieti</button>
            </form>
            {link && (
              <form action={removeLink} className="ent-form inline">
                <input type="hidden" name="license" value={params.license} />
                <button className="btn btn-danger btn-sm">Atsieti</button>
              </form>
            )}
          </div>
          <ProfileView characters={chars} />
        </>) },
        { id: 'edit', label: 'Redaguoti', content: (
          <div className="card pad2">
            <h4>Personažo duomenys</h4>
            <p className="muted small">Keisk tik kai žaidėjas atsijungęs nuo serverio.</p>
            {chars.map((c) => (
              <form action={editCharacter} key={c.identifier + c.firstname + c.lastname + c.job + c.cash + c.bank + c.group} className="ent-form inline">
                <input type="hidden" name="license" value={params.license} />
                <input type="hidden" name="identifier" value={c.identifier} />
                <label>Vardas <input className="input" name="firstname" defaultValue={c.firstname} required /></label>
                <label>Pavardė <input className="input" name="lastname" defaultValue={c.lastname} required /></label>
                <label>Darbas <input className="input" name="job" defaultValue={c.job} required /></label>
                <label>Rangas <input className="input" name="grade" type="number" min={0} defaultValue={grades.get(c.identifier) ?? 0} required /></label>
                <label>Grupė <input className="input" name="group" defaultValue={c.group} required /></label>
                <label>Grynieji <input className="input" name="cash" type="number" min={0} defaultValue={Math.floor(c.cash)} required /></label>
                <label>Bankas <input className="input" name="bank" type="number" min={0} defaultValue={Math.floor(c.bank)} required /></label>
                <button className="btn btn-primary btn-sm">Išsaugoti</button>
              </form>
            ))}
          </div>
        ) },
        { id: 'money', label: 'Kreditai ir mašinos', content: (<>
          {chars.length > 0 && <GiveVip target={chars.map((c) => ({ identifier: c.identifier, name: `${c.firstname} ${c.lastname}` }))} />}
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
        </>) },
        { id: 'mod', label: 'Moderavimas', content: (<>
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
        </>) },
      ]} />
    </>
  );
}
