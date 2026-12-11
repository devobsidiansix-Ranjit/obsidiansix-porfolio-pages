import type { Metadata } from 'next';
import './globals.css';
import LenisProvider from '@/components/common/lenis-provider';

export const metadata: Metadata = {
  title: 'Active Theory Work Page Recreation',
  description: 'An immersive collection of digital experiences, installations, and interactive work.',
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
