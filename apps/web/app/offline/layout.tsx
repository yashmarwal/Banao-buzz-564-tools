import type { Metadata } from 'next';

// The page shown when there is no internet. It is for people already using the app, never a search result.
export const metadata: Metadata = {
  title: 'You are offline — Banao Buzz',
  description: 'Banao Buzz works offline once a tool has been opened. Pick a tool you have used before and carry on.',
  robots: { index: false, follow: true }
};

export default function OfflineLayout({ children }: { children: React.ReactNode }) {
  return children;
}
