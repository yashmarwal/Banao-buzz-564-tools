import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { AuthModalHost } from '@/components/AuthModal';
import { DevAuthBanner } from '@/components/DevAuthBanner';
import { ClientErrorBoundary } from '@/components/ClientErrorBoundary';
import { ServiceWorkerUpdateBanner } from '@/components/ServiceWorkerUpdateBanner';
import { ScrollMemory } from '@/components/ScrollMemory';
import { RouteProgress } from '@/components/RouteProgress';
import { MotionRoot } from '@/components/motion/MotionRoot';
import { ReviewPrompt } from '@/components/feedback/ReviewPrompt';
import { IosInstallSteps } from '@/components/IosInstallSteps';
import { SITE_NAME, SITE_TAGLINE, SITE_URL } from '@/lib/site';

export const metadata: Metadata = {
  // Every address on the page (canonical, share pictures) is built from this one, so they cannot disagree.
  metadataBase: new URL(SITE_URL),
  title: 'Banao Buzz — Private Business & Utility Tools',
  description: 'Free tools for PDFs, images, calculators, converters and text. They run in your browser, so nothing is uploaded. No watermarks.',
  // "./" means "this very page": each page gets its own canonical link, and one page can override it.
  alternates: { canonical: './' },
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    locale: 'en',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: `${SITE_NAME}: ${SITE_TAGLINE}` }]
  },
  twitter: { card: 'summary_large_image', images: ['/og-image.png'] },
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
          <RouteProgress />
          <AuthProvider>
            <MotionRoot>
              {children}
              <AuthModalHost />
              <DevAuthBanner />
              <ReviewPrompt />
              <IosInstallSteps />
            </MotionRoot>
          </AuthProvider>
        </ClientErrorBoundary>
        <ScrollMemory />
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
