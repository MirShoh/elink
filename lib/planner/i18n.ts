// "Kun tartibim" matnlari. Kalit — o'zbekcha matn; qiymat — [ruscha, inglizcha]. {n}, {a}, {d} — o'rniga qo'yiladigan qiymatlar.
import type { Lang } from '@/lib/i18n/core';

export const WDS: Record<Lang, string[]> = {
  uz: ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'],
  ru: ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'],
  en: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
};
export const WDS_S: Record<Lang, string[]> = {
  uz: ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'], ru: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'], en: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
};
/** Sana ichida: "23 декабря" */
export const MONS: Record<Lang, string[]> = {
  uz: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'],
  ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
/** Kalendar sarlavhasida: "Декабрь 2026" */
export const MONS_H: Record<Lang, string[]> = {
  uz: MONS.uz, en: MONS.en,
  ru: ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'],
};
export const dayMonth = (d: Date, lang: Lang) => `${d.getDate()}${lang === 'uz' ? '-' : ' '}${MONS[lang][d.getMonth()]}`;

const D: Record<string, [string, string]> = {
  'Kun tartibim': ['Мой день', 'My day'],
  "Ishlaringizni tartiblang va o'z vaqtida bajaring": ['Планируйте дела и выполняйте их вовремя', 'Plan your tasks and get them done on time'],
  Bugun: ['Сегодня', 'Today'], Ertaga: ['Завтра', 'Tomorrow'], Kecha: ['Вчера', 'Yesterday'],
  // turlar
  Ish: ['Работа', 'Work'], Shaxsiy: ['Личное', 'Personal'], "O'qish": ['Учёба', 'Study'], "Sog'liq": ['Здоровье', 'Health'], Xarid: ['Покупки', 'Shopping'], Boshqa: ['Другое', 'Other'],
  // takrorlash
  'Bir marta': ['Один раз', 'Once'], 'Har kuni': ['Каждый день', 'Every day'], 'Har ish kuni': ['По будням', 'Weekdays'], 'Har hafta': ['Каждую неделю', 'Every week'], 'Har oy': ['Каждый месяц', 'Every month'],
  // holatlar
  Qilinadigan: ['Сделать', 'To do'], Jarayonda: ['В работе', 'In progress'], Bajarilgan: ['Готово', 'Done'], Barchasi: ['Все', 'All'],
  'Yangi ishlar shu yerda turadi': ['Здесь появляются новые дела', 'New tasks show up here'],
  'Boshlagan ishingizni shu yerga suring': ['Перетащите сюда начатое дело', 'Drag a task you started here'],
  'Tugagan ishni shu yerga suring': ['Перетащите сюда готовое дело', 'Drag a finished task here'],
  // shakl
  'Nima ish qilishingiz kerak?': ['Что нужно сделать?', 'What do you need to do?'], 'Ish nomi': ['Название дела', 'Task name'], "Qo'shish": ['Добавить', 'Add'], Holati: ['Статус', 'Status'],
  Turi: ['Тип', 'Type'], Kuni: ['День', 'Day'], Vaqti: ['Время', 'Time'], Takrorlash: ['Повтор', 'Repeat'], Kunsiz: ['Без даты', 'No date'], Vaqtsiz: ['Без времени', 'No time'],
  'Shu ish uchun kerakli sayt': ['Нужный для этого дела сайт', 'Website for this task'], 'Sayt nomini yozing: soliq, my.gov.uz': ['Введите название: soliq, my.gov.uz', 'Type a name: soliq, my.gov.uz'],
  'Bunday sayt topilmadi': ['Такой сайт не найден', 'No such website found'], '{n} — olib tashlash': ['{n} — убрать', '{n} — remove'],
  "O'chirish": ['Удалить', 'Delete'], Saqlash: ['Сохранить', 'Save'], Yopish: ['Закрыть', 'Close'], "Ishni o'zgartirish": ['Изменить дело', 'Edit task'],
  'Kunni tanlash': ['Выбор дня', 'Choose a day'], 'Oldingi oy': ['Предыдущий месяц', 'Previous month'], 'Keyingi oy': ['Следующий месяц', 'Next month'],
  'Vaqtni olib tashlash': ['Убрать время', 'Clear time'], 'Aniq vaqtni yozish': ['Ввести время', 'Type a time'],
  // xabarlar
  "Brauzer xotirasi to'lgan, saqlanmadi": ['Память браузера заполнена, не сохранено', 'Browser storage is full, not saved'],
  'Bajarildi. Keyingi safar: {d}': ['Готово. Следующий раз: {d}', 'Done. Next time: {d}'], 'Bajarildi, barakalla!': ['Готово, отлично!', 'Done, well done!'],
  'Ish boshlandi': ['Дело начато', 'Task started'], 'Qilinadigan ishlarga qaytdi': ['Возвращено в «Сделать»', 'Moved back to To do'],
  "Bugunga ko'chirildi": ['Перенесено на сегодня', 'Moved to today'], "Ertaga ko'chirildi": ['Перенесено на завтра', 'Moved to tomorrow'],
  "Qo'shildi": ['Добавлено', 'Added'], "O'chirildi": ['Удалено', 'Deleted'], Saqlandi: ['Сохранено', 'Saved'], Qaytarish: ['Отменить', 'Undo'], Bajardim: ['Готово', 'Mark as done'],
  '{n}: bajarildi': ['{n}: готово', '{n}: done'], "O'zgartirish": ['Изменить', 'Edit'], "To'xtatib qo'yish": ['Приостановить', 'Pause'], Boshlash: ['Начать', 'Start'], kechikdi: ['просрочено', 'overdue'],
  'Bugungi rejam, {d}': ['Мой план на сегодня, {d}', 'My plan for today, {d}'], 'Hamma ish bajarilgan': ['Все дела выполнены', 'All tasks are done'],
  
  // odatlar
  'Kunlik odatlar': ['Ежедневные привычки', 'Daily habits'], '{n} kun ketma-ket': ['Дней подряд: {n}', '{n}-day streak'], 'Bugun boshlang': ['Начните сегодня', 'Start today'],
  "{n}: odatni o'chirish": ['{n}: удалить привычку', '{n}: delete habit'], "Odat o'chirildi": ['Привычка удалена', 'Habit deleted'], "Odat qo'shish": ['Добавить привычку', 'Add a habit'], 'Yangi odat': ['Новая привычка', 'New habit'], "Masalan: kitob o'qish": ['Например: чтение книги', 'For example: read a book'],
  // sahifa
  'Bugungi {a} ishdan {n} tasi bajarildi': ['Сегодня готово: {n} из {a}', '{n} of {a} done today'], 'Bugunga ish yozilmagan': ['На сегодня дел нет', 'Nothing planned for today'], 'Bugungi natija': ['Результат за сегодня', "Today's progress"],
  "Ko'rinish": ['Вид', 'View'], "Ro'yxat": ['Список', 'List'], Doska: ['Доска', 'Board'], 'Ish turi': ['Тип дела', 'Task type'], Turlar: ['Типы', 'Types'],
  "Hozircha ish yo'q": ['Пока нет дел', 'No tasks yet'], 'Yuqoridagi maydonga birinchi ishingizni yozing.': ['Напишите первое дело в поле выше.', 'Write your first task in the field above.'], 
  "Bu bo'limda ish yo'q.": ['В этом разделе дел нет.', 'No tasks here.'], "Bugunga ish yo'q": ['На сегодня дел нет', 'Nothing for today'], 'Keyingi kunlar': ['Следующие дни', 'Coming days'], "Keyingi kunlarga ish yo'q": ['На следующие дни дел нет', 'Nothing for the coming days'],
  'Reja hozircha faqat shu brauzerda saqlanadi.': ['Пока план хранится только в этом браузере.', 'For now your plan is kept only in this browser.'],
  // akkaunt
  'Eslatma faqat sizga keladi': ['Напоминания только для вас', 'Reminders only for you'], "Telegram ishlaringizni o'zingizga eslatish uchun kerak.": ['Telegram нужен, чтобы напоминать вам о ваших делах.', 'Telegram is used to remind you of your own tasks.'],
  'Hamma qurilmada bir xil': ['Одинаково на всех устройствах', 'Same on every device'], 'Ishlaringiz telefon va kompyuterda birga turadi.': ['Дела будут и на телефоне, и на компьютере.', 'Your tasks are on both phone and computer.'],
  'Telegramni ochish': ['Открыть Telegram', 'Open Telegram'], "Botda START tugmasini bosasiz. Telefon raqami so'ralmaydi.": ['В боте нажмите START. Номер телефона не нужен.', 'Press START in the bot. No phone number needed.'], 'Botda START tugmasini bosing, kutyapmiz': ['Нажмите START в боте, ждём', 'Press START in the bot, waiting'],
  'Kirish orqali |foydalanish shartlari| va |maxfiylik qoidalari|ga rozilik bildirasiz.': ['Входя, вы принимаете |условия использования| и |правила конфиденциальности|.', 'By signing in you accept the |terms of use| and |privacy policy|.'],
  'Ishlaringiz saqlangan': ['Ваши дела сохранены', 'Your tasks are saved'], "Chiqqanda ishlarni bu qurilmadan o'chirish": ['Удалить дела с этого устройства при выходе', 'Remove tasks from this device when I sign out'], 'Umumiy kompyuter uchun. Akkauntingizda saqlanib qoladi.': ['Для чужого компьютера. В аккаунте они останутся.', 'For shared computers. Your account keeps them.'], 'Akkauntdan chiqish': ['Выйти из аккаунта', 'Sign out'],
  'Telegram orqali kirish': ['Войти через Telegram', 'Sign in with Telegram'], 'Qayta urinish': ['Попробовать снова', 'Try again'],
  
  "Havola muddati tugadi. Qayta urinib ko'ring.": ['Ссылка устарела. Попробуйте снова.', 'The link has expired. Try again.'],
  'Telegram orqali kirish hozircha yoqilmagan.': ['Вход через Telegram пока не включён.', 'Telegram sign-in is not switched on yet.'], "Kirib bo'lmadi. Qayta urinib ko'ring.": ['Не удалось войти. Попробуйте снова.', 'Could not sign in. Try again.'],
  
  Kirish: ['Войти', 'Sign in'], Akkaunt: ['Аккаунт', 'Account'],
  "Reja faqat shu brauzerda. Kirsangiz, telefon va kompyuterda bir xil ko'rinadi.": ['План хранится только в этом браузере. Войдите, и он будет одинаковым на телефоне и компьютере.', 'Your plan is kept only in this browser. Sign in to see it on both your phone and computer.'],
  'Reja akkauntingizda saqlanadi.': ['План сохраняется в вашем аккаунте.', 'Your plan is saved to your account.'], 'Saqlanmoqda': ['Сохраняется', 'Saving'],
  "Aloqa yo'q. O'zgarishlar shu brauzerda turibdi, keyin o'zi yuboriladi.": ['Нет связи. Изменения сохранены в этом браузере и отправятся позже.', 'No connection. Changes are kept in this browser and will be sent later.'],
  "Ishlar soni juda ko'p, ba'zilari akkauntga saqlanmadi.": ['Слишком много дел, часть не сохранена в аккаунте.', 'Too many tasks, some were not saved to your account.'],
  
  
  "Aloqa yo'q, oxirgi o'zgarishlar hali saqlanmadi. Keyinroq urinib ko'ring.": ['Нет связи, последние изменения ещё не сохранены. Попробуйте позже.', 'No connection, the latest changes are not saved yet. Try again later.'],
  // eslatma
  // yo'riqnoma (Tour.tsx)
  'Qanday ishlaydi?': ['Как это работает?', 'How does it work?'], 'Oddiy gap bilan yozing': ['Пишите обычной фразой', 'Just type a sentence'],
  "Kun va vaqtni o'zi topib qo'yadi.": ['День и время подставятся сами.', 'The day and time are filled in for you.'],
  'Kerakli kunga suring': ['Перетащите на нужный день', 'Drag it to the right day'], 'Telefonda ishni biroz bosib turib suring.': ['На телефоне сначала немного удержите дело.', 'On a phone, press and hold the task first.'],
  'Telegram eslatadi': ['Telegram напомнит', 'Telegram reminds you'], 'Eslatmani yoqsangiz, bot oldindan yozadi.': ['Включите, и бот напишет заранее.', 'Turn it on, the bot writes ahead.'],
  'Bajarilganini belgilang': ['Отметьте выполненное', 'Tick it off'], "Doirani bosing, kun natijasi to'lib boradi.": ['Нажмите на кружок, и итог дня растёт.', 'Tap the circle and watch the day fill up.'],
  'Hisobot topshirish': ['Сдать отчёт', 'Send the report'], ertaga: ['завтра', 'tomorrow'], '15 daqiqadan keyin': ['Через 15 минут', 'In 15 minutes'], '1 soatga surish': ['Отложить на час', 'Postpone 1 hour'],
  'Qanday davom etasiz?': ['Как продолжим?', 'How do you want to continue?'], yoki: ['или', 'or'], 'Shu brauzerda davom etish': ['Продолжить в этом браузере', 'Continue in this browser'],
  "Kirmasdan, eslatmasiz. Keyin ham ulasa bo'ladi.": ['Без входа и напоминаний. Подключить можно позже.', 'No sign-in, no reminders. You can connect later.'], 'Davom etish': ['Продолжить', 'Continue'],
  'Telegramni ulash': ['Подключить Telegram', 'Connect Telegram'], Qadamlar: ['Шаги', 'Steps'], '{n}-qadam': ['Шаг {n}', 'Step {n}'], Orqaga: ['Назад', 'Back'], Keyingi: ['Далее', 'Next'], 'Birinchi ishni yozish': ['Записать первое дело', 'Write my first task'],
  Eslatma: ['Напоминания', 'Reminders'], 'Telegram eslatmasi': ['Напоминания в Telegram', 'Telegram reminders'], 'Bu akkauntga Telegram ulanmagan.': ['К этому аккаунту не подключён Telegram.', 'Telegram is not connected to this account.'], 'Ulash': ['Подключить', 'Connect'],
  'Ish vaqtidan oldin': ['Перед началом дела', 'Before a task'], 'Vaqti yozilgan ishlar uchun': ['Для дел с указанным временем', 'For tasks with a time'], "Har kuni 08:00 da ro'yxat": ['Список каждый день в 08:00', 'Daily list at 08:00'], "Ish bo'lmagan kuni kelmaydi": ['Если дел нет, не приходит', 'Not sent on days without tasks'],
  '15 daqiqa': ['15 минут', '15 min'], '30 daqiqa': ['30 минут', '30 min'], '1 soat': ['1 час', '1 hour'], "O'z vaqtida": ['Вовремя', 'On time'], "Saqlab bo'lmadi. Qayta urinib ko'ring.": ['Не удалось сохранить. Попробуйте снова.', 'Could not save. Try again.'],
  // fokus
  Fokus: ['Фокус', 'Focus'], 'Fokus taymeri': ['Таймер фокуса', 'Focus timer'], Rejim: ['Режим', 'Mode'], 'Ishlash, 25 daqiqa': ['Работа, 25 минут', 'Work, 25 minutes'], 'Dam olish, 5 daqiqa': ['Отдых, 5 минут', 'Break, 5 minutes'],
  Boshidan: ['Сначала', 'Reset'], "To'xtatish": ['Пауза', 'Pause'], 'Oynani yopsangiz ham vaqt davom etadi.': ['Таймер идёт, даже если закрыть окно.', 'The timer keeps running if you close this window.'],
  'Fokus tugadi. 5 daqiqa dam oling.': ['Фокус завершён. Отдохните 5 минут.', 'Focus is over. Take a 5-minute break.'], 'Dam olish tugadi. Ishga qaytamiz.': ['Отдых закончился. Возвращаемся к работе.', 'The break is over. Back to work.'],
  // bosh sahifadagi karta va menyu
  'Bugun {n} ta ish qoldi': ['Осталось на сегодня: {n}', '{n} left today'], '{n} tasi kechikdi': ['просрочено: {n}', '{n} overdue'], 'Bugungi ishlar bajarildi': ['Дела на сегодня выполнены', "Today's tasks are done"], 'Bugungi ishlar bir joyda': ['Все дела дня в одном месте', "Today's tasks in one place"],
  'Yozildi: {d}': ['Записано: {d}', 'Added: {d}'], "Saqlab bo'lmadi, brauzer xotirasi yopiq": ['Не удалось сохранить: память браузера закрыта', 'Could not save: browser storage is blocked'], Bajarildi: ['Готово', 'Done'],
  'Yangi ish': ['Новое дело', 'New task'], 'Bugun nima qilasiz?': ['Что сделаете сегодня?', 'What will you do today?'], "Ish qo'shish": ['Добавить дело', 'Add task'], 'Hisobot 18:00': ['Отчёт 18:00', 'Report 18:00'], 'Ertaga shifokorga': ['Завтра к врачу', 'Doctor tomorrow'],
};

export function pt(lang: Lang, uz: string, v?: Record<string, string | number>): string {
  const s = lang === 'uz' ? uz : D[uz]?.[lang === 'ru' ? 0 : 1] ?? uz;
  return v ? s.replace(/\{(\w)\}/g, (m, k) => k in v ? String(v[k]) : m) : s;
}
/** Gap ichida: "Bugun" -> "bugun". Inglizchada hafta kunlari katta harfda qoladi */
export const lowDay = (s: string, lang: Lang) => lang === 'en' && !/^(Today|Tomorrow|Yesterday)/.test(s) ? s : s[0].toLowerCase() + s.slice(1);
export const langOf = (prefix: string): Lang => prefix === '/ru' ? 'ru' : prefix === '/en' ? 'en' : 'uz';
