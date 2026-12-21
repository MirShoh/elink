'use client';
// Bosh sahifa footeridagi "Resurs taklif qilish" — katalog ilovasining o'z taklif oynasini ochadi
import { useCatalogApi } from '@/lib/catalog/store';

export default function FooterSuggest({ label }: { label: string }) {
  const api = useCatalogApi();
  return <button type="button" className="ft-link" onClick={() => api.getState().openSuggestModal()}>{label}</button>;
}
