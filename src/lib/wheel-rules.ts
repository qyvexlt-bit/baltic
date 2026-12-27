/** Rato prizų taisyklės, kurias naudoja ir serveris, ir redaktorius naršyklėje. */
export const MIN_CREDITS = 100;
export const MAX_PERK = 2; // daugiausia full tune ir vardinių numerių
export const KINDS = { nothing: 'Nieko', credits: 'Kreditai', tune: 'Full tune', plate: 'Vardiniai numeriai', manual: 'Kita (išduoda admin)' } as const;
export type Kind = keyof typeof KINDS;

export interface WheelRow { id: number; label: string; kind: Kind; amount: number; weight: number; tier: 'all' | 'legendary'; enabled: boolean }

export const autoLabel = (kind: Kind, amount: number) =>
  kind === 'credits' ? `${amount} kr.` : kind === 'nothing' ? 'Nieko'
    : kind === 'tune' ? (amount > 1 ? `Full tune ×${amount}` : 'Full tune')
    : kind === 'plate' ? (amount > 1 ? `Vardiniai numeriai ×${amount}` : 'Vardiniai numeriai') : '';

/** Grąžina klaidos tekstą arba null. */
export function prizeError(p: WheelRow): string | null {
  const name = p.label.trim() || '(be pavadinimo)';
  if (!p.label.trim() || p.label.length > 60) return 'Kiekvienam prizui reikia pavadinimo (iki 60 simbolių).';
  if (!(p.kind in KINDS)) return `„${name}“: neteisingas tipas.`;
  if (p.tier !== 'all' && p.tier !== 'legendary') return `„${name}“: neteisingas lygis.`;
  if (!Number.isInteger(p.weight) || p.weight < 1 || p.weight > 100000) return `„${name}“: dažnis turi būti nuo 1 iki 100000.`;
  if (!Number.isInteger(p.amount) || p.amount < 0 || p.amount > 1000000) return `„${name}“: neteisingas kiekis.`;
  if (!p.enabled) return null; // išjungti seni prizai netrukdo išsaugoti
  if (p.kind === 'credits' && p.amount < MIN_CREDITS) return `„${name}“: mažiausias kreditų prizas yra ${MIN_CREDITS}.`;
  if ((p.kind === 'tune' || p.kind === 'plate') && (p.amount < 1 || p.amount > MAX_PERK)) return `„${name}“: kiekis turi būti 1–${MAX_PERK}.`;
  return null;
}
