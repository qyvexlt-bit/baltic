'use client';
import { useState } from 'react';
import { saveLook } from '@/app/panel/anketos/actions';
import { lookStyle, type Look } from '@/lib/look';
import { ImageUpload } from '@/components/ImageUpload';

export function LookEditor({ initial }: { initial: Look }) {
  const [v, setV] = useState(initial);
  const set = (p: Partial<Look>) => setV((o) => ({ ...o, ...p }));
  return (
    <>
      <div className={`card pad an-view ${v.layout}`} style={lookStyle(v.accent)} aria-label="Peržiūra">
        <h1>{v.title}</h1>
        <p className="muted an-wrap">{v.intro}</p>
        <div className="an-grid">
          {['Pirma pozicija', 'Antra pozicija'].map((n) => (
            <div key={n} className="card an-card">
              {v.images && <img src="/anketos/banner.jpg" alt="" />}
              <div className="an-body"><h3>{n}</h3><span className="btn btn-primary btn-sm">{v.button}</span></div>
            </div>
          ))}
        </div>
      </div>
      <form action={saveLook} className="card pad an-form">
        <label className="fld"><span>Puslapio antraštė</span><input className="input" name="title" maxLength={60} value={v.title} onChange={(e) => set({ title: e.target.value })} /></label>
        <label className="fld"><span>Įžanginis tekstas ar taisyklės</span><textarea className="input" name="intro" maxLength={500} value={v.intro} onChange={(e) => set({ intro: e.target.value })} /></label>
        <label className="fld"><span>Mygtuko tekstas</span><input className="input" name="button" maxLength={30} value={v.button} onChange={(e) => set({ button: e.target.value })} /></label>
        <label className="fld"><span>Spalva</span><input type="color" name="accent" value={v.accent} onChange={(e) => set({ accent: e.target.value })} /></label>
        <label className="fld"><span>Išdėstymas</span>
          <select className="input" name="layout" value={v.layout} onChange={(e) => set({ layout: e.target.value as Look['layout'] })}>
            <option value="grid">Kortelės greta</option><option value="list">Sąrašas</option>
          </select>
        </label>
        <label className="an-check"><input type="checkbox" name="images" checked={v.images} onChange={(e) => set({ images: e.target.checked })} /> Rodyti anketų nuotraukas</label>
        <ImageUpload name="header" label="Viršelio nuotrauka (neprivaloma)" value={initial.header} />
        <button className="btn btn-primary">Išsaugoti išvaizdą</button>
      </form>
    </>
  );
}
