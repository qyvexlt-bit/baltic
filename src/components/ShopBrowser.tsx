'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AddToCart } from '@/components/cart';
import { CarImg } from '@/components/CarImg';
import { Emoji } from '@/components/Emoji';
import type { Category, Product } from '@/lib/shop';

const PAGE = 24;
const SORTS = [
  ['def', 'Numatytoji tvarka'], ['asc', 'Pigiausi viršuje'], ['desc', 'Brangiausi viršuje'],
  ['top', 'Perkamiausi'], ['new', 'Naujausi'], ['name', 'Pagal pavadinimą'],
] as const;

/** Paieška nepaiso didžiųjų raidžių ir lietuviškų ženklų: „masina“ randa „Mašina“. */
const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function gallery(p: Product): string[] {
  let extra: string[] = [];
  try { extra = JSON.parse(p.images || '[]'); } catch {}
  return Array.from(new Set([p.image_url, ...extra].filter(Boolean) as string[]));
}

/** Filtrai ir atidaryta prekė laikomi adrese, todėl veikia „atgal“ ir nuorodą galima persiųsti. */
function setParams(changes: Record<string, string>, push = false) {
  const q = new URLSearchParams(window.location.search);
  for (const [k, v] of Object.entries(changes)) v ? q.set(k, v) : q.delete(k);
  const url = window.location.pathname + (q.size ? `?${q}` : '');
  window.history[push ? 'pushState' : 'replaceState'](null, '', url);
}

function Media({ p }: { p: Product }) {
  const pics = gallery(p);
  const [i, setI] = useState(0);
  const url = p.video_url || '';
  const yt = /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([\w-]{11})/.exec(url)?.[1];
  const full = { width: '100%', borderRadius: 10 };
  return (
    <>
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

function Details({ p, category, onClose, onPrev, onNext }: {
  p: Product; category?: string; onClose: () => void; onPrev?: () => void; onNext?: () => void;
}) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') onPrev?.();
      if (e.key === 'ArrowRight') onNext?.();
    };
    window.addEventListener('keydown', key);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', key); document.body.style.overflow = ''; };
  }, [onClose, onPrev, onNext]);

  return (
    <div className="modal" onClick={onClose}>
      <div className="card modal-box" role="dialog" aria-modal="true" aria-label={p.name} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div><small>{category}</small><h3>{p.name}</h3></div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Uždaryti">✕</button>
        </div>
        <Media key={p.id} p={p} />
        {p.description && <p className="muted small" style={{ whiteSpace: 'pre-line' }}>{p.description}</p>}
        <div className="prow"><span>{p.price} kr.</span><AddToCart key={p.id} id={p.id} /></div>
        <div className="modal-nav">
          <button type="button" className="btn btn-ghost btn-sm" disabled={!onPrev} onClick={onPrev}>← Ankstesnė</button>
          <button type="button" className="btn btn-ghost btn-sm" disabled={!onNext} onClick={onNext}>Kita →</button>
        </div>
      </div>
    </div>
  );
}

