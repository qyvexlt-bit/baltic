'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { saveWheel } from '@/app/panel/admin/wheel-actions';
import { autoLabel, KINDS, MAX_PERK, MIN_CREDITS, prizeError, type Kind, type WheelRow } from '@/lib/wheel-rules';

export interface TierInfo { tier: 'elite' | 'legendary'; name: string; color: string; spins: number; price: number | null }
type Row = WheelRow & { key: number };

const COLORS: Record<Kind, string> = { nothing: '#232a27', credits: '#b7800a', tune: '#1d4f8f', plate: '#6b2fa8', manual: '#15803d' };
const pct = (n: number) => `${n.toLocaleString('lt-LT', { maximumFractionDigits: 1 })}%`;
const pool = (rows: Row[], tier: TierInfo['tier']) => rows.filter((r) => r.enabled && r.weight > 0 && (r.tier === 'all' || tier === 'legendary'));
const sum = (rows: Row[]) => rows.reduce((n, r) => n + r.weight, 0);

/** Viso rato redaktorius: gyva peržiūra, tikimybės, kaina per mėnesį ir vienas „Išsaugoti“. */
export function WheelEditor({ initial, tiers }: { initial: WheelRow[]; tiers: TierInfo[] }) {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>(() => initial.map((r) => ({ ...r, key: r.id })));
  const [removed, setRemoved] = useState<number[]>([]);
  const [dirty, setDirty] = useState(false);
  const [view, setView] = useState<TierInfo['tier']>('elite');
  const [msg, setMsg] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, start] = useTransition();
  const [next, setNext] = useState(-1);

  const change = (fn: (r: Row[]) => Row[]) => { setRows(fn); setDirty(true); setMsg(null); };
  const patch = (key: number, p: Partial<Row>) => change((all) => all.map((r) => {
    if (r.key !== key) return r;
    const n = { ...r, ...p };
    if (p.kind && p.kind !== r.kind) n.amount = p.kind === 'credits' ? MIN_CREDITS : p.kind === 'nothing' ? 0 : 1;
    // automatinis pavadinimas keičiasi kartu su kiekiu, ranka įrašytas lieka
    if (!('label' in p) && (!r.label || r.label === autoLabel(r.kind, r.amount))) n.label = autoLabel(n.kind, n.amount);
    return n;
  }));
  const move = (key: number, dir: -1 | 1) => change((all) => {
    const on = all.filter((r) => r.enabled);
    const other = on[on.findIndex((r) => r.key === key) + dir];
    if (!other) return all;
    const a = all.findIndex((r) => r.key === key), b = all.findIndex((r) => r.key === other.key);
    const copy = [...all];
    [copy[a], copy[b]] = [copy[b], copy[a]];
    return copy;
  });
  const add = () => {
    change((all) => [...all, { key: next, id: 0, label: autoLabel('credits', MIN_CREDITS), kind: 'credits', amount: MIN_CREDITS, weight: 10, tier: 'all', enabled: true }]);
    setNext(next - 1);
  };
  const remove = (r: Row) => {
    change((all) => all.filter((x) => x.key !== r.key));
    if (r.id) setRemoved((x) => [...x, r.id]);
  };
  const save = () => start(async () => {
    const res = await saveWheel(rows.map(({ key, ...r }) => r), removed);
    setMsg(res);
    if (res.ok) { setDirty(false); setRemoved([]); router.refresh(); }
  });

  const shown = pool(rows, view);
  const total = sum(shown);
  let at = 0;
  const slices = shown.map((r) => {
    const from = at;
    at += 360 / shown.length;
    return `#050806 ${from}deg ${from + 1}deg, ${COLORS[r.kind]} ${from + 1}deg ${at}deg`;
  }).join(',');
  const error = rows.map(prizeError).find(Boolean);
  const chance = (r: Row, t: TierInfo['tier']) => {
    const list = pool(rows, t);
    return list.includes(r) ? pct((r.weight / sum(list)) * 100) : '—';
  };

  const line = (r: Row) => (
    <div className={`we-row ${r.enabled ? '' : 'off'} ${prizeError(r) ? 'bad' : ''}`} key={r.key} style={{ '--c': COLORS[r.kind] } as React.CSSProperties}>
      <label className="we-on"><input type="checkbox" checked={r.enabled} onChange={(e) => patch(r.key, { enabled: e.target.checked })} /><span>Įjungtas</span></label>
      <label className="we-name">Pavadinimas<input className="input" value={r.label} maxLength={60} onChange={(e) => patch(r.key, { label: e.target.value })} /></label>
      <label>Tipas<select className="input" value={r.kind} onChange={(e) => patch(r.key, { kind: e.target.value as Kind })}>
        {Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      <label>Kiekis
        {r.kind === 'credits' ? <input className="input" type="number" min={MIN_CREDITS} step={10} value={r.amount || ''} onChange={(e) => patch(r.key, { amount: Math.trunc(Number(e.target.value)) })} />
          : r.kind === 'tune' || r.kind === 'plate' ? <select className="input" value={r.amount} onChange={(e) => patch(r.key, { amount: Number(e.target.value) })}>
              {Array.from({ length: MAX_PERK }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}</select>
          : <input className="input" value="—" disabled />}
      </label>
      <label>Kam<select className="input" value={r.tier} onChange={(e) => patch(r.key, { tier: e.target.value as Row['tier'] })}>
        <option value="all">Elite ir Legenda</option><option value="legendary">Tik Legenda</option></select></label>
      <label className="we-weight">Dažnis
        <span><input type="range" min={1} max={1000} value={Math.min(r.weight, 1000)} aria-label="Dažnis slankikliu" onChange={(e) => patch(r.key, { weight: Number(e.target.value) })} />
          <input className="input" type="number" min={1} value={r.weight || ''} onChange={(e) => patch(r.key, { weight: Math.trunc(Number(e.target.value)) })} /></span>
      </label>
      <div className="we-chance">{tiers.map((t) => <small key={t.tier}>{t.name} <b style={{ color: t.color }}>{chance(r, t.tier)}</b></small>)}</div>
      <div className="we-acts">
        {r.enabled && <><button type="button" className="btn btn-ghost btn-sm" aria-label="Aukštyn" onClick={() => move(r.key, -1)}>↑</button>
          <button type="button" className="btn btn-ghost btn-sm" aria-label="Žemyn" onClick={() => move(r.key, 1)}>↓</button></>}
        <button type="button" className="btn btn-danger btn-sm" aria-label={`Ištrinti: ${r.label}`} onClick={() => remove(r)}>×</button>
      </div>
    </div>
  );

  const off = rows.filter((r) => !r.enabled);
  return (
    <div className="we">
      <div className="we-top">
        <div className="card pad2 we-preview">
          <div className="chips">{tiers.map((t) => <button type="button" key={t.tier} className={`fchip ${view === t.tier ? 'on' : ''}`} onClick={() => setView(t.tier)}>{t.name}</button>)}</div>
          <div className="we-disc" style={{ background: shown.length ? `conic-gradient(${slices})` : '#232a27' }} aria-hidden>
            {shown.map((r, i) => <span key={r.key} style={{ transform: `rotate(${(i + 0.5) * (360 / shown.length)}deg)` }}><b>{r.label}</b></span>)}
          </div>
          <small>{shown.length} skilt. · dažnių suma {total}</small>
        </div>
        <div className="we-stats">
          {tiers.map((t) => {
            const list = pool(rows, t.tier);
            const all = sum(list) || 1;
            const avg = list.reduce((n, r) => n + (r.kind === 'credits' ? r.amount * r.weight : 0), 0) / all;
            const month = Math.round(avg * t.spins * 30);
            const none = (sum(list.filter((r) => r.kind === 'nothing')) / all) * 100;
            return (
              <div className="card pad2" key={t.tier} style={{ borderTop: `3px solid ${t.color}` }}>
                <h4>{t.name}</h4>
                <ul className="plain">
                  <li><span>„Nieko“ tikimybė</span><b>{pct(none)}</b></li>
                  <li><span>Kreditų vidutiniškai per sukimą</span><b>{avg.toLocaleString('lt-LT', { maximumFractionDigits: 1 })} kr.</b></li>
                  <li><span>Per 30 dienų ({t.spins}× per dieną)</span><b>{month} kr.</b></li>
                  {t.price !== null && <li><span>30 dienų planas kainuoja</span><b>{t.price} kr.</b></li>}
                </ul>
                {t.price !== null && month >= t.price && <div className="alert sm bad">Ratas išdalina daugiau kreditų, nei kainuoja planas.</div>}
              </div>
            );
          })}
        </div>
      </div>

      {rows.filter((r) => r.enabled).map(line)}
      <button type="button" className="btn btn-ghost" onClick={add}>+ Pridėti prizą</button>
      {off.length > 0 && <details className="we-off"><summary>Išjungti prizai ({off.length})</summary>{off.map(line)}</details>}

      <div className="card we-save">
        <span role="status" className={error || (msg && !msg.ok) ? 'bad' : ''}>{error ?? msg?.message ?? (dirty ? 'Yra neišsaugotų pakeitimų' : 'Pakeitimų nėra')}</span>
        <button type="button" className="btn btn-ghost btn-sm" disabled={!dirty || pending} onClick={() => { setRows(initial.map((r) => ({ ...r, key: r.id }))); setRemoved([]); setDirty(false); setMsg(null); }}>Atšaukti</button>
        <button type="button" className="btn btn-primary" disabled={!dirty || !!error || pending} onClick={save}>{pending ? 'Saugoma…' : 'Išsaugoti ratą'}</button>
      </div>
    </div>
  );
}
