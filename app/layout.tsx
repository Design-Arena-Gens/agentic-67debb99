import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'FloatingCity-HiRender',
  description: '3D High-Graphics Floating City with Real-Time Rendering',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
