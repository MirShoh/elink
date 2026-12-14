// Lenta tepasidagi blok: salomlashish, umumiy sonlar (bazadan), asosiy tugmalar
import Avatar from './Avatar';
import { ct } from '@/lib/community/texts';
import { PREFIX, type Lang } from '@/lib/i18n/core';
import type { SessionUser } from '@/lib/server/auth';
import { communityStats } from '@/lib/server/community';

const fmt = (n: number, lang: Lang) => n.toLocaleString(lang === 'en' ? 'en-US' : 'ru-RU');

export default async function FeedHero({ lang, me }: { lang: Lang; me: SessionUser | null }) {
  const st = await communityStats();
  const P = PREFIX[lang];
  return (
    <section className="hero2" aria-labelledby="hero-t">
      <div className="hero2-glow" aria-hidden="true" />
      <div className="hero2-top">
        {me ? <Avatar name={me.display_name} src={me.avatar_url} size={44} /> : <span className="hero2-badge" aria-hidden="true"><i className="fa-solid fa-users" /></span>}
        <div>
          <h1 id="hero-t">{me ? `${ct(lang, 'hello')}, ${me.display_name.split(' ')[0]}!` : ct(lang, 'heroGuest')}</h1>
          <p>{me ? ct(lang, 'heroMe') : ct(lang, 'heroLead')}</p>
        </div>
      </div>
      <div className="hero2-stats">
        <div><b>{fmt(st.members, lang)}</b><span>{ct(lang, 'statMembers')}</span></div>
        <div><b>{fmt(st.posts, lang)}</b><span>{ct(lang, 'statPosts')}</span></div>
        <div><b>{fmt(st.resources, lang)}</b><span>{ct(lang, 'statResources')}</span></div>
      </div>
      <div className="hero2-act">
        <a className="btn btn-lime" href={P + '/yangi/'}><i className="fa-solid fa-plus" aria-hidden="true" />{ct(lang, 'navNew')}</a>
        {me ? <a className="btn btn-ghost" href={P + '/kashf/'}><i className="fa-solid fa-compass" aria-hidden="true" />{ct(lang, 'navExplore')}</a>
          : <a className="btn btn-ghost" href={`${P}/kirish/?qaytish=${encodeURIComponent(P + '/')}`}><i className="fa-solid fa-right-to-bracket" aria-hidden="true" />{ct(lang, 'join')}</a>}
      </div>
    </section>
  );
}
