'use client';
import { useEffect, useState } from 'react';
import { useFormState } from 'react-dom';
import { importProducts } from '@/app/panel/admin/actions';
import { IMPORT_MAX, parseImport } from '@/lib/import';
import { Submit } from '@/components/EntityList';

export function BulkImport({ categories }: { categories: { id: number; name: string }[] }) {
  const [state, action] = useFormState(importProducts, null);
  const [cat, setCat] = useState(String(categories[0]?.id ?? ''));
  const [type, setType] = useState<'vehicle' | 'manual'>('vehicle');
  const [text, setText] = useState('');
  const rows = parseImport(text, type);
  const bad = rows.filter((r) => r.error).length;

  useEffect(() => { if (state?.ok) setText(''); }, [state?.at]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <details className="card ent-new">
      <summary>⇪ Įkelti daug prekių iš sąrašo</summary>
      <form action={action} className="ent-form">
        <div className="ent-grid">
          <label className="fld"><span>Kategorija</span>
            <select className="input" name="category_id" value={cat} onChange={(e) => setCat(e.target.value)}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className="fld"><span>Tipas</span>
            <select className="input" name="type" value={type} onChange={(e) => setType(e.target.value as 'vehicle' | 'manual')}>
              <option value="vehicle">Automobiliai</option>
              <option value="manual">Kitos prekės</option>
            </select>
          </label>
        </div>
        <label className="fld">
          <span>Sąrašas (viena prekė eilutėje)</span>
          <textarea
            className="input mono" name="list" rows={8} value={text} onChange={(e) => setText(e.target.value)}
            placeholder={type === 'vehicle' ? 'Sultan RS; 500; sultanrs\nAdder; 3000; adder' : 'Šarvai; 100\nVardo keitimas; 250'}
          />
          <small>
            {type === 'vehicle' ? 'Pavadinimas; kaina (kr.); modelis; nuotraukos nuoroda (neprivaloma).' : 'Pavadinimas; kaina (kr.); nuotraukos nuoroda (neprivaloma).'}
            {' '}Galima tiesiog įklijuoti stulpelius iš Excel ar Google Sheets.
          </small>
        </label>
        <input type="file" accept=".csv,.txt,.tsv" aria-label="Arba įkelk failą" onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f) setText(await f.text());
          e.target.value = '';
        }} />
        {rows.length > 0 && (
          <div className="tbl-wrap preview"><table className="tbl dense">
            <thead><tr><th>Eil.</th><th>Pavadinimas</th><th>Kaina</th>{type === 'vehicle' && <th>Modelis</th>}<th>Būsena</th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.line}><td>{r.line}</td><td>{r.name || '—'}</td><td>{Number.isNaN(r.price) ? '—' : `${r.price} kr.`}</td>
                {type === 'vehicle' && <td>{r.model || '—'}</td>}
                <td>{r.error ? <span className="badge bad">{r.error}</span> : <span className="badge ok">Tinka</span>}</td></tr>))}</tbody>
          </table></div>
        )}
        {rows.length > IMPORT_MAX && <p className="bad-t small">Daugiausiai {IMPORT_MAX} prekių vienu kartu.</p>}
        <Submit disabled={!rows.length || bad > 0 || rows.length > IMPORT_MAX}>
          {bad ? `Pataisyk klaidas (${bad})` : `Pridėti prekes (${rows.length})`}
        </Submit>
        {state && <div className={`alert sm ${state.ok ? 'ok' : 'bad'}`} role="status">{state.message}</div>}
      </form>
    </details>
  );
}
