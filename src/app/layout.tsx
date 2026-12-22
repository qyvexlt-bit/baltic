import './globals.css';
import { GameBridge } from '@/components/GameBridge';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'BalticRP.lt | Panelis',
  description: 'Baltic Roleplay žaidėjo panelis: personažai, transportas, parduotuvė ir VIP.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="lt">
      <body>
        <div className="bg-fx" aria-hidden />
        {children}
        <GameBridge />
      </body>
    </html>
  );
}
