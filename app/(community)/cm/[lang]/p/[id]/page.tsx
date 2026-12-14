// Post sahifasi: to'liq post, tugmalar, izohlar (bir daraja javoblar bilan)
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isLang, PREFIX, type Lang } from '@/lib/i18n/core';
import { currentUser } from '@/lib/server/auth';
import { cardViewer, catalogHit, commentsOf, isMod, postById } from '@/lib/server/community';
import ModButtons from '@/components/community/ModButtons';
import { ct } from '@/lib/community/texts';
import PostCard from '@/components/community/PostCard';
import Comments from '@/components/community/Comments';
import Rail from '@/components/community/Rail';

type Props = { params: Promise<{ lang: string; id: string }> };

async function load(id: string, meId: number | null, mod = false) {
  const p = await postById(Number(id));
  if (!p) return null;
  if (p.status !== 'published' && !(p.status === 'pending' && p.user_id === meId) && !mod) return null;
  return p;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, id } = await params;
  const l: Lang = isLang(lang) ? lang : 'uz';
  const p = await postById(Number(id));
  if (!p) return { title: ct(l, 'notFound') };
  if (p.status !== 'published') return { title: `${p.title} — ${ct(l, 'brand')}`, robots: 'noindex' };
  return { title: `${p.title} — ${ct(l, 'brand')}`, description: (p.body || p.meta?.site_desc || '').slice(0, 160) || undefined };
}

export default async function PostPage({ params }: Props) {
  const { lang: l, id } = await params;
  const lang: Lang = isLang(l) ? l : 'uz';
  const me = await currentUser();
  const mod = isMod(me);
  const p = await load(id, me?.id ?? null, mod);
  if (!p) notFound();
  const [hit, comments, v] = await Promise.all([catalogHit(p.url_key, lang), p.status === 'published' ? commentsOf(p.id) : Promise.resolve([]), cardViewer(me, [p])]);
  const P = PREFIX[lang];
  return (
    <>
      <main id="main" className="main">
        <PostCard post={p} lang={lang} hit={hit} v={v} full />
        {mod ? (
          <div className="mod-bar"><b><i className="fa-solid fa-shield-halved" aria-hidden="true" /> {ct(lang, 'modTitle')}</b>
            <ModButtons lang={lang} kind="post" id={p.id} acts={p.status === 'published' ? ['hide'] : p.status === 'hidden' ? ['restore'] : p.status === 'pending' ? (hit ? ['approve', 'reject'] : ['approve', 'approve_catalog', 'reject']) : []} />
          </div>
        ) : null}
        {p.status === 'published' ? (
          <Comments lang={lang} postId={p.id} comments={comments}
            me={me ? { id: me.id, name: me.display_name, avatar: me.avatar_url, mod } : null}
            loginHref={`${P}/kirish/?qaytish=${encodeURIComponent(`${P}/p/${p.id}/#izohlar`)}`} />
        ) : p.status === 'pending' ? <div className="note" style={{ marginTop: 14 }}><i className="fa-solid fa-hourglass-half" aria-hidden="true" />{ct(lang, 'pendingHint')}</div>
          : <div className="note" style={{ marginTop: 14 }}><i className="fa-solid fa-eye-slash" aria-hidden="true" />{ct(lang, 'postHiddenNote')}</div>}
      </main>
      <Rail lang={lang} />
    </>
  );
}
