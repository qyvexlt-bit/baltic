/** Kelių prekių importo eilučių skaitymas. Naudojamas peržiūrai naršyklėje ir tikrinimui serveryje. */
export const IMPORT_MAX = 300;

export interface ImportRow { line: number; name: string; price: number; model: string | null; image: string | null; error: string | null }

export function parseImport(text: string, type: 'vehicle' | 'manual'): ImportRow[] {
  const rows: ImportRow[] = [];
  const seen = new Set<string>();
  text.split(/\r?\n/).forEach((raw, i) => {
    if (!raw.trim()) return;
    // skirtukas: tab (nukopijuota iš Excel / Google Sheets) arba kabliataškis
    const parts = raw.split(raw.includes('\t') ? '\t' : ';').map((s) => s.trim().replace(/^"(.*)"$/, '$1'));
    const [name = '', priceText = ''] = parts;
    // vehicle: pavadinimas; kaina; modelis; nuotrauka   |   manual: pavadinimas; kaina; nuotrauka
    const model = type === 'vehicle' ? parts[2] || null : null;
    const image = parts[type === 'vehicle' ? 3 : 2] || null;
    if (!rows.length && /^(pavadinimas|name)$/i.test(name)) return; // antraštės eilutė
    const price = /^\d+$/.test(priceText.replace(/\s/g, '')) ? Number(priceText.replace(/\s/g, '')) : NaN;
    let error: string | null = null;
    if (!name) error = 'Trūksta pavadinimo';
    else if (name.length > 100) error = 'Pavadinimas per ilgas';
    else if (!priceText) error = 'Trūksta kainos';
    else if (!Number.isInteger(price) || price > 10_000_000) error = 'Kaina turi būti sveikas skaičius';
    else if (type === 'vehicle' && !model) error = 'Trūksta modelio';
    else if (model && !/^[A-Za-z0-9_]{1,60}$/.test(model)) error = 'Neteisingas modelio pavadinimas';
    else if (image && !/^https:\/\/\S{1,490}$/.test(image)) error = 'Nuotraukos nuoroda turi prasidėti https://';
    const key = (model ?? name).toLowerCase();
    if (!error && seen.has(key)) error = 'Kartojasi sąraše';
    seen.add(key);
    rows.push({ line: i + 1, name, price, model, image, error });
  });
  return rows;
}
