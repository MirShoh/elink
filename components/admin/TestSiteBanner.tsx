'use client';
// "TEST SAYT" belgisi (2026-12-15): test.elink.uz admin paneli alohida, eski nusxa bazadan (elink_staging) o'qiydi.
// Bir xil image production'ga ham chiqadi, shuning uchun test ekanligi build'da emas, brauzerdagi hostdan aniqlanadi:
// asl sayt (elink.uz / www.elink.uz) dan boshqa har qanday hostda ko'rinadi.
import { useEffect, useState } from 'react';

const PROD_HOSTS = ['elink.uz', 'www.elink.uz'];
const PROD_ADMIN = 'https://elink.uz/pentester/';

export default function TestSiteBanner() {
  const [host, setHost] = useState<string | null>(null);

  useEffect(() => {
    const h = window.location.hostname;
    if (PROD_HOSTS.includes(h)) return;
    setHost(h);
    document.documentElement.classList.add('adm-test');
    if (!document.title.startsWith('[TEST]')) document.title = `[TEST] ${document.title}`;
    return () => document.documentElement.classList.remove('adm-test');
  }, []);

  if (!host) return null;
  return (
    <div className="test-banner" role="alert">
      <i className="fa-solid fa-flask" aria-hidden="true" />
      <b>TEST SAYT ({host})</b>
      <span className="tb-desc">Ma&apos;lumotlar asl bazaning eski nusxasi. Bu yerdagi o&apos;zgarishlar elink.uz ga ta&apos;sir qilmaydi.</span>
      <a href={PROD_ADMIN}>Asl admin panelga o&apos;tish <i className="fa-solid fa-arrow-right" aria-hidden="true" /></a>
    </div>
  );
}
