// Kashf qilish: katalog bo'limlari (resurs va post sonlari bilan), tanlangan bo'lim (resurslari + postlari),
// ko'p muhokama qilinayotganlar, yangi a'zolar
import type { Metadata } from 'next';
import { isLang, PREFIX, type Lang } from '@/lib/i18n/core';
import { currentUser } from '@/lib/server/auth';
import { paletteFor } from '@/lib/catalog/util';
import {
  cardViewer, catalogCategories, catalogSize, categoryResources, communityStats, hitsFor, hotResources, latestPosts, newMembers, PAGE, postsPerCategory,
} from '@/lib/server/community';
import { ct } from '@/lib/community/texts';
import { domainOf } from '@/lib/community/url';
import PostCard, { resHref, userHref } from '@/components/community/PostCard';
import ResIcon from '@/components/community/ResIcon';
import Avatar from '@/components/community/Avatar';
import PageHead from '@/components/community/PageHead';
import Rail from '@/components/community/Rail';

type Props = { params: Promise<{ lang: string }>; searchParams: Promise<{ b?: string; oldin?: string }> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { lang } = await params;
  const l: Lang = isLang(lang) ? lang : 'uz';
  const b = (await searchParams).b;
  const cat = b ? (await catalogCategories(l)).find(c => c.id === b) : null;
  return { title: `${cat ? cat.title : ct(l, 'exploreTitle')} — ${ct(l, 'brand')}`, description: cat ? ct(l, 'catLead') : ct(l, 'exploreLead') };
}

