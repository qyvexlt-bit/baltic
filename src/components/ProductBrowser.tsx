'use client';
import { useState } from 'react';
import { AddToCart } from '@/components/cart';
import { CarImg } from '@/components/CarImg';
import type { Product } from '@/lib/shop';

function gallery(p: Product): string[] {
  let extra: string[] = [];
  try { extra = JSON.parse(p.images || '[]'); } catch {}
  return Array.from(new Set([p.image_url, ...extra].filter(Boolean) as string[]));
}

function Media({ p }: { p: Product }) {
  const pics = gallery(p);
  const [i, setI] = useState(0);
  const url = p.video_url || '';
  const yt = /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([\w-]{11})/.exec(url)?.[1];
  const full = { width: '100%', borderRadius: 10 };
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {pics[i] && <CarImg src={pics[i]} alt={p.name} style={full} />}
      {pics.length > 1 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {pics.map((u, n) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={u} className="thumb" src={u} alt="" style={{ cursor: 'pointer', opacity: n === i ? 1 : 0.5 }} onClick={() => setI(n)} />
          ))}
        </div>
      )}
      {yt ? <iframe src={`https://www.youtube-nocookie.com/embed/${yt}`} title={p.name} allowFullScreen style={{ ...full, aspectRatio: '16/9', border: 0 }} />
        : url ? <video src={url} controls preload="metadata" style={full} /> : null}
    </>
  );
}

export function ProductBrowser({ products, categories }: { products: Product[]; categories?: { id: number; name: string }[] }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState(0);
  const [max, setMax] = useState('');
  const [sort, setSort] = useState('def');
  const [open, setOpen] = useState<number | null>(null);
  const list = products.filter((p) =>
    (!cat || p.category_id === cat) && (!max || p.price <= Number(max)) &&
    `${p.name} ${p.model ?? ''} ${p.description ?? ''}`.toLowerCase().includes(q.trim().toLowerCase()));
  if (sort === 'asc') list.sort((a, b) => a.price - b.price);
  if (sort === 'desc') list.sort((a, b) => b.price - a.price);
  if (sort === 'top') list.sort((a, b) => b.sold - a.sold);
  return (
    <>
      <div className="toolbar">
        <input className="input" placeholder="Ieškoti…" value={q} onChange={(e) => setQ(e.target.value)} />
        {categories && (
          <select className="input" value={cat} onChange={(e) => setCat(Number(e.target.value))}>
            <option value={0}>Visos kategorijos</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        )}
        <input className="input" type="number" min={0} placeholder="Kaina iki (kr.)" value={max} onChange={(e) => setMax(e.target.value)} />
        <select className="input" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="def">Numatytoji tvarka</option>
          <option value="asc">Pigiausi viršuje</option>
          <option value="desc">Brangiausi viršuje</option>
          <option value="top">Perkamiausi</option>
        </select>
      </div>
      {list.length === 0 && <p className="muted">Nieko nerasta.</p>}
      <div className="pgrid" style={{ alignItems: 'start' }}>
        {list.map((p) => (
          <div className="card pcard big" key={p.id}>
            {open === p.id ? (
              <>
                <Media p={p} />
                <b>{p.name}</b>
                {p.description && <small className="muted" style={{ whiteSpace: 'pre-line' }}>{p.description}</small>}
              </>
            ) : (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <div className="pimg">{gallery(p)[0] && <CarImg src={gallery(p)[0]} />}</div>
                <b>{p.name}</b>
              </>
            )}
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(open === p.id ? null : p.id)}>
              {open === p.id ? 'Suskleisti' : 'Plačiau'}
            </button>
            <div className="prow"><span>{p.price} kr.</span><AddToCart id={p.id} /></div>
          </div>
        ))}
      </div>
    </>
  );
}
