import { banPlayer } from '@/app/panel/admin/mod-actions';

export function BanForm({ license, name }: { license?: string; name?: string }) {
  return (
    <form action={banPlayer} className="ent-form inline">
      {license ? <input type="hidden" name="license" value={license} /> : <input className="input" name="license" placeholder="Licencija (license:…)" required />}
      <input type="hidden" name="name" value={name ?? ''} />
      <input className="input" name="reason" placeholder="Priežastis" maxLength={200} required />
      <input className="input" name="days" type="number" min={0} placeholder="Dienos (0 = visam)" />
      <button className="btn btn-danger btn-sm">Užblokuoti</button>
    </form>
  );
}
