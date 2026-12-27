import { Emoji } from './Emoji';
import { cfg } from '@/lib/config';
import { fmtDate, money, sexLabel } from '@/lib/format';
import type { CharacterInfo, VehicleInfo } from '@/lib/players';

const STATE: Record<VehicleInfo['state'], { t: string; c: string }> = {
  garage: { t: 'Garaže', c: 'ok' },
  out: { t: 'Išvažiavęs', c: 'warn' },
  pound: { t: 'Konfiskuota', c: 'bad' },
};

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="field">
      <span>{label}</span>
      <b>{value || '—'}</b>
    </div>
  );
}

export function ProfileView({ characters }: { characters: CharacterInfo[] }) {
  const totalVeh = characters.reduce((n, c) => n + c.vehicles.length, 0);
  const totalBank = characters.reduce((n, c) => n + c.bank + c.cash, 0);

  return (
    <>
      <div className="grid g3 stats">
        <div className="card stat"><Emoji name="team" size={40} /><div><span>Personažai</span><b>{characters.length}</b></div></div>
        <div className="card stat"><Emoji name="import" size={40} /><div><span>Transporto priemonės</span><b>{totalVeh}</b></div></div>
        <div className="card stat"><Emoji name="compensation" size={40} /><div><span>Bendras turtas (grynieji + bankas)</span><b>{money(totalBank)}</b></div></div>
      </div>

      {characters.length === 0 && (
        <div className="card empty">
          <Emoji name="help" size={48} />
          <h3>Personažų nerasta</h3>
          <p>Ši paskyra susieta, bet dar nesukūrei personažo serveryje.</p>
        </div>
      )}

      {characters.map((c) => (
        <section className="card char" key={c.identifier}>
          <div className="char-head">
            <div className="char-ava">{(c.firstname[0] || '?') + (c.lastname[0] || '')}</div>
            <div className="char-title">
              <h2>{c.firstname} {c.lastname}</h2>
              <div className="badges">
                <span className="badge green">Slotas: {c.slot}</span>
                <span className="badge">{c.jobLabel} • {c.gradeLabel}</span>
                {c.group !== 'user' && <span className="badge gold"><Emoji name="vip" size={16} /> {c.group}</span>}
                {c.isDead && <span className="badge bad">Miręs</span>}
                {c.disabled && <span className="badge bad">Išjungtas</span>}
              </div>
            </div>
          </div>

          <div className="money">
            <div><Emoji name="success" size={22} /><span>Grynieji</span><b>{money(c.cash)}</b></div>
            <div><Emoji name="support" size={22} /><span>Bankas</span><b>{money(c.bank)}</b></div>
            {c.black > 0 && <div><Emoji name="warn" size={22} /><span>Nešvarūs</span><b>{money(c.black)}</b></div>}
          </div>

          <div className="fields">
            <Field label="Gimimo data" value={c.dateofbirth} />
            <Field label="Lytis" value={sexLabel(c.sex)} />
            <Field label="Ūgis" value={c.height ? `${c.height} cm` : null} />
            <Field label="Telefonas" value={c.phone} />
            <Field label="Sukurtas" value={fmtDate(c.createdAt)} />
            <Field label="Paskutinį kartą" value={fmtDate(c.lastSeen)} />
          </div>

          {c.licenses.length > 0 && (
            <div className="lic">
              <h4><Emoji name="ticket" size={20} /> Licencijos</h4>
              <div className="badges">{c.licenses.map((l) => <span className="badge" key={l}>{l}</span>)}</div>
            </div>
          )}

          <div className="garage">
            <h4><Emoji name="import" size={22} /> Garažas <i>({c.vehicles.length})</i></h4>
            {c.vehicles.length === 0 ? (
              <p className="muted">Šis personažas transporto priemonių neturi.</p>
            ) : (
              <div className="tbl-wrap">
                <table className="tbl">
                  <thead>
                    <tr><th>Automobilis</th><th>Numeris</th><th>Būsena</th><th>Vieta</th><th>Rida</th></tr>
                  </thead>
                  <tbody>
                    {c.vehicles.map((v) => (
                      <tr key={v.plate}>
                        <td>
                          <b>{v.customName || v.label}</b>
                          {v.customName && <small> {v.label}</small>}
                          {v.category && <small className="cat"> {v.category}</small>}
                        </td>
                        <td><code className="plate">{v.plate}</code></td>
                        <td><span className={`badge ${STATE[v.state].c}`}>{STATE[v.state].t}</span></td>
                        <td>{v.parking || '—'}</td>
                        <td>{v.mileage ? `${v.mileage.toFixed(1)} km` : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      ))}
      <p className="muted foot">Valiuta: {cfg.currency}. Duomenys atnaujinami realiu laiku iš {cfg.serverName} serverio.</p>
    </>
  );
}
