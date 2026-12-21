import { cfg } from './config';

export function parseJson<T = any>(v: unknown, fallback: T): T {
  if (v == null) return fallback;
  if (typeof v === 'object') return v as T;
  try {
    return JSON.parse(String(v)) as T;
  } catch {
    return fallback;
  }
}

const nf = new Intl.NumberFormat('lt-LT');
export const money = (n: number | string | null | undefined) =>
  `${nf.format(Math.round(Number(n) || 0))} ${cfg.currency}`;

export function fmtDate(v: unknown): string {
  if (!v) return '—';
  const d = v instanceof Date ? v : new Date(String(v));
  if (isNaN(d.getTime())) return String(v);
  return d.toLocaleString('lt-LT', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Vilnius' });
}

export const sexLabel = (s: string | null) => (s === 'm' ? 'Vyras' : s === 'f' ? 'Moteris' : '—');

export const shortHash = (h: string) => (h.length > 14 ? `${h.slice(0, 6)}…${h.slice(-6)}` : h);

export function playtimeText(sec: number): string {
  const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60);
  return `${d}d ${h}h ${m}m`;
}
export const fmtDay = (v: unknown) => {
  if (!v) return '—';
  const d = v instanceof Date ? v : new Date(String(v));
  return isNaN(d.getTime()) ? String(v) : d.toLocaleDateString('lt-LT', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Europe/Vilnius' });
};
