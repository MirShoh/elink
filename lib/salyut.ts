// Yangi yil kechasi salyuti: 31-dekabr 18:00 dan 1-yanvar 06:00 gacha (Toshkent vaqti), keyin o'zi yo'qoladi.
// Vaqt hisobi shu yerda (tests/salyut.test.mjs), chizish — components/widgets/salyut-show.ts (faqat shu kechada yuklanadi).
export const SALYUT = { from: '2026-12-31T18:00:00+05:00', midnight: '2027-01-01T00:00:00+05:00', until: '2027-01-01T06:00:00+05:00' };
export const COUNT_S = 10;   // yarim tundan oldingi sanoq, soniya

const FROM = Date.parse(SALYUT.from), MID = Date.parse(SALYUT.midnight), END = Date.parse(SALYUT.until);

export type Phase = 'off' | 'eve' | 'new';
/** eve — yangi yil kirib kelyapti, new — kirdi */
export function salyutPhase(now: number): Phase {
  return now < FROM || now >= END ? 'off' : now < MID ? 'eve' : 'new';
}
/** Sanoq boshlanishigacha necha ms qoldi; sanoq allaqachon boshlangan yoki o'tgan bo'lsa — null */
export function untilCount(now: number): number | null {
  const ms = MID - COUNT_S * 1000 - now;
  return ms > 0 ? ms : null;
}
