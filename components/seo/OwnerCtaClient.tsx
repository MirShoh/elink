'use client';
// Resurs sahifasi (/r/<slug>/): "Bu sizning saytingizmi?" — bosilsa homiylik oynasi shu resurs bilan ochiladi
import { OwnerCta } from '@/components/shared/PlanPicker';
import { useShell } from './shell-store';
import type { Lang } from '@/lib/i18n/core';

export default function OwnerCtaClient({ lang, name, url }: { lang: Lang; name: string; url: string }) {
  return <OwnerCta lang={lang} onClick={() => useShell.getState().setSg(true, { name, url })} />;
}
