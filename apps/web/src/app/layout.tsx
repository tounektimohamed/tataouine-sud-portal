import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Commune de Tataouine Sud | بلدية تطاوين الجنوبية',
  description: 'Portail officiel de la Commune de Tataouine Sud — Gouvernorat de Tataouine',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
