import './globals.css';
import type { Metadata } from 'next';
import { Nav } from '@/components/Nav';

export const metadata: Metadata = {
  title: 'BalticRP.lt | Žaidėjo portalas',
  description: 'Baltic Roleplay žaidėjo portalas: personažai, garažas ir informacija vienoje vietoje.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="lt">
      <body>
        <div className="bg-fx" aria-hidden />
        <Nav />
        <main>{children}</main>
        <footer className="footer">
          <div className="container">© {new Date().getFullYear()} BalticRP.lt • Baltic Roleplay</div>
        </footer>
      </body>
    </html>
  );
}
