// Foydalanuvchi rasmi (Telegram / Google). Rasm yo'q bo'lsa — ismdan rangli harf.
import { paletteFor } from '@/lib/catalog/util';

export default function Avatar({ name, src, size = 36 }: { name: string; src?: string | null; size?: number }) {
  const s = { width: size, height: size, fontSize: Math.round(size * 0.42) };
  if (src && /^https:\/\//.test(src)) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="av" src={src} alt="" width={size} height={size} style={s} referrerPolicy="no-referrer" loading="lazy" />;
  }
  const [a, b] = paletteFor(name);
  return <span className="av" aria-hidden="true" style={{ ...s, background: `linear-gradient(135deg,${a},${b})` }}>{(name.trim()[0] || '?').toUpperCase()}</span>;
}