export default async function ExplorePage({ params, searchParams }: Props) {
  const { lang: l } = await params;
  const lang: Lang = isLang(l) ? l : 'uz';
  const sp = await searchParams;
  const P = PREFIX[lang];
  const [cats, perCat, hot, members, stats, size] = await Promise.all([
    catalogCategories(lang), postsPerCategory(), hotResources(lang, 8), newMembers(8), communityStats(), catalogSize(),
  ]);
  const cat = cats.find(c => c.id === sp.b);
  const before = sp.oldin && !isNaN(Date.parse(sp.oldin)) ? sp.oldin : undefined;
  let posts = cat ? await latestPosts({ category: cat.id, before }) : [];
  let next = '';
  if (posts.length > PAGE) { posts = posts.slice(0, PAGE); next = posts[posts.length - 1].published_at || ''; }
  const [hits, top, v] = await Promise.all([hitsFor(posts, lang), cat ? categoryResources(cat.id, lang, 8) : Promise.resolve([]), currentUser().then(me => cardViewer(me, posts))]);

  const grid = (
    <div className="cats">
      {cats.map(c => {
        const [c1] = paletteFor(c.id);
        return (
          <a key={c.id} className="card cat" href={`${P}/kashf/?b=${c.id}`} aria-current={c.id === cat?.id ? 'page' : undefined} style={{ ['--c1' as string]: c1 }}>
            <i className={'fa-solid ' + c.icon} aria-hidden="true" />
            <span><b>{c.title}</b><span className="n">{c.count} {ct(lang, 'resources')}{perCat[c.id] ? <span className="pc">· {perCat[c.id]} {ct(lang, 'posts')}</span> : null}</span></span>
          </a>
        );
      })}
    </div>
  );

  return (
    <>
      <main id="main" className="main">
        {cat ? (
          <>
            <PageHead id="ph" title={cat.title} icon={cat.icon} colors={paletteFor(cat.id)} lead={ct(lang, 'catLead')}
              stats={[{ n: cat.count, label: ct(lang, 'resources') }, { n: perCat[cat.id] || 0, label: ct(lang, 'posts') }]}
              actions={<><a className="btn btn-sm" href={P + '/kashf/'}><i className="fa-solid fa-grip" aria-hidden="true" />{ct(lang, 'allCats')}</a><a className="btn btn-sm btn-acc" href={P + '/yangi/'}><i className="fa-solid fa-plus" aria-hidden="true" />{ct(lang, 'navNew')}</a></>} />
            {top.length ? (
              <section className="card ideas" aria-labelledby="ct">
                <div className="ideas-h">
                  <span className="ideas-ico" aria-hidden="true"><i className={'fa-solid ' + cat.icon} /></span>
                  <div><h2 id="ct">{ct(lang, 'catTop')}</h2><p>{ct(lang, 'ideasSub')}</p></div>
                </div>
                <div className="ideas-g">
                  {top.map(r => (
                    <a key={r.key} className="idea" href={resHref(lang, r.key)}>
                      <ResIcon name={r.name} domain={domainOf(r.url)} logo={r.logo} size={40} />
                      <span className="idea-t"><b>{r.name}</b><span>{domainOf(r.url)}</span></span>
                      <span className="idea-go"><i className="fa-solid fa-arrow-right" aria-hidden="true" />{ct(lang, 'view')}</span>
                    </a>
                  ))}
                </div>
              </section>
            ) : null}
            <h2 className="sec">{ct(lang, 'catPosts')}</h2>
            {posts.length ? <div className="feed">{posts.map(p => <PostCard key={p.id} post={p} lang={lang} hit={hits[p.url_key]} v={v} />)}</div>
              : <div className="card empty"><span className="empty-ico" aria-hidden="true"><i className="fa-regular fa-paper-plane" /></span><p>{ct(lang, 'emptyFeed')}</p><a className="btn btn-acc" href={P + '/yangi/'}><i className="fa-solid fa-plus" aria-hidden="true" />{ct(lang, 'navNew')}</a></div>}
            {next ? <div className="more"><a className="btn" href={`${P}/kashf/?b=${cat.id}&oldin=${encodeURIComponent(next)}`}>{ct(lang, 'more')}</a></div> : null}
            <h2 className="sec">{ct(lang, 'categories')}</h2>
            {grid}
          </>
        ) : (
          <>
            <PageHead id="ph" title={ct(lang, 'exploreTitle')} icon="fa-compass" colors={['#5b3df5', '#c026d3']} lead={ct(lang, 'exploreLead')}
              stats={[{ n: cats.length, label: ct(lang, 'statCats') }, { n: size, label: ct(lang, 'statResources') }, { n: stats.posts, label: ct(lang, 'statPosts') }, { n: stats.members, label: ct(lang, 'statMembers') }]} />
            {hot.length ? (
              <section aria-labelledby="hot">
                <h2 id="hot" className="sec"><i className="fa-solid fa-fire" style={{ color: '#f97316' }} aria-hidden="true" /> {ct(lang, 'hot')}</h2>
                <div className="cats">
                  {hot.map(r => (
                    <a key={r.key} className="card cat" href={resHref(lang, r.key)}>
                      <ResIcon name={r.name} domain={domainOf(r.url)} logo={r.logo} size={38} />
                      <span><b>{r.name}</b><span className="n">{r.posts} {ct(lang, 'posts')}</span></span>
                    </a>
                  ))}
                </div>
              </section>
            ) : null}
            <section aria-labelledby="cats">
              <h2 id="cats" className="sec">{ct(lang, 'categories')} <small>{cats.length}</small></h2>
              {grid}
            </section>
            {members.length ? (
              <section aria-labelledby="mem">
                <h2 id="mem" className="sec">{ct(lang, 'newMembers')}</h2>
                <div className="cats">
                  {members.map(m => (
                    <a key={m.id} className="card cat" href={userHref(lang, m.username)}>
                      <Avatar name={m.display_name} src={m.avatar_url} size={38} />
                      <span><b>{m.display_name}</b><span className="n">@{m.username}</span></span>
                    </a>
                  ))}
                </div>
              </section>
            ) : null}
          </>
        )}
      </main>
      <Rail lang={lang} />
    </>
  );
}
