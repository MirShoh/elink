// Resurs sahifasi: katalogdagi ma'lumot (nom, tavsif, bo'lim) + shu resurs haqidagi postlar
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isLang, PREFIX, type Lang } from '@/lib/i18n/core';
import { cardViewer, catalogHit, categoryResources, hitsFor, refOf, resourcePosts } from '@/lib/server/community';
import { currentUser } from '@/lib/server/auth';
import { paletteFor } from '@/lib/catalog/util';
import PageHead from '@/components/community/PageHead';
import { resHref } from '@/components/community/PostCard';
import { ct } from '@/lib/community/texts';
import { domainOf } from '@/lib/community/url';
import PostCard from '@/components/community/PostCard';
import ResIcon from '@/components/community/ResIcon';
import Rail from '@/components/community/Rail';

type Props = { params: Promise<{ lang: string }>; searchParams: Promise<{ k?: string; ok?: string }> };

async function load(lang: Lang, k: string | undefined) {
  const key = String(k || '').slice(0, 500);
  if (!key) return null;
  const [hit, ref, posts] = await Promise.all([catalogHit(key, lang), refOf(key), resourcePosts(key)]);
  if (!hit && !(ref && posts.length)) return null;   // katalogda yo'q va tasdiqlangan posti yo'q — sahifa yo'q
  return { key, hit, ref, posts };
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { lang } = await params;
  const l: Lang = isLang(lang) ? lang : 'uz';
  const d = await load(l, (await searchParams).k);
  if (!d) return { title: ct(l, 'notFound') };
  return { title: `${d.hit ? d.hit.name : d.ref?.name} — ${ct(l, 'brand')}`, description: d.hit?.desc || undefined };
}

export default async function ResourcePage({ params, searchParams }: Props) {
  const { lang: l } = await params;
  const lang: Lang = isLang(l) ? l : 'uz';
  const sp = await searchParams;
  const d = await load(lang, sp.k);
  if (!d) notFound();
  const P = PREFIX[lang];
  const url = d.hit ? d.hit.url : d.posts[0].url;
  const name = d.hit ? d.hit.name : d.ref?.name || d.key;
  const domain = domainOf(url);
  const [hits, more, v] = await Promise.all([hitsFor(d.posts, lang), d.hit ? categoryResources(d.hit.catId, lang, 9) : Promise.resolve([]), currentUser().then(me => cardViewer(me, d.posts))]);
  const related = more.filter(r => r.key !== d.key).slice(0, 6);
  return (
    <>
      <main id="main" className="main">
        {sp.ok === '1' ? <div className="msg msg-ok fade" role="status" style={{ marginBottom: 14 }}><i className="fa-solid fa-circle-check" aria-hidden="true" />{ct(lang, 'okPublished')}</div> : null}
        <PageHead id="rn" title={name} colors={paletteFor(name)} media={<ResIcon name={name} domain={domain} logo={d.hit?.logo} size={72} />}
          sub={<>{domain}{d.hit ? <> · <a href={`${P}/kashf/?b=${d.hit.catId}`} style={{ color: 'var(--acc)', fontWeight: 700 }}>{d.hit.catName}</a></> : null}</>}
          lead={d.hit?.desc || undefined}
          chips={d.hit ? <span className="chip chip-lime"><i className="fa-solid fa-circle-check" aria-hidden="true" />{ct(lang, 'inCatalog')}</span> : <span className="chip chip-acc">{ct(lang, 'newResource')}</span>}
          stats={[{ n: d.posts.length, label: ct(lang, 'posts') }, { n: d.posts.reduce((a, p) => a + p.like_count, 0), label: ct(lang, 'likes') }, { n: d.posts.reduce((a, p) => a + p.comment_count, 0), label: ct(lang, 'comments') }]}
          actions={<>
            <a className="btn btn-sm btn-ink" href={url} target="_blank" rel="nofollow ugc noopener noreferrer"><i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" />{ct(lang, 'open')}</a>
            <a className="btn btn-sm btn-acc" href={`${P}/yangi/?u=${encodeURIComponent(url)}`}><i className="fa-solid fa-pen" aria-hidden="true" />{ct(lang, 'shareThis')}</a>
          </>} />
        <h2 className="sec">{ct(lang, 'resourcePosts')}</h2>
        {d.posts.length ? <div className="feed">{d.posts.map(p => <PostCard key={p.id} post={p} lang={lang} hit={hits[p.url_key]} showRes={false} v={v} />)}</div>
          : <div className="card empty"><span className="empty-ico" aria-hidden="true"><i className="fa-regular fa-comments" /></span><p>{ct(lang, 'noResourcePosts')}</p><a className="btn btn-acc" href={`${P}/yangi/?u=${encodeURIComponent(url)}`}><i className="fa-solid fa-pen" aria-hidden="true" />{ct(lang, 'shareThis')}</a></div>}
        {related.length && d.hit ? (
          <section className="card ideas" aria-labelledby="rel">
            <div className="ideas-h">
              <span className="ideas-ico" aria-hidden="true"><i className="fa-solid fa-layer-group" /></span>
              <div><h2 id="rel">{d.hit.catName}</h2><p>{ct(lang, 'catTop')}</p></div>
            </div>
            <div className="ideas-g">
              {related.map(r => (
                <a key={r.key} className="idea" href={resHref(lang, r.key)}>
                  <ResIcon name={r.name} domain={domainOf(r.url)} logo={r.logo} size={40} />
                  <span className="idea-t"><b>{r.name}</b><span>{domainOf(r.url)}</span></span>
                  <span className="idea-go"><i className="fa-solid fa-arrow-right" aria-hidden="true" />{ct(lang, 'view')}</span>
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
