// Moderatsiya paneli (faqat moderator/admin): navbat, shikoyatlar, yashirilganlar, jurnal
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isLang, PREFIX, type Lang } from '@/lib/i18n/core';
import { currentUser } from '@/lib/server/auth';
import { hitsFor, isMod, modCounts, modHiddenComments, modHiddenPosts, modLog, modQueue, modReports } from '@/lib/server/community';
import { ago, ct } from '@/lib/community/texts';
import PostCard, { postHref, userHref } from '@/components/community/PostCard';
import PageHead from '@/components/community/PageHead';
import ModButtons from '@/components/community/ModButtons';
import Avatar from '@/components/community/Avatar';

type Props = { params: Promise<{ lang: string }>; searchParams: Promise<{ tab?: string }> };
const TABS = ['navbat', 'shikoyatlar', 'yashirin', 'jurnal'] as const;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  const l: Lang = isLang(lang) ? lang : 'uz';
  return { title: `${ct(l, 'modTitle')} — ${ct(l, 'brand')}`, robots: 'noindex' };
}

export default async function ModerationPage({ params, searchParams }: Props) {
  const { lang: l } = await params;
  const lang: Lang = isLang(l) ? l : 'uz';
  const me = await currentUser();
  if (!isMod(me)) notFound();
  const t = (await searchParams).tab;
  const tab = (TABS as readonly string[]).includes(String(t)) ? (t as typeof TABS[number]) : 'navbat';
  const P = PREFIX[lang];
  const base = P + '/moderatsiya/';
  const counts = await modCounts();

  let body: React.ReactNode = null;
  if (tab === 'navbat') {
    const posts = await modQueue();
    const hits = await hitsFor(posts, lang);
    body = posts.length ? (
      <div className="feed">
        {posts.map(p => {
          const hit = hits[p.url_key];
          return (
            <div key={p.id} className="mod-item">
              <PostCard post={p} lang={lang} hit={hit} />
              <div className="card mod-box">
                {!hit ? <p className="mod-meta"><span className="chip chip-acc"><i className="fa-solid fa-seedling" aria-hidden="true" />{ct(lang, 'modNotInCat')}</span>
                  {p.meta?.site_title ? <> {ct(lang, 'modSiteTitle')}: <b>{p.meta.site_title}</b></> : null}
                  {p.meta?.site_desc ? <><br /><small>{p.meta.site_desc}</small></> : null}</p> : null}
                <ModButtons lang={lang} kind="post" id={p.id} acts={hit ? ['approve', 'reject'] : ['approve', 'approve_catalog', 'reject']} />
              </div>
            </div>
          );
        })}
      </div>
    ) : <Empty icon="fa-inbox" text={ct(lang, 'modEmptyQ')} />;
  } else if (tab === 'shikoyatlar') {
    const reps = await modReports();
    body = reps.length ? (
      <div className="card notes">
        {reps.map(r => (
          <div key={r.id} className="note-i" style={{ alignItems: 'flex-start', flexWrap: 'wrap' }}>
            <span className="note-ico" style={{ background: '#b45309' }} aria-hidden="true"><i className="fa-solid fa-flag" /></span>
            <span className="t">
              <q>{r.reason}</q>
              <small>{ct(lang, 'reportedBy')}: {r.reporter ? <a href={userHref(lang, r.reporter.username)}>@{r.reporter.username}</a> : '—'} · {ago(lang, r.created_at)}</small>
              <span className="mod-target">
                {r.post ? <><i className="fa-regular fa-file-lines" aria-hidden="true" /> <a href={postHref(lang, r.post.id)}>{r.post.title}</a> <span className="chip">{r.post.status}</span></> : null}
                {r.comment ? <><i className="fa-regular fa-comment" aria-hidden="true" /> {ct(lang, 'aComment')}: <a href={`${postHref(lang, r.comment.post_id)}#c${r.comment.id}`}>{r.comment.body.slice(0, 140)}</a> <span className="chip">{r.comment.status}</span></> : null}
                {r.target ? <><i className="fa-regular fa-user" aria-hidden="true" /> {ct(lang, 'aUser')}: <a href={userHref(lang, r.target.username)}>@{r.target.username}</a> {r.target.status === 'banned' ? <span className="chip chip-warn">{ct(lang, 'banned')}</span> : null}</> : null}
              </span>
              <span style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                {r.post && r.post.status === 'published' ? <ModButtons lang={lang} kind="post" id={r.post.id} acts={['hide']} /> : null}
                {r.comment && r.comment.status === 'published' ? <ModButtons lang={lang} kind="comment" id={r.comment.id} acts={['hide']} /> : null}
                {r.target && r.target.status === 'active' && r.target.role === 'user' ? <ModButtons lang={lang} kind="user" id={r.target.id} acts={['ban']} /> : null}
                <ModButtons lang={lang} kind="report" id={r.id} acts={['resolve', 'dismiss']} />
              </span>
            </span>
          </div>
        ))}
      </div>
    ) : <Empty icon="fa-flag" text={ct(lang, 'modEmptyR')} />;
  } else if (tab === 'yashirin') {
    const [posts, comments] = await Promise.all([modHiddenPosts(), modHiddenComments()]);
    const hits = await hitsFor(posts, lang);
    body = posts.length || comments.length ? (
      <>
        {posts.length ? <div className="feed">{posts.map(p => (
          <div key={p.id} className="mod-item">
            <PostCard post={p} lang={lang} hit={hits[p.url_key]} />
            <div className="card mod-box"><ModButtons lang={lang} kind="post" id={p.id} acts={['restore']} /></div>
          </div>
        ))}</div> : null}
        {comments.length ? (
          <div className="card notes" style={{ marginTop: 14 }}>
            {comments.map(c => (
              <div key={c.id} className="note-i" style={{ flexWrap: 'wrap' }}>
                <Avatar name={c.user.display_name} src={c.user.avatar_url} size={36} />
                <span className="t"><b>@{c.user.username}</b> — {c.body.slice(0, 200)}<small><a href={postHref(lang, c.post_id)}>{ct(lang, 'openItem')}</a> · {ago(lang, c.created_at)}</small></span>
                <ModButtons lang={lang} kind="comment" id={c.id} acts={['restore']} />
              </div>
            ))}
          </div>
        ) : null}
      </>
    ) : <Empty icon="fa-eye-slash" text={ct(lang, 'modEmptyH')} />;
  } else {
    const rows = await modLog();
    body = rows.length ? (
      <div className="card notes">
        {rows.map(r => (
          <div key={r.id} className="note-i">
            {r.moderator ? <Avatar name={r.moderator.display_name} src={r.moderator.avatar_url} size={32} /> : null}
            <span className="t">
              <b>@{r.moderator?.username || '—'}</b> · <code>{r.action}</code> · {r.target_type} #{r.target_id}
              {r.target_type === 'post' ? <> · <a href={postHref(lang, r.target_id)}>{ct(lang, 'openItem')}</a></> : null}
              <small>{r.note ? r.note + ' · ' : ''}{ago(lang, r.created_at)}</small>
            </span>
          </div>
        ))}
      </div>
    ) : <Empty icon="fa-clock-rotate-left" text={ct(lang, 'modEmptyL')} />;
  }

  const label = (x: typeof TABS[number]) => x === 'navbat' ? `${ct(lang, 'modQueue')}${counts.queue ? ` (${counts.queue})` : ''}`
    : x === 'shikoyatlar' ? `${ct(lang, 'modReports')}${counts.reports ? ` (${counts.reports})` : ''}`
    : x === 'yashirin' ? ct(lang, 'modHidden') : ct(lang, 'modLog');

  return (
    <main id="main" className="main main-wide">
      <PageHead id="mh" title={ct(lang, 'modTitle')} icon="fa-shield-halved" colors={['#0f766e', '#5b3df5']} lead={ct(lang, 'modLead')}
        stats={[{ n: counts.queue, label: ct(lang, 'modQueue') }, { n: counts.reports, label: ct(lang, 'modReports') }]} />
      <nav className="ptabs" aria-label={ct(lang, 'modTitle')}>
        {TABS.map(x => <a key={x} href={x === 'navbat' ? base : `${base}?tab=${x}`} aria-current={tab === x ? 'page' : undefined}>{label(x)}</a>)}
      </nav>
      {body}
    </main>
  );
}

function Empty({ icon, text }: { icon: string; text: string }) {
  return <div className="card empty"><span className="empty-ico" aria-hidden="true"><i className={'fa-solid ' + icon} /></span><p>{text}</p></div>;
}
