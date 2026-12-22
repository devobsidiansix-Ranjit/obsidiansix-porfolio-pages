import type { Metadata } from 'next';
import './globals.css';
import LenisProvider from '@/components/common/lenis-provider';

export const metadata: Metadata = {
  title: 'Obsidian Six',
  description: 'Obsidian Six — graphic design, branding, social media, ads and web work.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <LenisProvider>{children}</LenisProvider>
      </body>
    </html>
  );
}
