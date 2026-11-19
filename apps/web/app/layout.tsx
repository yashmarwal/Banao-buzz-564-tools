import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { ClientErrorBoundary } from '@/components/ClientErrorBoundary';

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
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FFFFFF' },
    { media: '(prefers-color-scheme: dark)', color: '#0C0D0E' }
  ],
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover'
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
        <ClientErrorBoundary>
          <AuthProvider>
            {children}
          </AuthProvider>
        </ClientErrorBoundary>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if (typeof window !== 'undefined') {
                var isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
                if (isLocal) {
                  // In local development, purge stale service worker registrations and caches to prevent hydration mismatches
                  if ('serviceWorker' in navigator) {
                    navigator.serviceWorker.getRegistrations().then(function(regs) {
                      regs.forEach(function(r) { r.unregister(); });
                    }).catch(function() {});
                  }
                  if ('caches' in window) {
                    caches.keys().then(function(keys) {
                      keys.forEach(function(k) { caches.delete(k); });
                    }).catch(function() {});
                  }
                } else {
                  // In production, register PWA service worker
                  if ('serviceWorker' in navigator) {
                    window.addEventListener('load', function() {
                      navigator.serviceWorker.register('/sw.js').catch(function() {});
                    });
                  }
                }
              }
            `
          }}
        />
      </body>
    </html>
  );
}
