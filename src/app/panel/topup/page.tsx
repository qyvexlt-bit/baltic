import { CreditArt } from '@/components/Art';
import { cfg } from '@/lib/config';
import { query } from '@/lib/db';
import { getPanel } from '@/lib/panel';
import { listPackages } from '@/lib/shop';
import { fmtDate } from '@/lib/format';
import Link from 'next/link';
import { PayButton } from '@/components/PaySwipe';
import { CustomCredits } from '@/components/CustomCredits';
import { CREDITS_PER_EUR, fmtEur } from '@/lib/credits';

const ST: Record<string, [string, string]> = { pending: ['Laukia apmokėjimo', 'warn'], paid: ['Apmokėta', 'ok'], cancelled: ['Atmesta', 'bad'] };

export default async function Topup() {
  const p = await getPanel();
  const [pk, codes] = await Promise.all([
    listPackages(),
    query<any>(`SELECT code, credits, bonus, price_eur, status, created_at, gift_to FROM balticrp_payment_codes WHERE discord_id = ? ORDER BY created_at DESC LIMIT 10`, [p.user.discordId]),
  ]);
  return (
    <>
      <div className="card pad2">
        <h4>Išsirink kreditų paketą</h4>
        <p className="muted small">{CREDITS_PER_EUR} kreditų = 1 €. Paspaudęs „Pirkti“ pateksi į mokėjimo puslapį su žingsniais.</p>
        <div className="pkgs">
          {pk.map((x) => (
            <div className={`card pkg ${x.popular ? 'pop' : ''}`} key={x.id}>
              {x.popular && <span className="badge green pop-b">Populiariausias</span>}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <span className="coin"><CreditArt size={28} /></span>
              <b>{x.credits} kreditų</b>
              {x.bonus > 0 && <small className="gt">+{x.bonus} nemokami</small>}
              <div className="prow"><span>{fmtEur(x.price)}</span><PayButton href={`/panel/topup/pay?p=${x.id}`} label={`${x.credits} kr.`} price={fmtEur(x.price)} primary={x.popular} /></div>
              <Link className="btn btn-ghost btn-sm" href={`/panel/topup/pay?p=${x.id}&gift=1`}>🎁 Dovanoti draugui</Link>
            </div>
          ))}
          {pk.length === 0 && <p className="muted">Paketų dar nėra.</p>}
        </div>
      </div>

      <CustomCredits />

      <div className="card pad2">
        <h4>Kaip apmokėti?</h4>
        <ol className="how">
          <li><i>1</i><span>Pasirink paketą ar savo kiekį ir mokėjimo puslapyje gauk kodą (pvz. <code>BRP-7K3M9Q</code>).</span></li>
          <li><i>2</i><span>Discord serverio <a href={cfg.invite} target="_blank" rel="noreferrer" className="lnk">Paramos centre</a> spausk „Apmokėjimas“ ir įvesk kodą.</span></li>
          <li><i>3</i><span>Pasirink PayPal – botas parodys sumą, el. paštą ir paskirtį.</span></li>
          <li><i>4</i><span>Apmokėjus administracija patvirtina, o kreditai įskaitomi.</span></li>
        </ol>
      </div>

      {codes.length > 0 && (
        <div className="card pad2">
          <h4>Mano kodai</h4>
          <div className="tbl-wrap"><table className="tbl">
            <thead><tr><th>Kodas</th><th>Kreditai</th><th>Kaina</th><th>Būsena</th><th>Sukurta</th></tr></thead>
            <tbody>{codes.map((c: any) => (
              <tr key={c.code}><td><Link className="lnk" href={`/panel/topup/pay?code=${c.code}`}><code>{c.code}</code></Link>{c.gift_to ? ' 🎁' : ''}</td><td>{c.credits}{c.bonus > 0 ? ` +${c.bonus}` : ''}</td><td>{fmtEur(Number(c.price_eur))}</td>
                <td><span className={`badge ${ST[c.status][1]}`}>{ST[c.status][0]}</span></td><td>{fmtDate(c.created_at)}</td></tr>))}</tbody>
          </table></div>
        </div>
      )}
    </>
  );
}
