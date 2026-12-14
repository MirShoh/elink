// Profil: ism, rasm, bio, obunachilar soni, postlar (o'z profilida moderatsiyadagilari ham)
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isLang, PREFIX, type Lang } from '@/lib/i18n/core';
import { currentUser } from '@/lib/server/auth';
import { followCounts, hitsFor, userByName, userPosts } from '@/lib/server/community';
import { ct } from '@/lib/community/texts';
import Avatar from '@/components/community/Avatar';
import PostCard from '@/components/community/PostCard';
import Rail from '@/components/community/Rail';
import PageHead from '@/components/community/PageHead';
import { paletteFor } from '@/lib/catalog/util';

type Props = { params: Promise<{ lang: string; username: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, username } = await params;
  const l: Lang = isLang(lang) ? lang : 'uz';
  const u = await userByName(username);
  return { title: u ? `${u.display_name} (@${u.username}) — ${ct(l, 'brand')}` : ct(l, 'notFound') };
}

export default async function ProfilePage({ params }: Props) {
  const { lang: l, username } = await params;
  const lang: Lang = isLang(l) ? l : 'uz';
  const [u, me] = await Promise.all([userByName(username), currentUser()]);
  if (!u || (u.status === 'banned' && me?.id !== u.id)) notFound();
  const own = me?.id === u.id;
  const [posts, fc] = await Promise.all([userPosts(u.id, own), followCounts(u.id)]);
  const hits = await hitsFor(posts, lang);
  const joined = new Date(u.created_at).toLocaleDateString(lang === 'uz' ? 'uz-UZ' : lang === 'ru' ? 'ru-RU' : 'en-GB', { month: 'long', year: 'numeric', timeZone: 'Asia/Tashkent' });
  const pub = posts.filter(p => p.status === 'published').length;
  return (
    <>
      <main id="main" className="main">
        <PageHead id="un" title={u.display_name} colors={paletteFor(u.username)} media={<Avatar name={u.display_name} src={u.avatar_url} size={84} />}
          sub={<>@{u.username}{u.role !== 'user' ? <span className="chip chip-acc">{u.role}</span> : null}</>}
          lead={u.bio || undefined}
          chips={<span className="chip"><i className="fa-regular fa-calendar" aria-hidden="true" />{ct(lang, 'joined')} {joined}</span>}
          stats={[{ n: pub, label: ct(lang, 'posts') }, { n: fc.followers, label: ct(lang, 'followers') }, { n: fc.following, label: ct(lang, 'followingN') }]}
          actions={own ? <a className="btn btn-sm" href={`${PREFIX[lang]}/kirish/?qaytish=${encodeURIComponent(`${PREFIX[lang]}/u/${u.username}/`)}`}><i className="fa-solid fa-gear" aria-hidden="true" />{ct(lang, 'account')}</a> : undefined} />
        {own ? <p className="sub" style={{ margin: '-6px 4px 14px', fontSize: 13, color: 'var(--mute)' }}>{ct(lang, 'editHint')}</p> : null}
        <h2 className="sec">{own ? ct(lang, 'myPosts') : ct(lang, 'userPosts')}</h2>
        {posts.length ? <div className="feed">{posts.map(p => <PostCard key={p.id} post={p} lang={lang} hit={hits[p.url_key]} />)}</div>
          : <div className="card empty"><span className="empty-ico" aria-hidden="true"><i className="fa-regular fa-paper-plane" /></span><p>{ct(lang, 'noUserPosts')}</p>{own ? <a className="btn btn-acc" href={PREFIX[lang] + '/yangi/'}>{ct(lang, 'navNew')}</a> : null}</div>}
      </main>
      <Rail lang={lang} />
    </>
  );
}
