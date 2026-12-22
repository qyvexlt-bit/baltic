'use client';
import { useState } from 'react';
import { uploadImage } from '@/app/panel/admin/actions';

/** Kiekvieną nuotrauką sumažina ir įkelia atskirai, kad neviršytų užklausos dydžio. */
export function GalleryUpload({ name, label, value }: { name: string; label: string; value: string }) {
  const [list, setList] = useState<string[]>(() => { try { return JSON.parse(value || '[]'); } catch { return []; } });
  const [busy, setBusy] = useState(false);
  async function pick(files: File[]) {
    setBusy(true);
    try {
      for (const file of files.slice(0, 10 - list.length)) {
        const bmp = await createImageBitmap(file);
        const k = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
        const c = document.createElement('canvas');
        c.width = Math.round(bmp.width * k);
        c.height = Math.round(bmp.height * k);
        c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
        let data = c.toDataURL('image/webp', 0.8);
        if (!data.startsWith('data:image/webp')) data = c.toDataURL('image/jpeg', 0.8);
        const url = await uploadImage(data);
        if (url) setList((l) => [...l, url]);
      }
    } catch {
      alert('Nepavyko įkelti nuotraukos.');
    }
    setBusy(false);
  }
  return (
    <div className="fld">
      <span>{label}</span>
      <input type="hidden" name={name} value={JSON.stringify(list)} />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {list.map((u) => (
          <button type="button" key={u} title="Pašalinti" className="btn btn-ghost btn-sm" onClick={() => setList((l) => l.filter((x) => x !== u))}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="thumb" src={u} alt="" /> ✕
          </button>
        ))}
      </div>
      <input type="file" multiple disabled={busy} accept="image/png,image/jpeg,image/webp"
        onChange={(e) => { pick(Array.from(e.target.files ?? [])); e.target.value = ''; }} />
      {busy && <small>Įkeliama… palauk prieš išsaugodamas.</small>}
    </div>
  );
}
