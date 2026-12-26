'use client';

export default function PanelError({ reset }: { reset: () => void }) {
  return (
    <div className="card empty">
      <h3>Duomenys neužsikrovė</h3>
      <p className="muted">Nepavyko pasiekti serverio duomenų. Bandyk dar kartą po kelių sekundžių.</p>
      <button className="btn btn-primary" onClick={reset}>Bandyti dar kartą</button>
    </div>
  );
}
