'use client';
import { useState } from 'react';

/** Skirtukai vienam puslapiui: visas turinys lieka, rodoma tik pasirinkta dalis. */
export function PanelTabs({ initial, tabs }: { initial: string; tabs: { id: string; label: string; content: React.ReactNode }[] }) {
  const [on, setOn] = useState(initial);
  return (
    <>
      <div className="chips" role="tablist">
        {tabs.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={on === t.id} className={`fchip ${on === t.id ? 'on' : ''}`} onClick={() => setOn(t.id)}>{t.label}</button>
        ))}
      </div>
      {tabs.map((t) => <div key={t.id} role="tabpanel" hidden={on !== t.id} className="tabpane">{t.content}</div>)}
    </>
  );
}
