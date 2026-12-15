// Profil: ism, rasm, bio, obuna tugmasi, sonlar; postlar (o'z profilida moderatsiyadagilari ham) va saqlanganlar (faqat o'ziga)
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isLang, PREFIX, type Lang } from '@/lib/i18n/core';
import { currentUser } from '@/lib/server/auth';
import { cardViewer, followCounts, hitsFor, isFollowing, isMod, savedPosts, userByName, userPosts } from '@/lib/server/community';
import ReportButton from '@/components/community/ReportButton';
import ModButtons from '@/components/community/ModButtons';
import { ct } from '@/lib/community/texts';
import Avatar from '@/components/community/Avatar';
import PostCard from '@/components/community/PostCard';
import Rail from '@/components/community/Rail';
import PageHead from '@/components/community/PageHead';
import FollowButton from '@/components/community/FollowButton';
import { paletteFor } from '@/lib/catalog/util';

type Props = { params: Promise<{ lang: string; username: string }>; searchParams: Promise<{ tab?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, username } = await params;
  const l: Lang = isLang(lang) ? lang : 'uz';
  const u = await userByName(username);
  return { title: u ? `${u.display_name} (@${u.username}) — ${ct(l, 'brand')}` : ct(l, 'notFound') };
}

export default async function ProfilePage({ params, searchParams }: Props) {
  const { lang: l, username } = await params;
  const lang: Lang = isLang(l) ? l : 'uz';
  const [u, me] = await Promise.all([userByName(username), currentUser()]);
  const mod = isMod(me);
  if (!u || (u.status === 'banned' && me?.id !== u.id && !mod)) notFound();
  const own = me?.id === u.id;
  const tab = own && (await searchParams).tab === 'saqlangan' ? 'saqlangan' : '';
  const P = PREFIX[lang];
  const base = `${P}/u/${u.username}/`;
  const [mine, saved, fc, following] = await Promise.all([
    userPosts(u.id, own), tab ? savedPosts(u.id) : Promise.resolve([]), followCounts(u.id), isFollowing(me, u.id),
  ]);
  const posts = tab ? saved : mine;
  const [hits, v] = await Promise.all([hitsFor(posts, lang), cardViewer(me, posts)]);
  const joined = new Date(u.created_at).toLocaleDateString(lang === 'uz' ? 'uz-UZ' : lang === 'ru' ? 'ru-RU' : 'en-GB', { month: 'long', year: 'numeric', timeZone: 'Asia/Tashkent' });
  const pub = mine.filter(p => p.status === 'published').length;
  return (
    <>
      <main id="main" className="main">
        <PageHead id="un" title={u.display_name} colors={paletteFor(u.username)} media={<Avatar name={u.display_name} src={u.avatar_url} size={84} />}
          sub={<>@{u.username}{u.role !== 'user' ? <span className="chip chip-acc">{u.role}</span> : null}</>}
          lead={u.bio || undefined}
          chips={<span className="chip"><i className="fa-regular fa-calendar" aria-hidden="true" />{ct(lang, 'joined')} {joined}</span>}
          stats={[{ n: pub, label: ct(lang, 'posts') }, { n: fc.followers, label: ct(lang, 'followers'), id: 'followers-n' }, { n: fc.following, label: ct(lang, 'followingN') }]}
          actions={own
            ? <>
                <a className="btn btn-sm" href={P + '/sozlamalar/'}><i className="fa-solid fa-pen" aria-hidden="true" />{ct(lang, 'editProfile')}</a>
                <form method="post" action="/api/auth/logout"><input type="hidden" name="qaytish" value={P + '/'} />
                  <button className="btn btn-sm" type="submit" aria-label={ct(lang, 'logout')} title={ct(lang, 'logout')}><i className="fa-solid fa-arrow-right-from-bracket" aria-hidden="true" /><span className="hide-m">{ct(lang, 'logout')}</span></button></form>
              </>
            : <>
                <FollowButton lang={lang} userId={u.id} following={following} signedIn={!!me} loginHref={`${P}/kirish/?qaytish=${encodeURIComponent(base)}`} />
                <ReportButton lang={lang} target={{ user: u.id }} signedIn={!!me} loginHref={`${P}/kirish/?qaytish=${encodeURIComponent(base)}`} variant="btn" />
              </>} />
        {mod && !own && u.role !== 'admin' ? (
          <div className="mod-bar" style={{ margin: '-4px 0 14px' }}><b><i className="fa-solid fa-shield-halved" aria-hidden="true" /> {ct(lang, 'modTitle')}</b>
            {u.status === 'banned' ? <span className="chip chip-warn">{ct(lang, 'banned')}</span> : null}
            <ModButtons lang={lang} kind="user" id={u.id} acts={u.status === 'banned' ? ['unban'] : ['ban']} />
          </div>
        ) : null}
        {own ? (
          <nav className="ptabs" aria-label={ct(lang, 'navProfile')}>
            <a href={base} aria-current={!tab ? 'page' : undefined}>{ct(lang, 'myPosts')}</a>
            <a href={base + '?tab=saqlangan'} aria-current={tab ? 'page' : undefined}><i className="fa-solid fa-bookmark" aria-hidden="true" /> {ct(lang, 'savedTab')}</a>
          </nav>
        ) : <h2 className="sec">{ct(lang, 'userPosts')}</h2>}
        {posts.length ? <div className="feed">{posts.map(p => <PostCard key={p.id} post={p} lang={lang} hit={hits[p.url_key]} v={v} />)}</div>
          : (
            <div className="card empty">
              <span className="empty-ico" aria-hidden="true"><i className={tab ? 'fa-regular fa-bookmark' : 'fa-regular fa-paper-plane'} /></span>
              <p>{tab ? ct(lang, 'noSaved') : ct(lang, 'noUserPosts')}</p>
              {own && !tab ? <a className="btn btn-acc" href={P + '/yangi/'}>{ct(lang, 'navNew')}</a> : null}
            </div>
          )}
      </main>
      <Rail lang={lang} />
    </>
  );
}
