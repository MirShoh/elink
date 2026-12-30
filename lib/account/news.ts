// "eLink yangilandi" oynasi (akkaunt, kun tartibi, Community) 1-yanvar 00:00 dagi chiqish bilan. Har brauzerda bir marta.

export const NEWS_KEY = 'el_news_2027';
/** Shu ochilishda chiqdi: aksiya oynasi keyingi sahifani kutadi */
export const NEWS_NOW = 'el_news_now';
// lib/salyut.ts dagi yarim tun bilan bir xil
const MID = Date.parse('2027-01-01T00:00:00+05:00'), END = MID + 21 * 864e5;
/** on: akkaunt shu sahifada yoqilgan. ask: yarim tunda ochiq turgan eski sahifa, yangisi chiqqanini serverdan so'raydi */
export function newsState(now: number, on: boolean, preview: boolean): 'show' | 'ask' | 'off' {
  if (now >= END) return 'off';
  if (on) return preview || now >= MID ? 'show' : 'off';
  return now >= MID && now < MID + 3 * 36e5 ? 'ask' : 'off';
}
