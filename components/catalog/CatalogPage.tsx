// Katalog sahifasi (server): katalog, tarjima lug'ati va qo'llanmalar ro'yxatini tayyorlab ilovaga beradi.
// /, /ru/, /en/, /share-<id> va mavjud bo'lmagan manzillar (404) shu bilan chiziladi.
import 'server-only';
import { getCatalog } from '@/lib/server/catalog';
import { buildAsset } from '@/lib/server/catalog-asset';
import { setSsrCatalog } from '@/lib/catalog/data-source';
import { spaDict } from '@/lib/server/spa-dict';
import { getGuideList } from '@/lib/server/guides';
import type { Lang } from '@/lib/i18n/core';
import CatalogApp from './CatalogApp';
import SeoHomeBlock from './SeoHomeBlock';

// Manzilda bo'lim / qidiruv bo'lsa (?url=, ?q=, ?f= ...) — server chizgan bosh sahifa ilova manzilni qo'llaguncha
// ko'rinmaydi, o'rnida skelet (asl sahifa ham render.js ishlaguncha skelet kartalarni ko'rsatardi).
// JS ishlamasa ham 4 soniyadan keyin kontent ochiladi.
const PENDING_SCRIPT = `(function(){try{if(/[?&](url|bolim|cat|q|f)=[^&]/.test(location.search)){var d=document.documentElement;d.classList.add('el-pending');if(d.classList.contains('el-guest')&&/[?&](url|bolim|cat)=(saved|my-list|favorites|my_apps|saqlanganlar|shaxsiy)/.test(location.search))d.classList.add('el-lock');setTimeout(function(){d.classList.remove('el-pending')},4000)}}catch(e){}})();`;
const PENDING_CSS = `div.el-skel{display:none}.el-pending div.el-skel{display:grid}.el-lock div.el-skel>*{display:none}.el-lock div.el-skel{grid-template-columns:none;place-items:center;min-height:46vh}.el-lock div.el-skel::after{content:'';width:34px;height:34px;border:3px solid #ddd6fe;border-top-color:#7c3aed;border-radius:50%;animation:el-busy .8s linear infinite}.el-pending #appsContainer,.el-pending #noResults,.el-pending .seo-cats,.el-pending main footer.ft{display:none!important}`;

export default async function CatalogPage({ lang, shareId = null, pending = true }: { lang: Lang; shareId?: string | null; pending?: boolean }) {
  const [st, guides] = await Promise.all([getCatalog(), getGuideList(lang).catch(() => [])]);
  // Katalog HTML ga qo'shilmaydi: SSR uchun globalThis da, brauzerga /catalog-data/<til>.js orqali (layout)
  setSsrCatalog(lang, buildAsset(st, lang).data);
  return (
    <>
      {pending && <script dangerouslySetInnerHTML={{ __html: PENDING_SCRIPT }} />}
      <style dangerouslySetInnerHTML={{ __html: PENDING_CSS }} />
      <CatalogApp
        init={{ lang, dict: spaDict(lang), merged: st.merged, guides, shareId }}
        seo={<SeoHomeBlock lang={lang} data={st.data} guides={guides} />}
      />
    </>
  );
}
