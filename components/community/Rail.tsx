// O'ng ustun: ulashishga chaqiruv, ko'p muhokama qilinayotgan resurslar, yangi a'zolar (haqiqiy ma'lumot).
import Avatar from './Avatar';
import ResIcon from './ResIcon';
import { resHref, userHref } from './PostCard';
import { ct } from '@/lib/community/texts';
import { domainOf } from '@/lib/community/url';
import { PREFIX, type Lang } from '@/lib/i18n/core';
import { hotResources, newMembers, siteInfo } from '@/lib/server/community';

export default async function Rail({ lang }: { lang: Lang }) {
  const [hot, members, site] = await Promise.all([hotResources(lang, 6), newMembers(6), siteInfo()]);
  return (
    <aside className="rail" aria-label={ct(lang, 'navExplore')}>
      <div className="card cta">
        <b>{ct(lang, 'shareCta')}</b>
        <p>{ct(lang, 'shareCtaSub')}</p>
        <a className="btn" href={PREFIX[lang] + '/yangi/'}><i className="fa-solid fa-plus" aria-hidden="true" />{ct(lang, 'navNew')}</a>
      </div>
      {site.test ? <div className="note"><i className="fa-solid fa-flask" aria-hidden="true" />{ct(lang, 'testSite')}</div> : null}
      {hot.length ? (
        <div className="card box">
          <h3>{ct(lang, 'hot')}</h3>
          <div className="mini">
            {hot.map(r => (
              <a key={r.key} href={resHref(lang, r.key)}>
                <ResIcon name={r.name} domain={domainOf(r.url)} logo={r.logo} size={36} />
                <span className="t"><b>{r.name}</b><span>{r.posts} {ct(lang, 'posts')} · {r.catName}</span></span>
              </a>
            ))}
          </div>
        </div>
      ) : null}
      {members.length ? (
        <div className="card box">
          <h3>{ct(lang, 'newMembers')}</h3>
          <div className="mini">
            {members.map(m => (
              <a key={m.id} href={userHref(lang, m.username)}>
                <Avatar name={m.display_name} src={m.avatar_url} size={34} />
                <span className="t"><b>{m.display_name}</b><span>@{m.username}</span></span>
              </a>
            ))}
          </div>
        </div>
      ) : null}
    </aside>
  );
}
