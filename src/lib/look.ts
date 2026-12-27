export type Look = { title: string; intro: string; header: string; accent: string; layout: 'grid' | 'list'; images: boolean; button: string };
export const LOOK: Look = { title: 'Anketos', intro: 'Pasirink poziciją ir užpildyk anketą.', header: '', accent: '#16a34a', layout: 'grid', images: true, button: 'Pildyti anketą' };

/** Akcento spalva ir ant jos įskaitomas teksto atspalvis. */
export function lookStyle(accent: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(accent.slice(i, i + 2), 16));
  const ink = r * 0.299 + g * 0.587 + b * 0.114 > 150 ? '#000' : '#fff';
  return { '--acc': accent, '--g': accent, '--acc-ink': ink } as React.CSSProperties;
}
