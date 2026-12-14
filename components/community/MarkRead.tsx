'use client';
// Bildirishnomalar sahifasi ochilgach (oldindan yuklashda emas) — hammasi o'qilgan deb belgilanadi; ko'k nuqtalar shu ko'rishda qoladi.
import { useEffect } from 'react';
import { cmMarkRead } from '@/lib/actions/community';

export default function MarkRead() {
  useEffect(() => {
    const t = setTimeout(() => { cmMarkRead().catch(() => {}); }, 1200);
    return () => clearTimeout(t);
  }, []);
  return null;
}
