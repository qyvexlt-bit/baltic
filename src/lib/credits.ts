/** Kreditų kainodara. Failas naudojamas ir naršyklėje, ir serveryje. */
export const CREDITS_PER_EUR = 100; // 100 kreditų = 1 €
export const CREDIT_STEP = 10;      // tik dešimtimis (vienetų pirkti negalima)
export const CREDIT_MIN = 10;
export const CREDIT_MAX = 100_000;

export const creditsToEur = (credits: number) => credits / CREDITS_PER_EUR;
export const fmtEur = (eur: number) => eur.toLocaleString('lt-LT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';

/** Grąžina klaidos tekstą arba null, jei kiekis tinkamas. */
export function creditsError(n: number): string | null {
  if (!Number.isInteger(n)) return 'Įrašyk sveiką skaičių.';
  if (n < CREDIT_MIN) return `Mažiausiai ${CREDIT_MIN} kr.`;
  if (n > CREDIT_MAX) return `Daugiausiai ${CREDIT_MAX.toLocaleString('lt-LT')} kr.`;
  if (n % CREDIT_STEP !== 0) return `Vienetų pirkti negalima: kiekis turi dalintis iš ${CREDIT_STEP}.`;
  return null;
}
