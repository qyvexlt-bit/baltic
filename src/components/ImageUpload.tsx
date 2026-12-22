'use client';
import { useState } from 'react';

/** Pasirinktą nuotrauką sumažina naršyklėje ir perduoda formai. */
export function ImageUpload({ name, label, value }: { name: string; label: string; value: string }) {
  const [src, setSrc] = useState(value);
  async function pick(file?: File) {
    if (!file) return;
    try {
      const bmp = await createImageBitmap(file);
      const k = Math.min(1, 900 / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas');
      c.width = Math.round(bmp.width * k);
      c.height = Math.round(bmp.height * k);
      c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
      setSrc(c.toDataURL('image/webp', 0.82));
    } catch {
      alert('Nepavyko nuskaityti nuotraukos. Rinkis PNG, JPG arba WEBP.');
    }
  }
  return (
    <div className="fld">
      <span>{label}</span>
      <input type="hidden" name={name} value={src} />
      <label className="upl">
        {src ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={src} alt="" /> : <b>Paspausk ir įkelk nuotrauką</b>}
        <input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => pick(e.target.files?.[0])} />
      </label>
      {src && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSrc('')}>Pašalinti nuotrauką</button>}
    </div>
  );
}
