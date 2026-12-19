'use client';
// Homiylar hisobotidagi "Uzaytirish" — homiylik oynasini shu resurs bilan ochadi (faqat pullik tariflar)
import { useShell } from './shell-store';

export default function SponsorRenew({ name, url, label }: { name: string; url: string; label: string }) {
  return <button type="button" className="spr-renew" onClick={() => useShell.getState().setSg(true, { name, url })}>
    <i className="fa-solid fa-rotate-right" aria-hidden="true" />{label}</button>;
}
