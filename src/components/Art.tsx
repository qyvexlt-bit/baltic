/* BalticRP ženklai: krepšelis su ratais ir žetonas (kreditai). SVG, todėl spalvą paima iš teksto. */
export function CartArt({ size = 20, load = 0, className = '' }: { size?: number; load?: number; className?: string }) {
  return (
    <svg className={`ico art cart-ico ${className}`} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {/* dėžės krepšelyje */}
      {load > 0 && <rect className="box" x="8" y="3.500" width="5" height="4.500" rx="1" />}
      {load > 1 && <rect className="box" x="14" y="2" width="4.500" height="6" rx="1" />}
      <path d="M2 4h2.600l2.500 10.500a1.500 1.500 0 001.500 1.200h9a1.500 1.500 0 001.500-1.100L21 8H6" />
      {[9.5, 17.5].map((x) => (
        <g className="wheel" key={x}>
          <circle cx={x} cy="19.500" r="2" />
          <path d={`M${x} 18.200v2.600`} strokeWidth="1" />
        </g>
      ))}
    </svg>
  );
}

export function CreditArt({ size = 20 }: { size?: number }) {
  return (
    <svg className="ico art" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5.200" />
      <path d="M12 3v3.800M12 17.200V21M3 12h3.800M17.200 12H21M10.600 9.500v5h2a1.350 1.350 0 000-2.600 1.200 1.200 0 00-.3-2.400z" />
    </svg>
  );
}
