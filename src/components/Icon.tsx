import { CartArt, CreditArt } from './Art';
const P: Record<string, string> = {'adduser': 'M12 11a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 3.500-7 8-7s8 3 8 7', 'moreinfo': 'M4 6h16M4 12h16M4 18h16', 'team': 'M3 11l9-8 9 8v10h-6v-6H9v6H3z', 'rank': 'M5 21V10M12 21V3M19 21v-7', 'import': 'M3 17v-5l3-6h12l3 6v5H3zM3 12h18M7 17v3M17 17v3', 'ticket': 'M3 4h2l3 12h11l2-8H6M9 20h.01M18 20h.01', 'vip': 'M3 7l4 5 5-7 5 7 4-5-2 12H5z', 'compensation': 'M3 6h16v14H3zM15 13h6', 'claim': 'M5 3h14v18l-3-2-4 2-4-2-3 2zM9 8h6M9 12h6', 'staff': 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z', 'success': 'M4 12l5 5L20 6', 'addstaff': 'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21c0-4 3-7 7-7s7 3 7 7M19 8v6M16 11h6', 'report': 'M4 5h16v14H4zM8 9h8M8 13h8', 'lock': 'M5 11h14v10H5zM8 11V7a4 4 0 018 0v4', 'help': 'M12 21a9 9 0 100-18 9 9 0 000 18zM9.5 9.5a2.5 2.5 0 015 0c0 1.7-2.5 2-2.5 3.5M12 17h.01', 'support': 'M3 9l9-5 9 5zM5 9v9M10 9v9M14 9v9M19 9v9M3 21h18', 'warn': 'M12 3l10 18H2zM12 10v5M12 18h.01'};

export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  if (name === 'credits') return <CreditArt size={Math.round(size * 1.3)} />;
  if (name === 'cart') return <CartArt size={Math.round(size * 1.3)} />;
  return (
    <svg className="ico" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={P[name] ?? 'M4 4h16v16H4z'} />
    </svg>
  );
}
