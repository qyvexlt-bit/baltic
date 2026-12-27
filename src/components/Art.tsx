/* Savi BalticRP ženklai: kreditų kristalas ir krepšys */
export function CreditArt({ size = 20 }: { size?: number }) {
  return (
    <svg className="ico art" width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path d="M12 1.5 21 7v10l-9 5.500L3 17V7z" fill="#16a34a" />
      <path d="M12 1.5 21 7l-9 4-9-4z" fill="#86efac" />
      <path d="M12 11v11.500L3 17V7z" fill="#22c55e" />
      <path d="m12 7.5 3.6 4.7L12 17.5l-3.6-5.3z" fill="#fde68a" />
      <path d="M12 7.5v10l-3.6-5.3z" fill="#fbbf24" />
    </svg>
  );
}

export function CartArt({ size = 20 }: { size?: number }) {
  return (
    <svg className="ico art" width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path d="M8 9V7a4 4 0 0 1 8 0v2" fill="none" stroke="#86efac" strokeWidth="2" strokeLinecap="round" />
      <path d="M3.5 8.5h17L19 20a2.500 2.500 0 0 1-2.500 2h-9A2.500 2.500 0 0 1 5 20z" fill="#22c55e" />
      <path d="M3.5 8.500h17l-.4 3H3.900z" fill="#16a34a" />
      <path d="m12.800 12-3.300 4.300h2.300l-.8 3.500 3.500-4.600h-2.300z" fill="#fde68a" />
    </svg>
  );
}
