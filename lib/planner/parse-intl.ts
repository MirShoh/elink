// Tez yozilgan matnni tushunish: ruscha ("отчёт завтра в 15:00") va inglizcha ("report tomorrow at 3pm"). O'zbekchasi — core.ts parseQuick.
import { addDays, monthDay, wday, weekStart, ymd, type Parsed } from './core';

const p2 = (n: number) => String(n).padStart(2, '0');
const re = (s: string) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${s})(?![\\p{L}\\p{N}])`, 'iu');

const RU = {
  wd: ['понедельник(?:а|у)?', 'вторник(?:а|у)?', 'сред[ауые]', 'четверг(?:а|у)?', 'пятниц[ауые]', 'суббот[ауые]', 'воскресень[еюя]'],
  wdMany: ['понедельникам', 'вторникам', 'средам', 'четвергам', 'пятницам', 'субботам', 'воскресеньям'],
  mon: ['январ[яь]', 'феврал[яь]', 'марта?', 'апрел[яь]', 'ма[яй]', 'июн[яь]', 'июл[яь]', 'августа?', 'сентябр[яь]', 'октябр[яь]', 'ноябр[яь]', 'декабр[яь]'],
};
const EN = {
  wd: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
  mon: ['jan(?:uary)?', 'feb(?:ruary)?', 'mar(?:ch)?', 'apr(?:il)?', 'may', 'june?', 'july?', 'aug(?:ust)?', 'sep(?:t(?:ember)?)?', 'oct(?:ober)?', 'nov(?:ember)?', 'dec(?:ember)?'],
};

export function parseIntl(src: string, now: Date, lang: 'ru' | 'en'): Parsed {
  let s = ' ' + src.replace(/[’`´]/g, "'").replace(/\s+/g, ' ').trim() + ' ';
  const today = ymd(now), out: Parsed = { title: '' }, ru = lang === 'ru';
  const take = (r: RegExp, fn: (m: RegExpExecArray) => boolean | void) => {
    const m = r.exec(s);
    if (!m || fn(m) === false) return false;
    s = s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length);
    return true;
  };
  const onWday = (i: number) => addDays(today, (i - wday(today) + 7) % 7);
  /** Ro'yxatdagi har bir so'z uchun alohida qidiradi: [oldi]so'z[keyini] */
  const each = (words: string[], wrap: (w: string) => string, fn: (i: number, m: RegExpExecArray) => boolean | void) => words.some((w, i) => take(re(wrap(w)), m => fn(i, m)));
  const inMonth = (d: number, mo: number) => {
    if (d < 1 || d > new Date(now.getFullYear(), mo + 1, 0).getDate()) return false;
    const x = monthDay(now.getFullYear(), mo, d);
    out.date = x >= today ? x : monthDay(now.getFullYear() + 1, mo, d);
  };
  const monthly = (d: number) => {
    if (d < 1 || d > 31) return false;
    const x = monthDay(now.getFullYear(), now.getMonth(), d);
    out.rep = 'month'; out.repDay = d; out.date = x >= today ? x : monthDay(now.getFullYear(), now.getMonth() + 1, d);
  };
  const after = (min: number) => { const d = new Date(now.getTime() + min * 60000); out.date = ymd(d); out.time = `${p2(d.getHours())}:${p2(d.getMinutes())}`; };
  const at = (h: number, mi: number) => { if (h > 23 || mi > 59) return false; out.time = `${p2(h)}:${p2(mi)}`; };

  take(/(?<=\s)!+(?=\s)/u, () => { out.imp = true; });

  // Takrorlanish
  const week = (i: number) => { out.rep = 'week'; out.date = onWday(i); };
  take(re(ru ? 'кажд(?:ый|ые) (?:будний|рабочий) день|по будням' : 'every (?:weekday|work ?day)|on weekdays'), () => { out.rep = 'work'; out.date = wday(today) > 4 ? onWday(0) : today; })
    || take(re(ru ? 'каждый день|ежедневно' : 'every ?day|daily'), () => { out.rep = 'day'; out.date = today; })
    || (ru ? each(RU.wd, w => `кажд(?:ый|ую|ое) ${w}`, week) || each(RU.wdMany, w => `по ${w}`, week) : each(EN.wd, w => `(?:on )?every ${w}|on ${w}s`, week))
    || take(re(ru ? 'каждое (\\d{1,2})(?:-?е)? число' : 'every month on the (\\d{1,2})(?:st|nd|rd|th)?'), m => monthly(+m[1]))
    || take(re(ru ? 'каждую неделю|еженедельно' : 'every week|weekly'), () => { out.rep = 'week'; out.date = today; })
    || take(re(ru ? 'каждый месяц|ежемесячно' : 'every month|monthly'), () => monthly(now.getDate()));

  // "через 30 минут", "in 2 hours"
  take(re(ru ? 'через (\\d{1,3}) (мин|час)(?:ут[уы]?|а|ов)?' : 'in (\\d{1,3}) (min|h)(?:ute)?(?:(?:ou)?rs?|s)?'), m => after(+m[1] * (/^(час|h)/i.test(m[2]) ? 60 : 1)))
    || take(re(ru ? 'через час' : 'in an hour'), () => after(60));

  // Sana
  if (!out.date) {
    take(re(ru ? 'сегодня' : 'today'), () => { out.date = today; })
      || take(re(ru ? 'послезавтра' : '(?:the )?day after tomorrow'), () => { out.date = addDays(today, 2); })
      || take(re(ru ? 'завтра' : 'tomorrow'), () => { out.date = addDays(today, 1); })
      || take(re(ru ? 'через (\\d{1,2}) (?:день|дня|дней)' : 'in (\\d{1,2}) days?'), m => { out.date = addDays(today, +m[1]); })
      || (ru ? each(RU.mon, w => `(?:до |к )?(\\d{1,2}) ${w}`, (i, m) => inMonth(+m[1], i))
        : each(EN.mon, w => `(?:on |by )?(?:${w}) (\\d{1,2})(?:st|nd|rd|th)?|(?:on |by )?(\\d{1,2})(?:st|nd|rd|th)? (?:of )?(?:${w})`, (i, m) => inMonth(+(m[1] || m[2]), i)))
      || take(re('(\\d{1,2})\\.(\\d{2})(?:\\.(\\d{4}))?'), m => {
        const d = +m[1], mo = +m[2] - 1, y = m[3] ? +m[3] : now.getFullYear();
        if (mo < 0 || mo > 11 || d < 1 || d > new Date(y, mo + 1, 0).getDate()) return false;
        const x = monthDay(y, mo, d);
        out.date = m[3] || x >= today ? x : monthDay(y + 1, mo, d);
      })
      || each(ru ? RU.wd : EN.wd, w => ru ? `(?:во? )?следующ(?:ий|ую|ее) ${w}` : `(?:on )?next ${w}`, i => { out.date = addDays(weekStart(today), 7 + i); })
      || each(ru ? RU.wd : EN.wd, w => ru ? `(?:во?|к|до) ${w}` : `(?:on |by )?${w}`, i => { out.date = onWday(i); });
  }

  // Vaqt
  if (!out.time) {
    (ru
      ? take(re('(?:в |к |до )?(\\d{1,2}):(\\d{2})'), m => at(+m[1], +m[2]))
        || take(re('(?:в |к |до )?(\\d{1,2})(?: час(?:а|ов)?)? (утра|дня|вечера)'), m => at(+m[1] % 12 + (m[2].toLowerCase() === 'утра' ? 0 : 12), 0))
        || take(re('(?:в|к|до) (\\d{1,2}) час(?:а|ов)?'), m => at(+m[1], 0))
        || take(/(?<=\s)[вк] (\d{1,2})(?=\s*$)/iu, m => at(+m[1], 0))
      : take(re('(?:at |by )?(\\d{1,2})(?:[:.](\\d{2}))? ?([ap])\\.?m'), m => +m[1] > 12 || !+m[1] ? false : at(+m[1] % 12 + (m[3].toLowerCase() === 'p' ? 12 : 0), +(m[2] || 0)))
        || take(re('(?:at |by )?(\\d{1,2}):(\\d{2})'), m => at(+m[1], +m[2]))
        || take(/(?<=\s)at (\d{1,2})(?=\s*$)/iu, m => at(+m[1], 0)));
    if (out.time && !out.date) out.date = out.time > `${p2(now.getHours())}:${p2(now.getMinutes())}` ? today : addDays(today, 1);
  }

  const t = s.replace(/\s+/g, ' ').replace(/\s+([,.;:])/g, '$1').replace(/^[\s,.;:–—-]+|[\s,;:–—-]+$/g, '').trim();
  out.title = t ? t[0].toUpperCase() + t.slice(1) : '';
  return out;
}
