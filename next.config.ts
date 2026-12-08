import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Sahifa manzillari "/" bilan tugaydi (/kategoriya/x/), lekin yo'naltirishni proxy.ts o'zi qiladi:
  // /api/* va fayllar (qr.svg, sitemap.xml) asl serverdagidek aynan shu manzilda ishlaydi.
  trailingSlash: true,
  skipTrailingSlashRedirect: true,
  // Bir vaqtda bir nechta dev server (har biri o'z papkasida): NEXT_DIST_DIR=.next-x npx next dev -p 3101
  distDir: process.env.NEXT_DIST_DIR || '.next',
  poweredByHeader: false,
  reactStrictMode: true,
  // Build vaqtida ishlatiladigan yadrolar soni (kichik serverda yoki fonda: NEXT_BUILD_CPUS=2)
  ...(process.env.NEXT_BUILD_CPUS ? { experimental: { cpus: Number(process.env.NEXT_BUILD_CPUS) } } : {}),
  // Katalog (data.js), qo'llanmalar (qanday/*.md) va tarjimalar (i18n/*.json) serverda o'qiladi
  outputFileTracingIncludes: {
    '/**': ['./data.js', './i18n/**/*', './qanday/**/*'],
  },
  async headers() {
    return [
      { source: '/:path*', headers: [{ key: 'X-Content-Type-Options', value: 'nosniff' }] },
      { source: '/images/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=604800' }] },
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
    ];
  },
};

export default nextConfig;
