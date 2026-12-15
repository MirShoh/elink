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
  const [cats, perCat, hot, members, stats, size, me] = await Promise.all([
    catalogCategories(lang), postsPerCategory(), hotResources(lang, 8), newMembers(12), communityStats(), catalogSize(), currentUser(),
  ]);
  const cat = cats.find(c => c.id === sp.b);
  const before = sp.oldin && !isNaN(Date.parse(sp.oldin)) ? sp.oldin : undefined;
  let posts = cat ? await latestPosts({ category: cat.id, before }) : [];
  let next = '';
  if (posts.length > PAGE) { posts = posts.slice(0, PAGE); next = posts[posts.length - 1].published_at || ''; }
  const [hits, top, v] = await Promise.all([hitsFor(posts, lang), cat ? categoryResources(cat.id, lang, 8) : Promise.resolve([]), cardViewer(me, posts)]);

  const grid = (
    <div className="ctiles">
      {cats.map(c => {
        const [c1, c2] = paletteFor(c.id);
        return (
          <a key={c.id} className="ctile" href={`${P}/kashf/?b=${c.id}`} aria-current={c.id === cat?.id ? 'page' : undefined} style={{ ['--c1' as string]: c1, ['--c2' as string]: c2 }}>
            <span className="ctile-ico" aria-hidden="true"><i className={'fa-solid ' + c.icon} /></span>
            <i className="fa-solid fa-arrow-right ctile-go" aria-hidden="true" />
            <b>{c.title}</b>
            <span className="n">{c.count} {ct(lang, 'resources')}{perCat[c.id] ? <span className="pc">{perCat[c.id]} {ct(lang, 'posts')}</span> : null}</span>
          </a>
        );
      })}
    </div>
  );
  const nf = (n: number) => n.toLocaleString(lang === 'en' ? 'en-US' : 'ru-RU');
  const xstats: { icon: string; n: number; label: string; c: [string, string] }[] = [
    { icon: 'fa-layer-group', n: cats.length, label: ct(lang, 'statCats'), c: ['#8b5cf6', '#6366f1'] },
    { icon: 'fa-globe', n: size, label: ct(lang, 'statResources'), c: ['#06b6d4', '#3b82f6'] },
    { icon: 'fa-pen-nib', n: stats.posts, label: ct(lang, 'statPosts'), c: ['#ec4899', '#f97316'] },
    { icon: 'fa-user-group', n: stats.members, label: ct(lang, 'statMembers'), c: ['#10b981', '#84cc16'] },
  ];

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
            <section className="xhero fade" aria-labelledby="ph">
              <div className="xhero-art" aria-hidden="true">
                <span className="xo xo1" /><span className="xo xo2" />
                <span className="xhero-badge"><i className="fa-solid fa-compass" /></span>
              </div>
              <p className="xhero-hi">{me ? <>{ct(lang, 'hello')}, {me.display_name.split(' ')[0]} <span aria-hidden="true">👋</span></> : ct(lang, 'exploreGuest')}</p>
              <h1 id="ph">{ct(lang, 'exploreBig')}</h1>
              <p className="xhero-lead">{ct(lang, 'exploreLead')}</p>
              <form className="xhero-s" action={P + '/qidiruv/'} role="search">
                <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
                <input name="q" type="search" placeholder={ct(lang, 'searchPh')} aria-label={ct(lang, 'searchTitle')} maxLength={60} />
                <button type="submit" aria-label={ct(lang, 'searchTitle')}><i className="fa-solid fa-arrow-right" aria-hidden="true" /></button>
              </form>
            </section>
            <div className="xstats">
              {xstats.map(x => (
                <div key={x.label} className="xstat">
                  <span className="xstat-ico" style={{ background: `linear-gradient(135deg, ${x.c[0]}, ${x.c[1]})` }} aria-hidden="true"><i className={'fa-solid ' + x.icon} /></span>
                  <b>{nf(x.n)}</b><span>{x.label}</span>
                </div>
              ))}
            </div>
            {hot.length ? (
              <section aria-labelledby="hot">
                <h2 id="hot" className="sec"><i className="fa-solid fa-fire" style={{ color: '#f97316' }} aria-hidden="true" /> {ct(lang, 'hot')}</h2>
                <div className="hscroll">
                  {hot.map(r => (
                    <a key={r.key} className="hcard" href={resHref(lang, r.key)}>
                      <ResIcon name={r.name} domain={domainOf(r.url)} logo={r.logo} size={44} />
                      <b>{r.name}</b>
                      <span><i className="fa-regular fa-comment" aria-hidden="true" /> {r.posts} {ct(lang, 'posts')}</span>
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
                <div className="hscroll mrow">
                  {members.map(m => (
                    <a key={m.id} className="mchip" href={userHref(lang, m.username)}>
                      <Avatar name={m.display_name} src={m.avatar_url} size={56} />
                      <b>{m.display_name.split(' ')[0]}</b>
                      <span>@{m.username}</span>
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
