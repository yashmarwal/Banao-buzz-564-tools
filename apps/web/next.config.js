/** @type {import('next').NextConfig} */
const isDev = process.env.NODE_ENV === 'development';
// When the app is built to use the local stand-in for Supabase (scripts/cloud-dev-server.mjs), allow talking to it.
// A normal build points at https and gets no extra.
const localBackend = (() => {
  const m = /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?(?=\/|$)/.exec(process.env.NEXT_PUBLIC_SUPABASE_URL || '');
  return m ? ` ${m[0]}` : '';
})();

// The page may talk to itself and to its own database, and to nothing else: a script that somehow ran on the page
// could not send anything to a stranger's address. Taken from the same setting the app uses to reach the database.
const databaseSources = (() => {
  try {
    const u = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || '');
    return u.protocol === 'https:' ? ` https://${u.host} wss://${u.host}` : '';
  } catch {
    return '';
  }
})();

const nextConfig = {
  // The online-feature browser tests build a separate copy (NEXT_DIST_DIR=.next-cloud) so the normal build is left alone.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  reactStrictMode: true,
  // The dev badge sits bottom-left and covers the phone Studio's first nav tab while testing.
  devIndicators: false,
  transpilePackages: [
    'framer-motion',
    'motion-dom',
    'motion-utils',
    '@banao/shared-types',
    '@banao/tool-registry',
    '@banao/tool-engines'
  ],
  typescript: {
    ignoreBuildErrors: false,
  },
  // PDF.js ships browser ESM; keep it out of the Node server bundle and load it
  // dynamically in the browser where canvases exist.
  serverExternalPackages: ['pdfjs-dist'],
  eslint: {
    ignoreDuringBuilds: false,
  },
  webpack: (config) => {
    config.cache = false;
    return config;
  },
  async redirects() {
    return [
      // One address only: the www version of the site always moves to the plain one (permanent, keeps the path).
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.banao-buzz.com' }],
        destination: 'https://banao-buzz.com/:path*',
        permanent: true,
      },
      {
        source: '/tools/:slug',
        destination: '/tool/:slug',
        permanent: true,
      },
      {
        source: '/app/:slug',
        destination: '/tool/:slug',
        permanent: true,
      },
      {
        source: '/dashboard',
        destination: '/studio',
        permanent: true,
      },
      {
        source: '/calculator/miles-to-km',
        destination: '/tool/miles-kilometers-converter',
        permanent: true,
      },
      {
        source: '/calculator/emi',
        destination: '/tool/loan-payment-calculator',
        permanent: true,
      },
      {
        source: '/calculator/mortgage',
        destination: '/tool/mortgage-amortization-calculator',
        permanent: true,
      },
      {
        source: '/calculator/bmi',
        destination: '/tool/bmi-calculator',
        permanent: true,
      },
      {
        source: '/calculator/percentage',
        destination: '/tool/percentage-calculator',
        permanent: true,
      },
      {
        source: '/pdf/merge',
        destination: '/tool/pdf-merger',
        permanent: true,
      },
      {
        source: '/pdf/split',
        destination: '/tool/pdf-splitter',
        permanent: true,
      },
      {
        source: '/pdf/rotate',
        destination: '/tool/pdf-rotate-pages',
        permanent: true,
      },
      {
        source: '/tool/pdf-e-signature-pad',
        destination: '/tool/pdf-editor',
        permanent: true,
      },
      {
        source: '/tool/pdf-add-text-watermark',
        destination: '/tool/pdf-editor',
        permanent: true,
      },
      {
        source: '/tool/pdf-add-image-logo-watermark',
        destination: '/tool/pdf-editor',
        permanent: true,
      },
      {
        source: '/tool/pdf-highlighter-underline-strikethrough',
        destination: '/tool/pdf-editor',
        permanent: true,
      },
      {
        source: '/tool/pdf-true-text-redactor',
        destination: '/tool/pdf-editor',
        permanent: true,
      },
      {
        source: '/image/compress',
        destination: '/tool/image-compressor',
        permanent: true,
      },
      {
        source: '/image/crop',
        destination: '/tool/image-cropper',
        permanent: true,
      },
      {
        source: '/converter/csv-to-json',
        destination: '/tool/csv-to-json-converter',
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          { key: 'Cache-Control', value: 'no-store' },
          { key: 'X-Robots-Tag', value: 'noindex' },
        ],
      },
      {
        source: '/:path*',
        headers: [
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          { key: 'Cross-Origin-Embedder-Policy', value: 'credentialless' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(self), microphone=(self), geolocation=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
          {
            key: 'Content-Security-Policy',
                          value: `default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${isDev ? " 'unsafe-eval'" : ''}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; worker-src 'self' blob:; child-src 'self' blob:; connect-src 'self'${databaseSources}${localBackend}; frame-ancestors 'none'; object-src 'none'; base-uri 'self';`,
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
