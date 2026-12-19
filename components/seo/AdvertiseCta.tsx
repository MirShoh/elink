'use client';
// "Reklama beruvchilar uchun" sahifasidagi tugma — resurs taklif/homiylik oynasini ochadi
// (sayt katalogda bo'lsa, oyna o'zi taniydi va faqat pullik tariflarni taklif qiladi)
import { useShell } from './shell-store';

export default function AdvertiseCta({ label, alt = false }: { label: string; alt?: boolean }) {
  return <button type="button" className={alt ? 'ad-btn ad-btn-alt' : 'ad-btn'} onClick={() => useShell.getState().setSg(true)}>
    <i className={'fa-solid ' + (alt ? 'fa-plus' : 'fa-rocket')} aria-hidden="true" />{label}</button>;
}
