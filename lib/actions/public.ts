// Foydalanuvchi amallari — brauzer tomoni. Manzil (/api/do) va amal nomlari DOIMIY: sayt yangilanganda ham
// eski ochiq sahifadan yuborilgan forma ishlayveradi. Nomni o'zgartirmang; server tomoni: lib/server/public-actions.ts
import type * as S from '@/lib/server/public-actions';
export type { ActionResult, SharedListRow } from '@/lib/server/public-actions';

const call = <K extends keyof typeof S>(name: K) => (async (...args: unknown[]) => {
  const r = await fetch('/api/do', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ do: name, args }) });
  if (!r.ok) throw new Error('do ' + name + ' ' + r.status);
  return (await r.json()).r;
}) as unknown as (typeof S)[K];

export const submitReport = call('submitReport');
export const submitGuideFeedback = call('submitGuideFeedback');
export const submitSuggestion = call('submitSuggestion');
export const checkInCatalog = call('checkInCatalog');
export const loadUserData = call('loadUserData');
export const saveUserData = call('saveUserData');
export const createSharedList = call('createSharedList');
export const updateSharedList = call('updateSharedList');
export const getSharedList = call('getSharedList');
export const getShareViews = call('getShareViews');
