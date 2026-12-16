'use client';
// "Community'ga kirish" havolasi. Faqat community sayti bor hostlarda ko'rinadi: elink.uz -> community.elink.uz, test.elink.uz -> test-community.
// Bir xil image production'ga ham chiqadi, shuning uchun manzil build'da emas, brauzerdagi hostdan aniqlanadi.
import { useEffect, useState } from 'react';
import { useCatalog } from '@/lib/catalog/store';

const COMMUNITY: Record<string, string> = {
  'elink.uz': 'https://community.elink.uz/',
  'www.elink.uz': 'https://community.elink.uz/',
  'test.elink.uz': 'https://test-community.elink.uz/',
  localhost: 'http://localhost:4000/',   // lokal dev (elink-community-dev)
};

export function useCommunityUrl() {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => { setUrl(COMMUNITY[window.location.hostname] || null); }, []);
  return url;
}

export default function CommunityLink({ variant }: { variant: 'sidebar' | 'pill' }) {
  const t = useCatalog(s => s.t);
  const url = useCommunityUrl();
  if (!url) return null;
  if (variant === 'pill') {
    return (
      <a href={url} aria-label={t("Community'ga kirish")} className="flex-shrink-0 flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-full border transition-all whitespace-nowrap bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white border-transparent shadow-md shadow-violet-500/20">
        <i className="fa-solid fa-users" aria-hidden="true" />{t('Community')}
      </a>
    );
  }
  return (
    <a href={url} aria-label={t("Community'ga kirish")} className="sb-bottom-btn w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 hover:opacity-90 transition-all text-white text-xs font-bold shadow-md shadow-violet-500/20">
      <i className="fa-solid fa-users" aria-hidden="true" /> <span className="sb-bottom-text">{t("Community'ga kirish")}</span>
    </a>
  );
}
