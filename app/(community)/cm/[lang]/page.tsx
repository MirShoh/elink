// Lenta: Siz uchun / Obunalar / Eng yangi
import type { Metadata } from 'next';
import { isLang, PREFIX, type Lang } from '@/lib/i18n/core';
import { currentUser } from '@/lib/server/auth';
import { cardViewer, followingPosts, forYouPosts, hitsFor, latestPosts, PAGE, type Post } from '@/lib/server/community';
import { ct } from '@/lib/community/texts';
import PostCard from '@/components/community/PostCard';
import Rail from '@/components/community/Rail';
import FeedHero from '@/components/community/FeedHero';
import Ideas from '@/components/community/Ideas';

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
  const [hits, v] = await Promise.all([hitsFor(posts, lang), cardViewer(me, posts)]);

  const tabs: [string, string, string][] = [['', ct(lang, 'tabForYou'), 'fa-wand-magic-sparkles'], ['obunalar', ct(lang, 'tabFollowing'), 'fa-user-group'], ['yangi', ct(lang, 'tabLatest'), 'fa-bolt']];
  const empty = tab === 'obunalar' ? (me ? ct(lang, 'emptyFollowing') : ct(lang, 'followingSignIn')) : ct(lang, 'emptyFeed');
  return (
    <>
      <main id="main" className="main">
        <FeedHero lang={lang} me={me} />
        <nav className="tabs" aria-label={ct(lang, 'feedTitle')}>
          {tabs.map(([k, label, ico]) => <a key={k} href={k ? `${P}/?tab=${k}` : P + '/'} aria-current={k === tab ? 'page' : undefined}><i className={'fa-solid ' + ico} aria-hidden="true" />{label}</a>)}
        </nav>
        {posts.length ? (
          <div className="feed">{posts.map(p => <PostCard key={p.id} post={p} lang={lang} hit={hits[p.url_key]} v={v} />)}</div>
        ) : (
          <>
            <div className="card empty">
              <span className="empty-ico" aria-hidden="true"><i className={tab === 'obunalar' ? 'fa-solid fa-user-group' : 'fa-regular fa-paper-plane'} /></span>
              <p>{empty}</p>
              {tab === 'obunalar' && !me
                ? <a className="btn btn-ink" href={`${P}/kirish/?qaytish=${encodeURIComponent(P + '/?tab=obunalar')}`}>{ct(lang, 'signIn')}</a>
                : <a className="btn btn-acc" href={P + '/yangi/'}><i className="fa-solid fa-plus" aria-hidden="true" />{ct(lang, 'navNew')}</a>}
            </div>
            {tab !== 'obunalar' ? <Ideas lang={lang} /> : null}
          </>
        )}
        {next ? <div className="more"><a className="btn" href={`${P}/?tab=${tab}&oldin=${encodeURIComponent(next)}`}>{ct(lang, 'more')}</a></div> : null}
      </main>
      <Rail lang={lang} />
    </>
  );
}
