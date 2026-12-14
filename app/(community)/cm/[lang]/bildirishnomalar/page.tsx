// Bildirishnomalar: kim yoqtirdi, izoh yozdi, javob berdi, obuna bo'ldi. Sahifa ochilganda o'qilgan deb belgilanadi.
import type { Metadata } from 'next';
import { isLang, PREFIX, type Lang } from '@/lib/i18n/core';
import { currentUser } from '@/lib/server/auth';
import { notificationsOf, type Note } from '@/lib/server/community';
import { ago, ct, type CmKey } from '@/lib/community/texts';
import Avatar from '@/components/community/Avatar';
import PageHead from '@/components/community/PageHead';
import MarkRead from '@/components/community/MarkRead';
import Rail from '@/components/community/Rail';

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  const l: Lang = isLang(lang) ? lang : 'uz';
  return { title: `${ct(l, 'notifTitle')} — ${ct(l, 'brand')}`, robots: 'noindex' };
}

const KIND: Record<Note['kind'], { k: CmKey; icon: string; bg: string }> = {
  like: { k: 'nLike', icon: 'fa-heart', bg: '#e11d48' },
  comment: { k: 'nComment', icon: 'fa-comment', bg: '#5b3df5' },
  reply: { k: 'nReply', icon: 'fa-reply', bg: '#0891b2' },
  follow: { k: 'nFollow', icon: 'fa-user-plus', bg: '#16a34a' },
  post_published: { k: 'nPublished', icon: 'fa-circle-check', bg: '#65a30d' },
  post_rejected: { k: 'nRejected', icon: 'fa-circle-xmark', bg: '#b45309' },
};

export default async function NotificationsPage({ params }: Props) {
  const { lang: l } = await params;
  const lang: Lang = isLang(l) ? l : 'uz';
  const P = PREFIX[lang];
  const me = await currentUser();
  const notes = me ? await notificationsOf(me.id) : [];
  const unread = notes.filter(n => !n.read_at).length;
  return (
    <>
      <main id="main" className="main">
        <PageHead id="nh" title={ct(lang, 'notifTitle')} icon="fa-bell" colors={['#f43f5e', '#f59e0b']} />
        {!me ? (
          <div className="card empty">
            <span className="empty-ico" aria-hidden="true"><i className="fa-regular fa-bell" /></span>
            <p>{ct(lang, 'signInToAct')}</p>
            <a className="btn btn-ink" href={`${P}/kirish/?qaytish=${encodeURIComponent(P + '/bildirishnomalar/')}`}>{ct(lang, 'signIn')}</a>
          </div>
        ) : notes.length ? (
          <div className="card notes">
            {notes.map(n => {
              const k = KIND[n.kind];
              const gone = n.post && n.post.status !== 'published';
              const href = n.post_id && !gone ? `${P}/p/${n.post_id}/${n.comment_id ? '#c' + n.comment_id : ''}` : n.actor ? `${P}/u/${n.actor.username}/` : me ? `${P}/u/${me.username}/` : P + '/';
              return (
                <a key={n.id} className={'note-i' + (n.read_at ? '' : ' unread')} href={href}>
                  {n.actor ? <Avatar name={n.actor.display_name} src={n.actor.avatar_url} size={40} />
                    : <span className="note-ico" style={{ background: k.bg }} aria-hidden="true"><i className={'fa-solid ' + k.icon} /></span>}
                  <span className="t">
                    {n.actor ? <b>{n.actor.display_name} </b> : null}{ct(lang, k.k)}
                    {n.post ? <> — <q>{n.post.title}</q></> : null}
                    {n.kind === 'post_rejected' && n.post?.meta?.reject_note ? <em style={{ display: 'block', marginTop: 4 }}>{n.post.meta.reject_note}</em> : null}
                    <small><i className={'fa-solid ' + k.icon} style={{ color: k.bg }} aria-hidden="true" /> {ago(lang, n.created_at)}</small>
                  </span>
                  {!n.read_at ? <span className="dot-new" aria-hidden="true" /> : null}
                </a>
              );
            })}
          </div>
        ) : (
          <div className="card empty"><span className="empty-ico" aria-hidden="true"><i className="fa-regular fa-bell" /></span><p>{ct(lang, 'noNotif')}</p></div>
        )}
        {me && unread ? <MarkRead /> : null}
      </main>
      <Rail lang={lang} />
    </>
  );
}
