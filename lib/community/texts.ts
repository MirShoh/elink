// Elink Community matnlari (uz / ru / en). Yangi matn qo'shilsa — uchala tilda.
import type { Lang } from '@/lib/i18n/core';

const T = {
  brand: ['Elink Community', 'Elink Community', 'Elink Community'],
  tagline: ["Foydali saytlarni topamiz, baham ko'ramiz, muhokama qilamiz", 'Находим, делимся и обсуждаем полезные сайты', 'Discover, share and discuss useful websites'],
  navFeed: ['Lenta', 'Лента', 'Feed'],
  navExplore: ['Kashf qilish', 'Обзор', 'Explore'],
  navNew: ['Ulashish', 'Поделиться', 'Share'],
  navProfile: ['Profilim', 'Мой профиль', 'My profile'],
  navCatalog: ['elink.uz katalogi', 'Каталог elink.uz', 'elink.uz catalog'],
  catalogSub: ['{n} ta sayt va ilova', '{n} сайтов и приложений', '{n} sites and apps'],
  signIn: ['Kirish', 'Войти', 'Sign in'],
  account: ['Akkaunt', 'Аккаунт', 'Account'],
  theme: ['Mavzuni almashtirish', 'Сменить тему', 'Toggle theme'],
  menu: ['Menyu', 'Меню', 'Menu'],
  lang: ['Til', 'Язык', 'Language'],

  hello: ['Salom', 'Привет', 'Hi'],
  heroGuest: ["O'zbekistondagi foydali saytlar jamoasi", 'Сообщество полезных сайтов Узбекистана', "Uzbekistan's community of useful websites"],
  heroLead: ["Katalogdagi saytlar haqida tajriba ulashing, eng yaxshilarini birga tanlang.", 'Делитесь опытом о сайтах из каталога и вместе выбирайте лучшие.', 'Share your experience with catalog websites and pick the best ones together.'],
  heroMe: ["Bugun qaysi foydali saytni topdingiz?", 'Какой полезный сайт вы нашли сегодня?', 'Which useful website did you find today?'],
  join: ["Qo'shilish", 'Присоединиться', 'Join'],
  statMembers: ["a'zo", 'участников', 'members'],
  statPosts: ['post', 'постов', 'posts'],
  statResources: ['katalog resursi', 'ресурсов в каталоге', 'catalog resources'],
  ideasTitle: ['Boshlash uchun g\'oyalar', 'Идеи для начала', 'Ideas to get started'],
  ideasSub: ["Bu saytlarni ishlatganmisiz? Fikringizni yozing — birinchi post sizdan bo'lsin.", 'Пользовались этими сайтами? Напишите отзыв — первый пост может быть вашим.', 'Used any of these? Write about it — the first post could be yours.'],
  writeAbout: ['Yozish', 'Написать', 'Write'],
  statCats: ["bo'lim", 'разделов', 'categories'],
  catTop: ["Bo'limdagi resurslar", 'Ресурсы раздела', 'Resources in this category'],
  catLead: ["Bu bo'limdagi saytlar haqida jamoa fikrlari va postlar", 'Мнения сообщества и посты о сайтах этого раздела', 'Community opinions and posts about websites in this category'],
  view: ["Ko'rish", 'Смотреть', 'View'],
  step1: ['Havolani tekshiring', 'Проверьте ссылку', 'Check the link'],
  step2: ['Tajribangizni yozing', 'Опишите опыт', 'Write your experience'],
  step3: ['Ulashing', 'Опубликуйте', 'Publish'],
  memberSince: ["a'zo", 'участник', 'member'],
  catalogInfo: ["Katalog ma'lumoti", 'Данные каталога', 'Catalog info'],
  tabForYou: ['Siz uchun', 'Для вас', 'For you'],
  tabFollowing: ['Obunalar', 'Подписки', 'Following'],
  tabLatest: ['Eng yangi', 'Новое', 'Latest'],
  feedTitle: ['Lenta', 'Лента', 'Feed'],
  emptyFeed: ["Hali post yo'q. Birinchi bo'lib foydali sayt ulashing!", 'Постов пока нет. Поделитесь полезным сайтом первым!', 'No posts yet. Be the first to share a useful website!'],
  emptyFollowing: ["Obunalaringizdan hali post yo'q. Profillarga obuna bo'lsangiz, ularning postlari shu yerda chiqadi.", 'От ваших подписок пока нет постов. Подпишитесь на профили — их посты появятся здесь.', 'No posts from people you follow yet. Follow profiles and their posts will show up here.'],
  followingSignIn: ["Obunalar lentasini ko'rish uchun kiring.", 'Войдите, чтобы видеть ленту подписок.', 'Sign in to see your following feed.'],
  more: ["Yana ko'rsatish", 'Показать ещё', 'Show more'],
  shareCta: ['Foydali sayt topdingizmi?', 'Нашли полезный сайт?', 'Found a useful website?'],
  shareCtaSub: ["Havolasini ulashing — katalogdagi resursga bog'lanadi, boshqalar baho beradi.", 'Поделитесь ссылкой — она привяжется к ресурсу каталога, другие оценят.', 'Share the link — it gets linked to the catalog resource and others can weigh in.'],

  likes: ['yoqdi', 'нравится', 'likes'],
  comments: ['izoh', 'коммент.', 'comments'],
  inCatalog: ['Katalogda', 'В каталоге', 'In catalog'],
  newResource: ['Yangi resurs', 'Новый ресурс', 'New resource'],
  pending: ['Moderatsiyada', 'На модерации', 'In review'],
  pendingHint: ["Bu sayt katalogda yo'q, shuning uchun post moderator tekshirgandan keyin hammaga ko'rinadi.", 'Этого сайта нет в каталоге, поэтому пост станет виден всем после проверки модератором.', 'This site is not in the catalog yet, so the post becomes public after a moderator reviews it.'],
  open: ['Saytni ochish', 'Открыть сайт', 'Open site'],
  discussion: ['Muhokama', 'Обсуждение', 'Discussion'],
  resourcePosts: ['Bu resurs haqida postlar', 'Посты об этом ресурсе', 'Posts about this resource'],
  noResourcePosts: ["Bu resurs haqida hali post yo'q.", 'Об этом ресурсе пока нет постов.', 'No posts about this resource yet.'],
  shareThis: ['Shu resurs haqida yozish', 'Написать об этом ресурсе', 'Write about this resource'],
  catalogPage: ["Katalogdagi sahifasi", 'Страница в каталоге', 'Catalog page'],

  exploreTitle: ['Kashf qilish', 'Обзор', 'Explore'],
  exploreLead: ["Bo'limlar, ko'p muhokama qilinayotgan resurslar va yangi a'zolar", 'Разделы, обсуждаемые ресурсы и новые участники', 'Categories, most discussed resources and new members'],
  categories: ["Bo'limlar", 'Разделы', 'Categories'],
  resources: ['resurs', 'ресурсов', 'resources'],
  posts: ['post', 'постов', 'posts'],
  hot: ["Ko'p muhokama qilinayotganlar", 'Самые обсуждаемые', 'Most discussed'],
  newMembers: ["Yangi a'zolar", 'Новые участники', 'New members'],
  allCats: ['Hammasi', 'Все', 'All'],
  catPosts: ["Bo'limdagi postlar", 'Посты раздела', 'Posts in this category'],

  joined: ["Qo'shilgan:", 'С нами с', 'Joined'],
  followers: ['obunachi', 'подписчиков', 'followers'],
  followingN: ['obuna', 'подписок', 'following'],
  userPosts: ['Postlari', 'Посты', 'Posts'],
  myPosts: ['Mening postlarim', 'Мои посты', 'My posts'],
  noUserPosts: ["Hali post yo'q.", 'Постов пока нет.', 'No posts yet.'],
  editHint: ["Ism va rasm kirgan akkauntingizdan olinadi.", 'Имя и фото берутся из аккаунта, через который вы вошли.', 'Name and photo come from the account you signed in with.'],

  newTitle: ['Sayt ulashish', 'Поделиться сайтом', 'Share a website'],
  newLead: ["Havolani qo'ying — katalogda bor-yo'qligini tekshiramiz va postni shu resursga bog'laymiz.", 'Вставьте ссылку — проверим, есть ли она в каталоге, и привяжем пост к ресурсу.', "Paste a link — we'll check if it's in the catalog and link your post to that resource."],
  urlLabel: ['Sayt havolasi', 'Ссылка на сайт', 'Website link'],
  urlPh: ['https://...', 'https://...', 'https://...'],
  check: ['Tekshirish', 'Проверить', 'Check'],
  checking: ['Tekshirilmoqda...', 'Проверяем...', 'Checking...'],
  foundInCatalog: ["Katalogda bor — post shu resursga bog'lanadi.", 'Есть в каталоге — пост будет привязан к этому ресурсу.', "It's in the catalog — your post will be linked to it."],
  notInCatalog: ["Katalogda yo'q — post yangi resurs taklifi sifatida moderatsiyaga tushadi.", 'Нет в каталоге — пост уйдёт на модерацию как предложение нового ресурса.', 'Not in the catalog — the post goes to moderation as a new resource suggestion.'],
  othersPosted: ['Bu resurs haqida allaqachon postlar bor:', 'Об этом ресурсе уже есть посты:', 'There are already posts about this resource:'],
  youPosted: ["Siz bu resurs haqida allaqachon yozgansiz.", 'Вы уже писали об этом ресурсе.', 'You already posted about this resource.'],
  titleLabel: ['Sarlavha', 'Заголовок', 'Title'],
  titlePh: ['Masalan: Hujjat topshirish uchun eng qulay sayt', 'Например: самый удобный сайт для подачи документов', 'E.g. The easiest site to submit documents'],
  bodyLabel: ['Nimasi foydali? (ixtiyoriy)', 'Чем полезен? (необязательно)', 'Why is it useful? (optional)'],
  bodyPh: ["O'z tajribangizni yozing: nimaga ishlatdingiz, nimasi yoqdi.", 'Поделитесь опытом: для чего использовали, что понравилось.', 'Share your experience: what you used it for, what you liked.'],
  catLabel: ["Bo'lim", 'Раздел', 'Category'],
  catPick: ["Bo'limni tanlang", 'Выберите раздел', 'Choose a category'],
  tagsLabel: ["Teglar (vergul bilan, ixtiyoriy)", 'Теги (через запятую, необязательно)', 'Tags (comma separated, optional)'],
  publish: ['Ulashish', 'Опубликовать', 'Publish'],
  publishing: ['Yuborilmoqda...', 'Отправляем...', 'Publishing...'],
  signInToPost: ['Post ulashish uchun avval kiring.', 'Чтобы делиться постами, войдите.', 'Sign in to share posts.'],
  chars: ['belgi', 'симв.', 'chars'],

  eBadUrl: ["Havola noto'g'ri yoki sayt ochilmadi.", 'Ссылка неверна или сайт не открылся.', 'The link is invalid or the site did not open.'],
  eTitle: ['Sarlavha 2–140 belgi bo\'lsin.', 'Заголовок: 2–140 символов.', 'Title must be 2–140 characters.'],
  eBody: ['Matn 2000 belgidan oshmasin.', 'Текст не длиннее 2000 символов.', 'Text must be at most 2000 characters.'],
  eCat: ["Bo'limni tanlang.", 'Выберите раздел.', 'Choose a category.'],
  eDup: ['Siz bu resurs haqida allaqachon yozgansiz.', 'Вы уже писали об этом ресурсе.', 'You already posted about this resource.'],
  eLimit: ["Juda ko'p post. Birozdan keyin urinib ko'ring.", 'Слишком много постов. Попробуйте позже.', 'Too many posts. Try again later.'],
  eAuth: ['Avval kiring.', 'Сначала войдите.', 'Please sign in first.'],
  eBanned: ['Akkauntingiz bloklangan.', 'Ваш аккаунт заблокирован.', 'Your account is blocked.'],
  eServer: ["Xatolik yuz berdi. Qayta urinib ko'ring.", 'Произошла ошибка. Попробуйте снова.', 'Something went wrong. Please try again.'],
  okPublished: ['Post ulashildi!', 'Пост опубликован!', 'Post published!'],
  okPending: ["Post yuborildi. Moderator tekshirgach hammaga ko'rinadi.", 'Пост отправлен. Он станет виден всем после проверки модератором.', 'Post sent. It will be public after a moderator reviews it.'],

  notFound: ['Sahifa topilmadi', 'Страница не найдена', 'Page not found'],
  backHome: ['Lentaga qaytish', 'Вернуться в ленту', 'Back to feed'],
  now: ['hozir', 'сейчас', 'now'],
  minAgo: ['daq. oldin', 'мин. назад', 'min ago'],
  hAgo: ['soat oldin', 'ч. назад', 'h ago'],
  dAgo: ['kun oldin', 'дн. назад', 'd ago'],
  testSite: ["Test sayt: bu yerdagi ma'lumotlar haqiqiy saytga o'tmaydi.", 'Тестовый сайт: данные отсюда не попадут на основной сайт.', 'Test site: data here does not go to the live site.'],
} as const;

export type CmKey = keyof typeof T;
const IDX: Record<Lang, number> = { uz: 0, ru: 1, en: 2 };
export const ct = (lang: Lang, k: CmKey): string => T[k][IDX[lang]];

/** "5 daq. oldin" ko'rinishidagi nisbiy vaqt */
export function ago(lang: Lang, iso: string | null | undefined, now = Date.now()): string {
  const t = iso ? Date.parse(iso) : NaN;
  if (!isFinite(t)) return '';
  const m = Math.max(0, Math.round((now - t) / 60000));
  if (m < 1) return ct(lang, 'now');
  if (m < 60) return `${m} ${ct(lang, 'minAgo')}`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} ${ct(lang, 'hAgo')}`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} ${ct(lang, 'dAgo')}`;
  return new Date(t).toLocaleDateString(lang === 'uz' ? 'uz-UZ' : lang === 'ru' ? 'ru-RU' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Tashkent' });
}
