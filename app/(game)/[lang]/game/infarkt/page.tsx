// /game/infarkt/ — "Infarktga qizil kartochka" hikoya-o'yini (faqat o'zbekcha). Havola bilan tarqatiladi, qidiruvga chiqmaydi.
import { notFound } from 'next/navigation';
import Game from '@/components/infarkt/Game';
import '@/components/infarkt/infarkt.css';

// Sahifa bir marta yig'iladi va hammaga tayyor holda beriladi (yuzlab talaba birdan kirsa ham). INFARKT sozlamasini proxy.ts tekshiradi
export const dynamicParams = false;
export const generateStaticParams = () => [{ lang: 'uz' }];
export const metadata = { title: 'Infarktga qizil kartochka | Turon University', icons: { icon: '/images/turon/icon.png', apple: '/images/turon/icon.png' }, description: "Turon University: yoshlar uchun interaktiv hikoya: yurakni asrash, infarkt alomatlari va 103 ga qo'ng'iroq.", robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  if ((await params).lang !== 'uz') notFound();
  return <Game />;
}
