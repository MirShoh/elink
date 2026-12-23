'use client';
// Community sayti manzili brauzerdagi hostdan aniqlanadi (bir xil image test va production'da ishlaydi). Katalog va statik sahifalar menyusi uchun umumiy.
import { useEffect, useState } from 'react';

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
