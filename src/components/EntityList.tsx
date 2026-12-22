'use client';
import { useEffect, useState, useTransition } from 'react';
import { useFormState, useFormStatus } from 'react-dom';
import type { Field } from '@/lib/entities';
import { ask } from '@/lib/ask';
import { GalleryUpload } from '@/components/GalleryUpload';
import { ImageUpload } from '@/components/ImageUpload';
import { deleteEntity, saveEntity } from '@/app/panel/admin/actions';

export type Opts = Record<string, { value: string; label: string }[]>;
type Row = Record<string, any>;

function Input({ f, value, refOptions }: { f: Field; value: any; refOptions?: Opts }) {
  const v = value ?? f.def ?? '';
  const [val, setVal] = useState(String(v)); // valdomi laukai, kad po klaidos niekas neišsitrintų
  const [on, setOn] = useState(value === undefined ? !!f.def : !!Number(value));
  if (f.type === 'checkbox') {
    return <label className="chk"><input type="checkbox" name={f.name} checked={on} onChange={(e) => setOn(e.target.checked)} /> {f.label}</label>;
  }
  if (f.type === 'image') return <ImageUpload name={f.name} label={f.label} value={String(v)} />;
  if (f.type === 'gallery') return <GalleryUpload name={f.name} label={f.label} value={String(v)} />;
  const options = f.type === 'select' ? f.options : f.type === 'ref' ? refOptions?.[f.name] : undefined;
  const common = {
    name: f.name, required: f.required, className: 'input', value: val,
    onChange: (e: { target: { value: string } }) => setVal(e.target.value),
  };
  return (
    <label className="fld">
      <span>{f.label}{f.required && ' *'}</span>
      {f.type === 'textarea' ? (
        <textarea {...common} rows={4} maxLength={f.max} />
      ) : options ? (
        <select {...common}>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
      ) : (
        <input
          {...common}
          type={f.type === 'number' || f.type === 'decimal' || f.type === 'ref' ? 'number' : f.type === 'url' ? 'url' : 'text'}
          step={f.type === 'decimal' ? '0.01' : undefined}
          maxLength={f.max}
        />
      )}
      {f.help && <small>{f.help}</small>}
    </label>
  );
}

/** Kol siunčiama, mygtukas išjungtas – dvigubas paspaudimas nesukuria dviejų įrašų. */
export function Submit({ children, className = 'btn btn-primary btn-sm', disabled }: { children: React.ReactNode; className?: string; disabled?: boolean }) {
  const { pending } = useFormStatus();
  return <button className={className} type="submit" disabled={pending || disabled}>{pending ? 'Vykdoma…' : children}</button>;
}

function EntityForm({ entityKey, fields, row, initial, refOptions, onAdded, onSubmit }: {
  entityKey: string; fields: Field[]; row?: Row; initial?: Row; refOptions?: Opts; onAdded?: (message: string) => void; onSubmit?: () => void;
}) {
  const [state, action] = useFormState(saveEntity, null);
  const values = row ?? initial;

  useEffect(() => {
    if (state?.ok && !row) onAdded?.(state.message);
  }, [state?.at]); // eslint-disable-line react-hooks/exhaustive-deps

  const boxes = fields.filter((f) => f.type === 'checkbox');
  const rest = fields.filter((f) => f.type !== 'checkbox');
  return (
    <form
      className="ent-form"
      action={(fd) => {
        // kitai naujai prekei paliekam tą pačią kategoriją ir tipą
        if (!row) lastChoice[entityKey] = Object.fromEntries(['category_id', 'type'].filter((k) => fd.has(k)).map((k) => [k, fd.get(k)]));
        onSubmit?.();
        action(fd);
      }}
    >
      <input type="hidden" name="entity" value={entityKey} />
      {row && <input type="hidden" name="id" value={row.id} />}
      <div className="ent-grid">
        {rest.map((f) => <Input key={`${f.name}:${values?.[f.name] ?? ''}`} f={f} value={values?.[f.name]} refOptions={refOptions} />)}
      </div>
      <div className="ent-boxes">{boxes.map((f) => <Input key={`${f.name}:${values?.[f.name] ?? ''}`} f={f} value={values?.[f.name]} />)}</div>
      <Submit>{row ? 'Išsaugoti' : 'Pridėti'}</Submit>
      {state && (row || !state.ok) && <div className={`alert sm ${state.ok ? 'ok' : 'bad'}`} role="status">{state.message}</div>}
    </form>
  );
}

