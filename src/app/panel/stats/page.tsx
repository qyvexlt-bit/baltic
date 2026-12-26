import { getPanel } from '@/lib/panel';
import { money, playtimeText } from '@/lib/format';

export default async function Stats() {
  const { active: c } = await getPanel();
  if (!c) return null;
  const cash = c!.cash, bank = c!.bank, total = cash + bank;
  const cp = total ? (cash / total) * 100 : 0;
  return (
    <div className="grid g2s">
      <div className="card pad2">
        <h4>Bendras turtas</h4>
        <small className="muted">Aktyvaus veikėjo grynieji ir bankas</small>
        <div className="bigno">{money(total)}</div>
        <div className="split"><i style={{ width: `${cp}%` }} /><u style={{ width: `${100 - cp}%` }} /></div>
        <div className="legend">
          <div><span className="sq g" /> Grynieji<b>{money(cash)}</b><small>{cp.toFixed(1)} %</small></div>
          <div><span className="sq g2" /> Bankas<b>{money(bank)}</b><small>{(100 - cp).toFixed(1)} %</small></div>
        </div>
      </div>
      <div className="card pad2">
        <h4>Žaidimo laikas</h4>
        <small className="muted">Visų tavo veikėjų laikas serveryje</small>
        <div className="bigno">{playtimeText(c!.playtime)}</div>
        <small className="muted">Iš viso {Math.floor(c!.playtime / 3600)} val.</small>
      </div>
    </div>
  );
}
