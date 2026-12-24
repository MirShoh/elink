// O'yin sahifalari: katalog menyusi va vidjetlarisiz, to'liq ekran (alohida root layout)
import type { Metadata, Viewport } from 'next';
import { jakarta } from '@/lib/fonts';
import { isLang } from '@/lib/i18n/core';

export const metadata: Metadata = { metadataBase: new URL('https://elink.uz'), icons: { icon: [{ url: '/favicon.ico', sizes: 'any' }], apple: '/images/apple-touch-icon.png' } };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#110070' };

export default async function GameLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return <html lang={isLang(lang) ? lang : 'uz'} className={jakarta.variable} style={{ colorScheme: 'light' }}><body style={{ margin: 0 }}>{children}</body></html>;
}
