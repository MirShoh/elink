// Resurs sahifasi: katalogdagi ma'lumot (nom, tavsif, bo'lim) + shu resurs haqidagi postlar
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isLang, PREFIX, type Lang } from '@/lib/i18n/core';
import { catalogHit, hitsFor, refOf, resourcePosts } from '@/lib/server/community';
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
  const hits = await hitsFor(d.posts, lang);
  return (
    <>
      <main id="main" className="main">
        {sp.ok === '1' ? <div className="msg msg-ok fade" role="status" style={{ marginBottom: 14 }}><i className="fa-solid fa-circle-check" aria-hidden="true" />{ct(lang, 'okPublished')}</div> : null}
        <section className="card hero" aria-labelledby="rn">
          <ResIcon name={name} domain={domain} logo={d.hit?.logo} size={72} />
          <div className="hero-t">
            <h1 id="rn">{name}</h1>
            <div className="sub">{domain}{d.hit ? ' · ' + d.hit.catName : ''}</div>
            {d.hit?.desc ? <p>{d.hit.desc}</p> : null}
            <div className="stats">
              {d.hit ? <span className="chip chip-lime"><i className="fa-solid fa-circle-check" aria-hidden="true" />{ct(lang, 'inCatalog')}</span> : <span className="chip chip-acc">{ct(lang, 'newResource')}</span>}
              <span><b>{d.posts.length}</b> {ct(lang, 'posts')}</span>
            </div>
          </div>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <a className="btn btn-ink" href={url} target="_blank" rel="nofollow ugc noopener noreferrer"><i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" />{ct(lang, 'open')}</a>
            <a className="btn btn-acc" href={`${P}/yangi/?u=${encodeURIComponent(url)}`}><i className="fa-solid fa-pen" aria-hidden="true" />{ct(lang, 'shareThis')}</a>
          </div>
        </section>
        <h2 className="sec">{ct(lang, 'resourcePosts')}</h2>
        {d.posts.length ? <div className="feed">{d.posts.map(p => <PostCard key={p.id} post={p} lang={lang} hit={hits[p.url_key]} showRes={false} />)}</div>
          : <div className="card empty"><i className="fa-regular fa-comments" aria-hidden="true" /><p>{ct(lang, 'noResourcePosts')}</p></div>}
      </main>
      <Rail lang={lang} />
    </>
  );
}
