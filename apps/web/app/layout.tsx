import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { ClientErrorBoundary } from '@/components/ClientErrorBoundary';
import { ServiceWorkerUpdateBanner } from '@/components/ServiceWorkerUpdateBanner';

export const metadata: Metadata = {
  title: 'Banao Buzz — 100% Free & Private In-Browser Tools',
  description: 'Fast, private utilities that run on your device. Merge PDFs, compress images, calculate loans, convert units, and generate documents with zero server uploads.',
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
    { media: '(prefers-color-scheme: light)', color: '#F8FAFC' },
    { media: '(prefers-color-scheme: dark)', color: '#0B0F19' }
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
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        {/* Instant Theme Initializer: Reads stored theme or prefers-color-scheme without flash */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var stored = localStorage.getItem('banao_theme_v1');
                var systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                if (stored === 'dark' || (!stored && systemDark)) {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.remove('dark');
                }
              } catch(e) {}
            `
          }}
        />
      </head>
      <body className="min-h-screen bg-canvas text-primary flex flex-col antialiased selection:bg-accent selection:text-white transition-colors duration-150">
        <ClientErrorBoundary>
          <AuthProvider>
            {children}
          </AuthProvider>
        </ClientErrorBoundary>
        <ServiceWorkerUpdateBanner />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').catch(function(err) {
                    console.warn('[PWA] ServiceWorker registration failed:', err);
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