const lastChoice: Record<string, Row> = {};

function Item({ entityKey, fields, row, summary, refOptions, onCopy }: {
  entityKey: string; fields: Field[]; row: Row; summary: string; refOptions?: Opts; onCopy: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [state, remove] = useFormState(deleteEntity, null);
  const [deleting, start] = useTransition();
  const del = async () => {
    if (!(await ask(`Ištrinti „${summary}“?`))) return;
    const fd = new FormData();
    fd.set('entity', entityKey);
    fd.set('id', String(row.id));
    start(() => remove(fd));
  };
  return (
    <details className="ent-row card" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>
        {row.image_url && /* eslint-disable-next-line @next/next/no-img-element */ <img className="thumb" src={row.image_url} alt="" loading="lazy" />}
        <b>{summary}</b>
        <span className="edit">Redaguoti</span>
        {'enabled' in row && !Number(row.enabled) && <span className="badge">Paslėpta</span>}
        {'popular' in row && !!Number(row.popular) && <span className="badge green">Populiariausias</span>}
      </summary>
      {open && (
        <>
          <EntityForm entityKey={entityKey} fields={fields} row={row} refOptions={refOptions} />
          <div className="ent-del">
            <button type="button" className="btn btn-ghost btn-sm" onClick={onCopy}>Kopijuoti</button>
            <button type="button" className="btn btn-danger btn-sm" disabled={deleting} onClick={del}>Ištrinti</button>
          </div>
          {state && !state.ok && <div className="alert sm bad ent-msg" role="alert">{state.message}</div>}
        </>
      )}
    </details>
  );
}

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function EntityList({ entityKey, title, fields, items, refOptions }: {
  entityKey: string; title: string; fields: Field[]; items: { row: Row; summary: string }[]; refOptions?: Opts;
}) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState<Row | undefined>();
  const [formNo, setFormNo] = useState(0); // naujas numeris = išvalyta forma
  const [added, setAdded] = useState('');
  const cats = refOptions?.category_id;

  const list = items.filter(({ row, summary }) =>
    (!cat || String(row.category_id) === cat) && norm(`${summary} ${row.model ?? ''}`).includes(norm(q.trim())));

  const openNew = (values?: Row) => {
    setDraft(values ?? lastChoice[entityKey]);
    setFormNo((n) => n + 1);
    setAdding(true);
    setAdded('');
  };

  return (
    <div className="ent">
      <div className="ent-new card" id={`new-${entityKey}`}>
        <button type="button" className="ent-toggle" aria-expanded={adding} onClick={() => (adding ? setAdding(false) : openNew())}>
          {adding ? '−' : '+'} Pridėti naują: {title.toLowerCase()}
        </button>
        {adding && (
          <EntityForm
            key={formNo} entityKey={entityKey} fields={fields} initial={draft} refOptions={refOptions}
            onSubmit={() => setAdded('')}
            onAdded={(message) => { openNew(); setAdded(message); }}
          />
        )}
        {adding && added && <div className="alert sm ok ent-msg" role="status">{added}</div>}
      </div>

      {items.length > 5 && (
        <div className="filters">
          <input className="input grow" type="search" placeholder="Ieškoti sąraše…" aria-label="Ieškoti sąraše" value={q} onChange={(e) => setQ(e.target.value)} />
          {cats && (
            <select className="input" aria-label="Kategorija" value={cat} onChange={(e) => setCat(e.target.value)}>
              <option value="">Visos kategorijos</option>
              {cats.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          )}
          <span className="muted small">{list.length} / {items.length}</span>
        </div>
      )}

      {list.map(({ row, summary }) => (
        <Item
          key={row.id} entityKey={entityKey} fields={fields} row={row} summary={summary} refOptions={refOptions}
          onCopy={() => {
            const { id, sold, images, ...copy } = row;
            openNew({ ...copy, ...(images ? { images } : {}), ...(entityKey === 'categories' ? { name: `${row.name} (kopija)`, slug: '' } : {}) });
            document.getElementById(`new-${entityKey}`)?.scrollIntoView({ behavior: 'smooth' });
          }}
        />
      ))}
      {items.length === 0 && <p className="muted">Dar nėra įrašų.</p>}
      {items.length > 0 && list.length === 0 && <p className="muted">Nieko nerasta.</p>}
    </div>
  );
}
