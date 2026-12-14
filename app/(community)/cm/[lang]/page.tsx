// Lenta: Siz uchun / Obunalar / Eng yangi
import type { Metadata } from 'next';
import { isLang, PREFIX, type Lang } from '@/lib/i18n/core';
import { currentUser } from '@/lib/server/auth';
import { followingPosts, forYouPosts, hitsFor, latestPosts, PAGE, type Post } from '@/lib/server/community';
import { ct } from '@/lib/community/texts';
import PostCard from '@/components/community/PostCard';
import Rail from '@/components/community/Rail';

type Props = { params: Promise<{ lang: string }>; searchParams: Promise<{ tab?: string; oldin?: string }> };
const TABS = ['', 'obunalar', 'yangi'] as const;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  const l: Lang = isLang(lang) ? lang : 'uz';
  return { title: `${ct(l, 'feedTitle')} — ${ct(l, 'brand')}`, description: ct(l, 'tagline') };
}

export default async function FeedPage({ params, searchParams }: Props) {
  const { lang: l } = await params;
  const lang: Lang = isLang(l) ? l : 'uz';
  const sp = await searchParams;
  const tab = (TABS as readonly string[]).includes(sp.tab || '') ? sp.tab || '' : '';
  const before = sp.oldin && !isNaN(Date.parse(sp.oldin)) ? sp.oldin : undefined;
  const me = await currentUser();
  const P = PREFIX[lang];

  let posts: Post[] = [];
  let next = '';
  if (tab === '') posts = await forYouPosts(me);
  else if (tab === 'obunalar') posts = me ? await followingPosts(me.id, before) : [];
  else posts = await latestPosts({ before });
  if (tab && posts.length > PAGE) { posts = posts.slice(0, PAGE); next = posts[posts.length - 1].published_at || ''; }
  const hits = await hitsFor(posts, lang);

  const tabs: [string, string][] = [['', ct(lang, 'tabForYou')], ['obunalar', ct(lang, 'tabFollowing')], ['yangi', ct(lang, 'tabLatest')]];
  const empty = tab === 'obunalar' ? (me ? ct(lang, 'emptyFollowing') : ct(lang, 'followingSignIn')) : ct(lang, 'emptyFeed');
  return (
    <>
      <main id="main" className="main">
        <div className="page-h"><div><h1>{ct(lang, 'feedTitle')}</h1><p>{ct(lang, 'tagline')}</p></div></div>
        <nav className="tabs" aria-label={ct(lang, 'feedTitle')}>
          {tabs.map(([k, label]) => <a key={k} href={k ? `${P}/?tab=${k}` : P + '/'} aria-current={k === tab ? 'page' : undefined}>{label}</a>)}
        </nav>
        {posts.length ? (
          <div className="feed">{posts.map(p => <PostCard key={p.id} post={p} lang={lang} hit={hits[p.url_key]} />)}</div>
        ) : (
          <div className="card empty">
            <i className={tab === 'obunalar' ? 'fa-solid fa-user-group' : 'fa-regular fa-paper-plane'} aria-hidden="true" />
            <p>{empty}</p>
            {tab === 'obunalar' && !me
              ? <a className="btn btn-ink" href={`${P}/kirish/?qaytish=${encodeURIComponent(P + '/?tab=obunalar')}`}>{ct(lang, 'signIn')}</a>
              : <a className="btn btn-acc" href={P + '/yangi/'}><i className="fa-solid fa-plus" aria-hidden="true" />{ct(lang, 'navNew')}</a>}
          </div>
        )}
        {next ? <div className="more"><a className="btn" href={`${P}/?tab=${tab}&oldin=${encodeURIComponent(next)}`}>{ct(lang, 'more')}</a></div> : null}
      </main>
      <Rail lang={lang} />
    </>
  );
}
