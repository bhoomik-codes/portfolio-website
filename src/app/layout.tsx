import type { Metadata } from 'next';
import './globals.css';

const home = 'https://bhoomik-codes.github.io/portfolio-website/';

export const metadata: Metadata = {
  metadataBase: new URL(home),
  title: 'Bhoomik Sevta | Software Engineer & AI/ML Developer',
  description: 'Selected work by Bhoomik Sevta: shipped Android and web apps, privacy-minded computer vision, and policy controls for AI agents.',
  authors: [{ name: 'Bhoomik Sevta' }],
  alternates: { canonical: home },
  openGraph: { title: 'Bhoomik Sevta | Selected Work', description: 'Software engineering, mobile apps, and applied AI. Explore the projects, prototypes, and tools I build.', url: home, siteName: 'Bhoomik Sevta', type: 'website' },
  icons: { icon: '/portfolio-website/mark.svg' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
