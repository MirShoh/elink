// Kashf qilish: katalog bo'limlari (resurs va post sonlari bilan), tanlangan bo'lim postlari, ko'p muhokama qilinganlar
import type { Metadata } from 'next';
import { isLang, PREFIX, type Lang } from '@/lib/i18n/core';
import { catalogCategories, hitsFor, hotResources, latestPosts, newMembers, PAGE, postsPerCategory } from '@/lib/server/community';
import { ct } from '@/lib/community/texts';
import { domainOf } from '@/lib/community/url';
import PostCard, { resHref, userHref } from '@/components/community/PostCard';
import ResIcon from '@/components/community/ResIcon';
import Avatar from '@/components/community/Avatar';
import Rail from '@/components/community/Rail';

type Props = { params: Promise<{ lang: string }>; searchParams: Promise<{ b?: string; oldin?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  const l: Lang = isLang(lang) ? lang : 'uz';
  return { title: `${ct(l, 'exploreTitle')} — ${ct(l, 'brand')}`, description: ct(l, 'exploreLead') };
}

export default async function ExplorePage({ params, searchParams }: Props) {
  const { lang: l } = await params;
  const lang: Lang = isLang(l) ? l : 'uz';
  const sp = await searchParams;
  const P = PREFIX[lang];
  const [cats, perCat, hot, members] = await Promise.all([catalogCategories(lang), postsPerCategory(), hotResources(lang, 8), newMembers(8)]);
  const cat = cats.find(c => c.id === sp.b);
  const before = sp.oldin && !isNaN(Date.parse(sp.oldin)) ? sp.oldin : undefined;
  let posts = cat ? await latestPosts({ category: cat.id, before }) : [];
  let next = '';
  if (posts.length > PAGE) { posts = posts.slice(0, PAGE); next = posts[posts.length - 1].published_at || ''; }
  const hits = await hitsFor(posts, lang);

  return (
    <>
      <main id="main" className="main">
        <div className="page-h"><div><h1>{ct(lang, 'exploreTitle')}</h1><p>{ct(lang, 'exploreLead')}</p></div></div>

        {cat ? (
          <section aria-labelledby="catp">
            <div className="page-h" style={{ marginTop: 0 }}>
              <h2 id="catp" className="sec" style={{ margin: 0 }}><i className={'fa-solid ' + cat.icon} aria-hidden="true" /> {cat.title}</h2>
              <a className="btn btn-sm" href={P + '/kashf/'}>{ct(lang, 'allCats')}</a>
            </div>
            {posts.length ? <div className="feed">{posts.map(p => <PostCard key={p.id} post={p} lang={lang} hit={hits[p.url_key]} />)}</div>
              : <div className="card empty"><i className="fa-regular fa-paper-plane" aria-hidden="true" /><p>{ct(lang, 'emptyFeed')}</p><a className="btn btn-acc" href={P + '/yangi/'}>{ct(lang, 'navNew')}</a></div>}
            {next ? <div className="more"><a className="btn" href={`${P}/kashf/?b=${cat.id}&oldin=${encodeURIComponent(next)}`}>{ct(lang, 'more')}</a></div> : null}
          </section>
        ) : null}

        {hot.length ? (
          <section aria-labelledby="hot">
            <h2 id="hot" className="sec">{ct(lang, 'hot')}</h2>
            <div className="cats">
              {hot.map(r => (
                <a key={r.key} className="card cat" href={resHref(lang, r.key)}>
                  <ResIcon name={r.name} domain={domainOf(r.url)} logo={r.logo} size={38} />
                  <span><b>{r.name}</b><span>{r.posts} {ct(lang, 'posts')}</span></span>
                </a>
              ))}
            </div>
          </section>
        ) : null}

        <section aria-labelledby="cats">
          <h2 id="cats" className="sec">{ct(lang, 'categories')}</h2>
          <div className="cats">
            {cats.map(c => (
              <a key={c.id} className="card cat" href={`${P}/kashf/?b=${c.id}`} aria-current={c.id === cat?.id ? 'page' : undefined}>
                <i className={'fa-solid ' + c.icon} aria-hidden="true" />
                <span><b>{c.title}</b><span>{c.count} {ct(lang, 'resources')}{perCat[c.id] ? ` · ${perCat[c.id]} ${ct(lang, 'posts')}` : ''}</span></span>
              </a>
            ))}
          </div>
        </section>

        {members.length ? (
          <section aria-labelledby="mem">
            <h2 id="mem" className="sec">{ct(lang, 'newMembers')}</h2>
            <div className="cats">
              {members.map(m => (
                <a key={m.id} className="card cat" href={userHref(lang, m.username)}>
                  <Avatar name={m.display_name} src={m.avatar_url} size={38} />
                  <span><b>{m.display_name}</b><span>@{m.username}</span></span>
                </a>
              ))}
            </div>
          </section>
        ) : null}
      </main>
      <Rail lang={lang} />
    </>
  );
}
