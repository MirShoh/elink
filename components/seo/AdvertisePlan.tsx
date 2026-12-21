'use client';
// /advertise/ dagi tarif kartasi: bosilsa (yoki Enter/Space) resurs taklif oynasi shu tarif tanlangan holda ochiladi
import type { ReactNode } from 'react';
import type { ListingPlan } from '@/lib/listing-plans';
import { useShell } from './shell-store';

export default function AdvertisePlan({ plan, className, pick, children }: { plan: ListingPlan; className: string; pick: string; children: ReactNode }) {
  const open = () => useShell.getState().setSg(true, null, plan);
  return (
    <div className={className + ' ad-plan-pick'} role="button" tabIndex={0} aria-label={pick} onClick={open}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }}>
      {children}
      <span className="ad-pick" aria-hidden="true">{pick} <i className="fa-solid fa-arrow-right" /></span>
    </div>
  );
}
