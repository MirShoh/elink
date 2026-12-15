// Sayt ulashish: havola → katalogda bormi tekshiriladi → post (katalogda bo'lsa darhol, bo'lmasa moderatsiyaga)
import type { Metadata } from 'next';
import { isLang, PREFIX, type Lang } from '@/lib/i18n/core';
import { currentUser } from '@/lib/server/auth';
import { catalogCategories, shareIdeas } from '@/lib/server/community';
import { ct } from '@/lib/community/texts';
import NewPostForm from '@/components/community/NewPostForm';
import Rail from '@/components/community/Rail';
import PageHead from '@/components/community/PageHead';

type Props = { params: Promise<{ lang: string }>; searchParams: Promise<{ u?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  const l: Lang = isLang(lang) ? lang : 'uz';
  return { title: `${ct(l, 'newTitle')} — ${ct(l, 'brand')}`, robots: 'noindex' };
}

export default async function NewPostPage({ params, searchParams }: Props) {
  const { lang: l } = await params;
  const lang: Lang = isLang(l) ? l : 'uz';
  const u = String((await searchParams).u || '').slice(0, 1000);
  const me = await currentUser();
  const P = PREFIX[lang];
  const back = P + '/yangi/' + (u ? '?u=' + encodeURIComponent(u) : '');
  const [cats, ideas] = me ? await Promise.all([catalogCategories(lang).then(cs => cs.map(c => ({ id: c.id, title: c.title }))), shareIdeas(lang, 8)]) : [[], []];
  return (
    <>
      <main id="main" className="main">
        {me ? <NewPostForm lang={lang} cats={cats} initialUrl={u} username={me.username} ideas={ideas.map(r => ({ key: r.key, name: r.name, url: r.url, logo: r.logo, catName: r.catName }))} />
          : (<>
            <PageHead id="nt" title={ct(lang, 'newTitle')} icon="fa-paper-plane" colors={['#7c5cff', '#c026d3']} lead={ct(lang, 'newLead')} />
            <div className="card empty">
              <span className="empty-ico" aria-hidden="true"><i className="fa-solid fa-right-to-bracket" /></span>
              <p>{ct(lang, 'signInToPost')}</p>
              <a className="btn btn-ink" href={`${P}/kirish/?qaytish=${encodeURIComponent(back)}`}>{ct(lang, 'signIn')}</a>
            </div>
          </>)}
      </main>
      <Rail lang={lang} />
    </>
  );
}
