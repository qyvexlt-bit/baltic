import { Emoji } from './Emoji';
import { CarImg } from './CarImg';
import { stockImage } from '@/lib/stock-image';
import type { VehicleInfo } from '@/lib/players';

const STATE = { garage: ['Garaže', 'ok'], out: ['Išvažiavęs', 'warn'], pound: ['Konfiskuota', 'bad'] } as const;

function Bar({ label, v }: { label: string; v: number | null }) {
  if (v === null) return null;
  return (
    <div className="vbar">
      <span>{label}</span><b>{v}%</b>
      <i><u style={{ width: `${v}%` }} className={v < 25 ? 'low' : ''} /></i>
    </div>
  );
}

export function VehicleCard({ v, image, compact }: { v: VehicleInfo; image?: string; compact?: boolean }) {
  const [t, c] = STATE[v.state];
  const src = image || stockImage(v.model);
  const icon = <Emoji name="import" size={44} />;
  return (
    <div className="vcard card">
      <div className="vimg">
        {src ? <CarImg src={src} fallback={icon} /> : icon}
        <span className={`vstate ${c}`}>{t}</span>
      </div>
      <div className="vbody">
        <b>{v.customName || v.label}</b>
        <div className="vrow"><code className="plate">{v.plate}</code><small>{v.category || 'Automobilis'}</small></div>
        {!compact && (
          <>
            <Bar label="Kuras" v={v.fuel} />
            <Bar label="Variklis" v={v.engine} />
            <Bar label="Kėbulas" v={v.body} />
          </>
        )}
      </div>
    </div>
  );
}
