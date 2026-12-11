import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Active Theory Work Page Recreation',
  description: 'An immersive collection of digital experiences, installations, and interactive work.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
