import { query } from '@/lib/db';
import type { Entity, Field } from '@/lib/entities';
import { GalleryUpload } from '@/components/GalleryUpload';
import { ImageUpload } from '@/components/ImageUpload';
import { deleteEntity, saveEntity } from '@/app/panel/admin/actions';

type Opts = Record<string, { value: string; label: string }[]>;

function Input({ f, value, refOptions }: { f: Field; value: any; refOptions?: Opts }) {
  const v = value ?? f.def ?? '';
  if (f.type === 'checkbox') {
    return (
      <label className="chk">
        <input type="checkbox" name={f.name} defaultChecked={value === undefined ? !!f.def : !!Number(value)} /> {f.label}
      </label>
    );
  }
  if (f.type === 'image') return <ImageUpload name={f.name} label={f.label} value={String(v)} />;
  if (f.type === 'gallery') return <GalleryUpload name={f.name} label={f.label} value={String(v)} />;
  const common = { name: f.name, required: f.required, className: 'input' } as const;
  return (
    <label className="fld">
      <span>{f.label}</span>
      {f.type === 'textarea' ? (
        <textarea {...common} rows={4} defaultValue={String(v)} maxLength={f.max} />
      ) : f.type === 'select' ? (
        <select {...common} defaultValue={String(v)}>
          {f.options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      ) : f.type === 'ref' && refOptions?.[f.name] ? (
        <select {...common} defaultValue={String(v)}>
          {refOptions[f.name].map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      ) : (
        <input
          {...common}
          type={f.type === 'number' || f.type === 'decimal' || f.type === 'ref' ? 'number' : f.type === 'url' ? 'url' : 'text'}
          step={f.type === 'decimal' ? '0.01' : undefined}
          defaultValue={String(v)}
          maxLength={f.max}
        />
      )}
      {f.help && <small>{f.help}</small>}
    </label>
  );
}

function EntityForm({ entity, row, refOptions }: { entity: Entity; row?: Record<string, any>; refOptions?: Opts }) {
  const boxes = entity.fields.filter((f) => f.type === 'checkbox');
  const rest = entity.fields.filter((f) => f.type !== 'checkbox');
  return (
    <form action={saveEntity} className="ent-form">
      <input type="hidden" name="entity" value={entity.key} />
      {row && <input type="hidden" name="id" value={row.id} />}
      <div className="ent-grid">
        {rest.map((f) => <Input key={f.name} f={f} value={row?.[f.name]} refOptions={refOptions} />)}
      </div>
      <div className="ent-boxes">{boxes.map((f) => <Input key={f.name} f={f} value={row?.[f.name]} />)}</div>
      <button className="btn btn-primary btn-sm" type="submit">{row ? 'Išsaugoti' : 'Pridėti'}</button>
    </form>
  );
}

export async function EntityAdmin({ entity, refOptions, where }: { entity: Entity; refOptions?: Opts; where?: string }) {
  const rows = await query<Record<string, any>>(`SELECT * FROM \`${entity.table}\` ${where ?? ''} ORDER BY ${entity.orderBy}`);
  return (
    <div className="ent">
      <details className="ent-new card">
        <summary>+ Pridėti naują: {entity.title.toLowerCase()}</summary>
        <EntityForm entity={entity} refOptions={refOptions} />
      </details>
      {rows.map((r) => (
        <details className="ent-row card" key={r.id}>
          <summary>
            {r.image_url && /* eslint-disable-next-line @next/next/no-img-element */ <img className="thumb" src={r.image_url} alt="" />}
            <b>{entity.summary(r)}</b>
            <span className="edit">Redaguoti</span>
            {'enabled' in r && !Number(r.enabled) && <span className="badge">Paslėpta</span>}
            {'popular' in r && !!Number(r.popular) && <span className="badge green">Populiariausias</span>}
          </summary>
          <EntityForm entity={entity} row={r} refOptions={refOptions} />
          <form action={deleteEntity} className="ent-del">
            <input type="hidden" name="entity" value={entity.key} />
            <input type="hidden" name="id" value={r.id} />
            <button className="btn btn-danger btn-sm" type="submit">Ištrinti</button>
          </form>
        </details>
      ))}
      {rows.length === 0 && <p className="muted">Dar nėra įrašų.</p>}
    </div>
  );
}
