'use client';
// Akkauntdan chiqish: saqlanganlar ham, "Kun tartibim" ham bitta akkauntda, shuning uchun birga tayyorlanadi.
import * as plan from '../planner/sync';
import * as fav from './saved';
import { saveUserData } from '../actions/public';

/** wipe — ma'lumot shu brauzerdan ham o'chadi (akkauntda qoladi). false — oxirgi o'zgarishlarni saqlab bo'lmadi, chiqilmadi */
export async function leave(login: string, wipe: boolean): Promise<boolean> {
  const ok = await Promise.all([plan.saved(), fav.saved()]);
  if (wipe && ok.includes(false)) return false;
  if (wipe) {                                   // eski, brauzer kaliti bo'yicha nusxa ham bo'shatiladi
    const uid = localStorage.getItem('lh_uid');
    if (uid) await saveUserData(uid, [], []).catch(() => null);
  }
  plan.forget(!wipe); fav.forget(!wipe);
  const f = document.createElement('form'), i = document.createElement('input');
  f.method = 'post'; f.action = login + '/api/auth/logout'; i.type = 'hidden'; i.name = 'next'; i.value = location.origin + location.pathname;
  f.append(i); document.body.append(f); f.submit();
  return true;
}
