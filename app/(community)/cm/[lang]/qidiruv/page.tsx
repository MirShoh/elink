// Qidiruv: postlar, odamlar, katalog resurslari
import type { Metadata } from 'next';
import { isLang, PREFIX, type Lang } from '@/lib/i18n/core';
import { currentUser } from '@/lib/server/auth';
import { cardViewer, hitsFor, search } from '@/lib/server/community';
import { ct } from '@/lib/community/texts';
import { domainOf } from '@/lib/community/url';
import PostCard, { resHref, userHref } from '@/components/community/PostCard';
import ResIcon from '@/components/community/ResIcon';
import Avatar from '@/components/community/Avatar';
import Rail from '@/components/community/Rail';

type Props = { params: Promise<{ lang: string }>; searchParams: Promise<{ q?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  const l: Lang = isLang(lang) ? lang : 'uz';
  return { title: `${ct(l, 'searchTitle')} — ${ct(l, 'brand')}`, robots: 'noindex' };
}

export default async function SearchPage({ params, searchParams }: Props) {
  const { lang: l } = await params;
  const lang: Lang = isLang(l) ? l : 'uz';
  const raw = String((await searchParams).q || '');
  const P = PREFIX[lang];
  const [r, me] = await Promise.all([search(raw, lang), currentUser()]);
  const [hits, v] = await Promise.all([hitsFor(r.posts, lang), cardViewer(me, r.posts)]);
  const none = r.q.length >= 2 && !r.posts.length && !r.users.length && !r.resources.length;
  return (
    <>
      <main id="main" className="main">
        <div className="page-h"><div><h1>{ct(lang, 'searchTitle')}</h1></div></div>
        <form className="sbox" action={P + '/qidiruv/'} role="search">
          <label className="sr" htmlFor="q">{ct(lang, 'searchTitle')}</label>
          <input id="q" name="q" className="inp" type="search" defaultValue={raw} placeholder={ct(lang, 'searchPh')} maxLength={60} autoFocus={!raw} />
          <button className="btn btn-acc" style={{ height: 48 }}><i className="fa-solid fa-magnifying-glass" aria-hidden="true" /><span className="hide-m">{ct(lang, 'searchTitle')}</span></button>
        </form>
        {raw && r.q.length < 2 ? <p style={{ color: 'var(--mute)' }}>{ct(lang, 'searchShort')}</p> : null}
        {none ? <div className="card empty"><span className="empty-ico" aria-hidden="true"><i className="fa-solid fa-magnifying-glass" /></span><p>{ct(lang, 'searchNone')}</p></div> : null}

        {r.resources.length ? (
          <section aria-labelledby="sr-r">
            <h2 id="sr-r" className="sec">{ct(lang, 'catalogSites')}</h2>
            <div className="cats">
              {r.resources.map(h => (
                <a key={h.key} className="card cat" href={resHref(lang, h.key)}>
                  <ResIcon name={h.name} domain={domainOf(h.url)} logo={h.logo} size={38} />
                  <span><b>{h.name}</b><span className="n">{h.catName}</span></span>
                </a>
              ))}
            </div>
          </section>
        ) : null}
        {r.users.length ? (
          <section aria-labelledby="sr-u">
            <h2 id="sr-u" className="sec">{ct(lang, 'people')}</h2>
            <div className="cats">
              {r.users.map(u => (
                <a key={u.id} className="card cat" href={userHref(lang, u.username)}>
                  <Avatar name={u.display_name} src={u.avatar_url} size={38} />
                  <span><b>{u.display_name}</b><span className="n">@{u.username}</span></span>
                </a>
              ))}
            </div>
          </section>
        ) : null}
        {r.posts.length ? (
          <section aria-labelledby="sr-p">
            <h2 id="sr-p" className="sec">{ct(lang, 'userPosts')}</h2>
            <div className="feed">{r.posts.map(p => <PostCard key={p.id} post={p} lang={lang} hit={hits[p.url_key]} v={v} />)}</div>
          </section>
        ) : null}
      </main>
      <Rail lang={lang} />
    </>
  );
}
