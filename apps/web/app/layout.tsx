import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';

export const metadata: Metadata = {
  title: 'Banao Buzz — 584 Free Enterprise Browser Tools & Utilities',
  description: 'Flagship enterprise utility workstation hosting 584 client-side tools running 100% in local device RAM with zero server data retention.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Banao Buzz'
  },
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg'
  }
};

export const viewport: Viewport = {
  themeColor: '#0F62FE',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        {/* Anti-stale theme & cache reset script */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                document.documentElement.classList.remove('dark');
                if ('caches' in window) {
                  caches.delete('banao-buzz-564-v1');
                }
              } catch(e) {}
            `
          }}
        />
      </head>
      <body className="min-h-screen bg-[#F6F7F9] text-[#111827] flex flex-col antialiased selection:bg-[#0F62FE] selection:text-white">
        <AuthProvider>
          {children}
        </AuthProvider>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', () => {
                  navigator.serviceWorker.register('/sw.js').catch(() => {
                    // Fail silently in development/restricted environments
                  });
                });
              }
            `
          }}
        />
      </body>
    </html>
  );
}
