import 'server-only';
import { dbConfigured, dbRequest } from './db';

/** Natija topilmagan so'rovni admin panelga yozish (reports jadvali, site_name: "Qidiruv" yoki "Yordamchi") */
export function logMiss(source: string, q: string, lang?: string | null) {
  if (!dbConfigured()) return;
  const body = JSON.stringify({
    site_name: source, site_url: 'https://elink.uz/' + (lang === 'ru' || lang === 'en' ? lang + '/' : ''),
    reason: 'Topilmadi: ' + q, created_at: new Date().toISOString(),
  });
  dbRequest('/rest/v1/reports', { method: 'POST', body, prefer: 'return=minimal' })
    .catch(e => console.warn('[' + source + "] so'rov yozilmadi:", e.message));
}
