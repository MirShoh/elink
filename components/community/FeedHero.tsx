// Lenta tepasidagi blok: salomlashish, asosiy tugmalar, umumiy sonlar (bazadan) — Kashf bilan bir uslubda
import { ct } from '@/lib/community/texts';
import { PREFIX, type Lang } from '@/lib/i18n/core';
import type { SessionUser } from '@/lib/server/auth';
import { communityStats } from '@/lib/server/community';

const fmt = (n: number, lang: Lang) => n.toLocaleString(lang === 'en' ? 'en-US' : 'ru-RU');

export default async function FeedHero({ lang, me }: { lang: Lang; me: SessionUser | null }) {
  const st = await communityStats();
  const P = PREFIX[lang];
  const stats: { icon: string; n: number; label: string; c: [string, string] }[] = [
    { icon: 'fa-user-group', n: st.members, label: ct(lang, 'statMembers'), c: ['#10b981', '#84cc16'] },
    { icon: 'fa-pen-nib', n: st.posts, label: ct(lang, 'statPosts'), c: ['#ec4899', '#f97316'] },
    { icon: 'fa-globe', n: st.resources, label: ct(lang, 'statResources'), c: ['#06b6d4', '#3b82f6'] },
  ];
  return (
    <>
      <section className="xhero fade" aria-labelledby="hero-t">
        <div className="xhero-art" aria-hidden="true">
          <span className="xo xo1" /><span className="xo xo2" />
          <span className="xhero-badge"><i className="fa-solid fa-paper-plane" /></span>
        </div>
        <p className="xhero-hi">{me ? <>{ct(lang, 'hello')}, {me.display_name.split(' ')[0]} <span aria-hidden="true">👋</span></> : ct(lang, 'exploreGuest')}</p>
        <h1 id="hero-t">{me ? ct(lang, 'heroMe') : ct(lang, 'heroGuest')}</h1>
        <p className="xhero-lead">{ct(lang, 'heroLead')}</p>
        <div className="xhero-act">
          <a className="btn btn-white" href={P + '/yangi/'}><i className="fa-solid fa-plus" aria-hidden="true" />{ct(lang, 'navNew')}</a>
          {me ? <a className="btn btn-ghost" href={P + '/kashf/'}><i className="fa-solid fa-compass" aria-hidden="true" />{ct(lang, 'navExplore')}</a>
            : <a className="btn btn-ghost" href={`${P}/kirish/?qaytish=${encodeURIComponent(P + '/')}`}><i className="fa-solid fa-right-to-bracket" aria-hidden="true" />{ct(lang, 'join')}</a>}
        </div>
      </section>
      <div className="xstats x3">
        {stats.map(x => (
          <div key={x.label} className="xstat">
            <span className="xstat-ico" style={{ background: `linear-gradient(135deg, ${x.c[0]}, ${x.c[1]})` }} aria-hidden="true"><i className={'fa-solid ' + x.icon} /></span>
            <b>{fmt(x.n, lang)}</b><span>{x.label}</span>
          </div>
        ))}
      </div>
    </>
  );
}
