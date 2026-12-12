import type { Metadata } from 'next';
import './globals.css';

const home = 'https://bhoomik-codes.github.io/portfolio-website/';

export const metadata: Metadata = {
  metadataBase: new URL(home),
  title: 'BIXPURR: Folio Edition | Bhoomik Sevta',
  description: 'Load into BIXPURR: Folio Edition, a first-person browser game with three playable worlds and a software portfolio hidden in the builds.',
  authors: [{ name: 'Bhoomik Sevta' }],
  alternates: { canonical: home },
  openGraph: { title: 'BIXPURR: Folio Edition | Bhoomik Sevta', description: 'Software engineering and applied AI. Explore the projects, prototypes, and tools I build.', url: home, siteName: 'Bhoomik Sevta', type: 'website' },
  icons: { icon: '/portfolio-website/mark.svg' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
