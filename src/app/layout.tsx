import type { Metadata } from 'next';
import './globals.css';

const home = 'https://bhoomik-codes.github.io/portfolio-website/';

export const metadata: Metadata = {
  metadataBase: new URL(home),
  title: 'Bixpurr’s Overworld | Bhoomik Sevta',
  description: 'Explore Bhoomik Sevta’s playable voxel portfolio, covering local AI, computer vision, and policy controls for AI agents.',
  authors: [{ name: 'Bhoomik Sevta' }],
  alternates: { canonical: home },
  openGraph: { title: 'Bixpurr’s Overworld | Bhoomik Sevta', description: 'Software engineering and applied AI. Explore the projects, prototypes, and tools I build.', url: home, siteName: 'Bhoomik Sevta', type: 'website' },
  icons: { icon: '/portfolio-website/mark.svg' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
