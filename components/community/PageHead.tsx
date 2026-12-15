// Sahifa sarlavhasi: rangli muqova + ikonka/rasm + nom, tavsif, sonlar va tugmalar (Kashf, bo'lim, resurs, profil, ulashish)
import type { ReactNode } from 'react';

export type HeadStat = { n: number | string; label: string; id?: string };

export default function PageHead({ id, title, sub, lead, icon, media, colors, stats, actions, chips }: {
  id: string; title: string; sub?: ReactNode; lead?: ReactNode; icon?: string; media?: ReactNode;
  colors: [string, string]; stats?: HeadStat[]; actions?: ReactNode; chips?: ReactNode;
}) {
  return (
    <section className="card phead fade" aria-labelledby={id}>
      <div className="phead-cover" aria-hidden="true" style={{ background: `linear-gradient(120deg, ${colors[0]}, ${colors[1]})` }}><span className="xo xo1" /><span className="xo xo2" /></div>
      <div className="phead-in">
        <div className="phead-media">
          {media || <span className="phead-ico" style={{ background: `linear-gradient(135deg, ${colors[0]}, ${colors[1]})` }}><i className={'fa-solid ' + (icon || 'fa-compass')} aria-hidden="true" /></span>}
        </div>
        {actions ? <div className="phead-act">{actions}</div> : null}
        <h1 id={id}>{title}</h1>
        {sub ? <div className="phead-sub">{sub}</div> : null}
        {lead ? <p className="phead-lead">{lead}</p> : null}
        {chips ? <div className="phead-chips">{chips}</div> : null}
        {stats?.length ? (
          <div className="phead-stats">
            {stats.map(s => <div key={s.label}><b id={s.id}>{typeof s.n === 'number' ? s.n.toLocaleString('ru-RU') : s.n}</b><span>{s.label}</span></div>)}
          </div>
        ) : null}
      </div>
    </section>
  );
}
