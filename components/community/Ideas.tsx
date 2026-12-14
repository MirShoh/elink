// Bo'sh lenta: katalogdan "shu sayt haqida yozing" g'oyalari (haqiqiy resurslar, havola ulashish formasiga olib boradi)
import ResIcon from './ResIcon';
import { ct } from '@/lib/community/texts';
import { domainOf } from '@/lib/community/url';
import { PREFIX, type Lang } from '@/lib/i18n/core';
import { shareIdeas } from '@/lib/server/community';

export default async function Ideas({ lang }: { lang: Lang }) {
  const ideas = await shareIdeas(lang, 6);
  if (!ideas.length) return null;
  const P = PREFIX[lang];
  return (
    <section className="card ideas fade" aria-labelledby="ideas-t">
      <div className="ideas-h">
        <span className="ideas-ico" aria-hidden="true"><i className="fa-solid fa-lightbulb" /></span>
        <div><h2 id="ideas-t">{ct(lang, 'ideasTitle')}</h2><p>{ct(lang, 'ideasSub')}</p></div>
      </div>
      <div className="ideas-g">
        {ideas.map(r => (
          <a key={r.key} className="idea" href={`${P}/yangi/?u=${encodeURIComponent(r.url)}`}>
            <ResIcon name={r.name} domain={domainOf(r.url)} logo={r.logo} size={40} />
            <span className="idea-t"><b>{r.name}</b><span>{r.catName}</span></span>
            <span className="idea-go"><i className="fa-solid fa-pen" aria-hidden="true" />{ct(lang, 'writeAbout')}</span>
          </a>
        ))}
      </div>
    </section>
  );
}
