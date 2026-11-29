import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Geist } from 'next/font/google';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import './globals.css';

const geistSans = Geist({ variable: '--font-sans', subsets: ['latin'], display: 'swap' });

const DESCRIPTION =
  'AI-powered assistant helping families and communities navigate urban air pollution with personalized low-emission routines, indoor air quality hacks, and sustainable alternatives.';

export const metadata: Metadata = {
  title: 'Saans — Urban Air Quality Assistant',
  description: DESCRIPTION,
  keywords: ['air quality', 'AQI', 'pollution', 'smog', 'health', 'sustainability'],
  openGraph: {
    title: 'Saans — Urban Air Quality Assistant',
    description: DESCRIPTION,
    type: 'website',
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f8fafc' },
    { media: '(prefers-color-scheme: dark)', color: '#0b1120' },
  ],
  colorScheme: 'light dark',
};

/** Root layout: skip link, landmarks and fonts. */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={geistSans.variable}>
      <body className="min-h-screen bg-[var(--color-background)] text-[var(--color-foreground)] antialiased">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <SiteHeader />
        <main id="main-content" tabIndex={-1} className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
