'use client';
import { usePathname, useRouter } from 'next/navigation';

/** Kai nėra personažo duomenų. Admin ir anketų puslapiai veikia ir be jų. */
export function NoDataGate({ hasData, children }: { hasData: boolean; children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  if (hasData || path.startsWith('/panel/admin') || path.startsWith('/panel/anketos')) return <>{children}</>;
  return (
    <div className="card empty">
      <h3>Duomenys neužsikrovė</h3>
      <p className="muted">Neradome tavo FiveM paskyros. Įsijunk Discord programą, prisijunk į serverį, susikurk personažą ir bandyk dar kartą.</p>
      <p className="muted small">Jei nepadeda, kreipkis į administraciją.</p>
      <button className="btn btn-primary" onClick={() => router.refresh()}>Bandyti dar kartą</button>
    </div>
  );
}
