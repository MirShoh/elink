'use client';
// <body> — "Qanday qilinadi?" sahifalarida class="focus" (asl layout: active === 'qanday'). Serverda ham to'g'ri chiziladi.
import type { ReactNode } from 'react';
import { useSelectedLayoutSegment } from 'next/navigation';

export default function SeoBody({ children }: { children: ReactNode }) {
  const seg = useSelectedLayoutSegment();
  return <body className={seg === 'qanday' ? 'focus' : undefined} suppressHydrationWarning>{children}</body>;
}