export function ShopBrowser({ products, categories, credits }: { products: Product[]; categories: Category[]; credits: number }) {
  const params = useSearchParams();
  const q = params.get('q') ?? '';
  const slug = params.get('cat') ?? '';
  const sort = params.get('sort') ?? 'def';
  const min = params.get('min') ?? '';
  const max = params.get('max') ?? '';
  const afford = params.get('afford') === '1';
  const openId = Number(params.get('p')) || 0;

  const [limit, setLimit] = useState(PAGE);
  const searchRef = useRef<HTMLInputElement>(null);
  const pushed = useRef(false);
  const cat = categories.find((c) => c.slug === slug);
  const catName = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);

  useEffect(() => setLimit(PAGE), [q, slug, sort, min, max, afford]);

  // „/“ perkelia į paiešką
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key !== '/' || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      e.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  // visi filtrai, išskyrus kategoriją (kad prie kategorijų matytųsi, kiek kiekvienoje rasta)
  const matched = useMemo(() => {
    const words = norm(q).split(/\s+/).filter(Boolean);
    return products.filter((p) => {
      if (min && p.price < Number(min)) return false;
      if (max && p.price > Number(max)) return false;
      if (afford && p.price > credits) return false;
      const text = norm(`${p.name} ${p.model ?? ''} ${p.description ?? ''} ${catName.get(p.category_id) ?? ''}`);
      return words.every((w) => text.includes(w));
    });
  }, [products, q, min, max, afford, credits, catName]);

  const list = useMemo(() => {
    const out = cat ? matched.filter((p) => p.category_id === cat.id) : [...matched];
    const needle = norm(q.trim());
    const rank = (p: Product) => { const n = norm(p.name); return n.startsWith(needle) ? 0 : n.includes(needle) ? 1 : 2; };
    if (sort === 'asc') out.sort((a, b) => a.price - b.price);
    else if (sort === 'desc') out.sort((a, b) => b.price - a.price);
    else if (sort === 'top') out.sort((a, b) => b.sold - a.sold);
    else if (sort === 'new') out.sort((a, b) => b.id - a.id);
    else if (sort === 'name') out.sort((a, b) => a.name.localeCompare(b.name, 'lt'));
    else if (needle) out.sort((a, b) => rank(a) - rank(b)); // ieškant: pirma tie, kurių pavadinimas atitinka
    return out;
  }, [matched, cat, sort, q]);

  const filtered = !!(q || min || max || afford);
  const top = useMemo(() => products.filter((p) => p.sold > 0).sort((a, b) => b.sold - a.sold).slice(0, 10), [products]);

  // atidaryta prekė
  const current = openId ? products.find((p) => p.id === openId) : undefined;
  const at = current ? list.findIndex((p) => p.id === current.id) : -1;
  const open = (id: number) => { pushed.current = true; setParams({ p: String(id) }, true); };
  const close = () => {
    if (pushed.current) { pushed.current = false; window.history.back(); }
    else setParams({ p: '' });
  };
  const go = (i: number) => (at >= 0 && list[i] ? () => setParams({ p: String(list[i].id) }) : undefined);

  const reset = () => setParams({ q: '', min: '', max: '', afford: '', sort: '' });

  const card = (p: Product) => {
    const pic = gallery(p)[0];
    return (
      <div className="card pcard big" key={p.id}>
        <button type="button" className="popen" onClick={() => open(p.id)}>
          <span className="pimg">
            {pic ? <CarImg src={pic} alt="" fallback={<Emoji name="ticket" size={40} />} /> : <Emoji name="ticket" size={40} />}
            {p.sold > 0 && <span className="sold">Pirkta {p.sold}×</span>}
          </span>
          <b>{p.name}</b>
          {!cat && <small>{catName.get(p.category_id)}</small>}
        </button>
        <div className="prow"><span>{p.price} kr.</span><AddToCart id={p.id} /></div>
      </div>
    );
  };

  return (
    <>
      <div className="shopbar">
        <div className="search">
          <input
            ref={searchRef} className="input" type="search" aria-label="Ieškoti prekės"
            placeholder="Ieškoti prekės, modelio ar kategorijos…  ( / )"
            value={q} onChange={(e) => setParams({ q: e.target.value, p: '' })}
            onKeyDown={(e) => { if (e.key === 'Escape') setParams({ q: '' }); }}
          />
        </div>
        <nav className="chips scroll" aria-label="Kategorijos">
          <button type="button" className={`fchip ${!cat ? 'on' : ''}`} onClick={() => setParams({ cat: '' }, true)}>
            Visos <i>{matched.length}</i>
          </button>
          {categories.map((c) => (
            <button type="button" key={c.id} className={`fchip ${cat?.id === c.id ? 'on' : ''}`} onClick={() => setParams({ cat: c.slug }, true)}>
              {c.name} <i>{matched.filter((p) => p.category_id === c.id).length}</i>
            </button>
          ))}
          <Link href="/panel/vip" className="fchip">VIP planai ↗</Link>
        </nav>
      </div>

      <div className="filters">
        <input className="input num" type="number" min={0} placeholder="Kaina nuo" aria-label="Kaina nuo" value={min} onChange={(e) => setParams({ min: e.target.value })} />
        <input className="input num" type="number" min={0} placeholder="Kaina iki" aria-label="Kaina iki" value={max} onChange={(e) => setParams({ max: e.target.value })} />
        <select className="input" aria-label="Rikiavimas" value={sort} onChange={(e) => setParams({ sort: e.target.value === 'def' ? '' : e.target.value })}>
          {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <label className="chk"><input type="checkbox" checked={afford} onChange={(e) => setParams({ afford: e.target.checked ? '1' : '' })} /> Kiek įperku</label>
        {filtered && <button type="button" className="linkbtn" onClick={reset}>Išvalyti filtrus</button>}
        <span className="muted small count" aria-live="polite">Rasta: {list.length}</span>
      </div>

      {cat?.description && <p className="muted">{cat.description}</p>}

      {list.length === 0 ? (
        <div className="card empty">
          <h3>Nieko nerasta</h3>
          <p className="muted">{cat && matched.length > 0 ? `Šioje kategorijoje nėra, bet kitose rasta: ${matched.length}.` : 'Pabandyk kitą žodį arba išvalyk filtrus.'}</p>
          <div className="chips">
            {cat && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setParams({ cat: '' }, true)}>Rodyti visas kategorijas</button>}
            {filtered && <button type="button" className="btn btn-ghost btn-sm" onClick={reset}>Išvalyti filtrus</button>}
          </div>
        </div>
      ) : (
        <div className="pgrid">{list.slice(0, limit).map(card)}</div>
      )}
      {list.length > limit && (
        <button type="button" className="btn btn-ghost" onClick={() => setLimit(limit + PAGE)}>Rodyti daugiau ({list.length - limit})</button>
      )}

      {!cat && !filtered && top.length > 0 && (
        <div className="card pad2">
          <h4>Perkamiausi</h4>
          <div className="hscroll">{top.map(card)}</div>
        </div>
      )}

      {current && <Details p={current} category={catName.get(current.category_id)} onClose={close} onPrev={go(at - 1)} onNext={go(at + 1)} />}
    </>
  );
}
