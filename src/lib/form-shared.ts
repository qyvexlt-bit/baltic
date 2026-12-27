export type Question = { text: string; type: 'long' | 'short' | 'choice'; min: number; options: string[] };
export const STATUS: Record<string, [string, string]> = { pending: ['warn', 'Laukiama'], accepted: ['ok', 'Priimta'], rejected: ['bad', 'Atmesta'] };

/** Seni klausimai saugomi po vieną eilutėje, nauji – JSON masyvu. */
export function parseQuestions(raw: string): Question[] {
  if (raw.trim().startsWith('[')) {
    try {
      return (JSON.parse(raw) as Partial<Question>[]).filter((q) => q?.text?.trim()).slice(0, 15).map((q) => {
        const options = (q.options || []).map((o) => String(o).trim()).filter(Boolean).slice(0, 8);
        const type = q.type === 'short' ? 'short' : q.type === 'choice' && options.length > 1 ? 'choice' : 'long';
        return { text: String(q.text).trim().slice(0, 200), type, min: type === 'long' ? Math.max(0, Math.min(500, Number(q.min) || 0)) : 0, options };
      });
    } catch {}
  }
  return raw.split('\n').map((t) => t.trim()).filter(Boolean).map((text) => ({ text, type: 'long', min: 0, options: [] }));
}

export const when = (unix: number | string | null) =>
  unix ? new Intl.DateTimeFormat('lt-LT', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Vilnius' }).format(Number(unix) * 1000) : '';
