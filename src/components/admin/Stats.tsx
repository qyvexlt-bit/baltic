import { CountUp } from '@/components/CountUp';
import { Icon } from '@/components/Icon';

export interface Stat { label: string; value: number; eur?: boolean; suffix?: string; note: string; icon: string; tone: 'green' | 'gold' | 'blue' }

export function Stats({ items }: { items: Stat[] }) {
  return (
    <div className="stats-row">
      {items.map((s) => (
        <div key={s.label} className={`card stat-x tone-${s.tone}`}>
          <span className="stat-ico"><Icon name={s.icon} size={20} /></span>
          <small>{s.label}</small>
          <b><CountUp value={s.value} eur={s.eur} suffix={s.suffix} /></b>
          <em>{s.note}</em>
        </div>
      ))}
    </div>
  );
}
