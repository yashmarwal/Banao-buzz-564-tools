import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { AuthModalHost } from '@/components/AuthModal';
import { DevAuthBanner } from '@/components/DevAuthBanner';
import { ClientErrorBoundary } from '@/components/ClientErrorBoundary';
import { ServiceWorkerUpdateBanner } from '@/components/ServiceWorkerUpdateBanner';
import { MotionRoot } from '@/components/motion/MotionRoot';
import { ReviewPrompt } from '@/components/feedback/ReviewPrompt';

export const metadata: Metadata = {
  title: 'Banao Buzz — Private Business & Utility Tools',
  description: 'A focused suite of free business and everyday utilities that run in your browser. Merge PDFs, compress images, calculate loans, convert units, and generate documents with zero uploads.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Banao Buzz'
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: '48x48' }
    ],
    apple: '/apple-touch-icon.png'
  }
};

export const viewport: Viewport = {
  themeColor: '#FFF6E8',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content' // Android: the on-screen keyboard shrinks the page, so the action bar stays above it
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
        {/* Apply the saved theme before first paint so a dark-mode visitor never sees a light flash. Default is light. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var p=localStorage.getItem('banao_theme_v1');var d=p==='dark'||(p==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d){document.documentElement.classList.add('dark');}}catch(e){}})();`
          }}
        />
      </head>
              <body className="min-h-screen bg-canvas text-text-primary flex flex-col antialiased selection:bg-accent selection:text-white transition-colors duration-150">
        <ClientErrorBoundary>
          <AuthProvider>
            <MotionRoot>
              {children}
              <AuthModalHost />
              <DevAuthBanner />
              <ReviewPrompt />
            </MotionRoot>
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
