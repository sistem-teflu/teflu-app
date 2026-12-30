// Configuración de Next.js.
// Aquí se definen las cabeceras de seguridad HTTP que se aplican a TODAS las rutas.

const isProd = process.env.NODE_ENV === 'production';

/**
 * Content-Security-Policy.
 * - 'unsafe-inline' en script/style es necesario para los scripts de hidratación de Next.js
 *   sin usar nonces. Si más adelante quieres una CSP estricta, migra a nonces con middleware.
 * - 'unsafe-eval' solo en desarrollo (React lo usa para depuración).
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isProd ? '' : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://res.cloudinary.com",
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  ...(isProd
    ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' }]
    : []),
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // `ws` (WebSocket que usa Neon) NO debe empaquetarse: si Next lo empaqueta falla con
  // "bufferUtil.mask is not a function" y la conexión a la base de datos se corta.
  serverExternalPackages: ['ws'],
  reactStrictMode: true,
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'res.cloudinary.com' },
    ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: '6mb',
    },
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default nextConfig;