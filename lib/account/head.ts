/** el-guest: kirmagan odamga yopiq bo'lim o'rnida darhol kirish oynasi chiqadi (Planner.tsx).
 *  Sahifa chizilishidan oldin: kirgan odamda til va mavzu tugmalari akkaunt menyusi ichida turadi, tepada bir lahza ham ko'rinmasin (styles/account.css) */
export const ACCOUNT_HEAD = `(function(){try{var d=document.documentElement,a;if(!d.dataset.account)return;a=JSON.parse(localStorage.getItem('el_saved_sync_v1')||'null');d.classList.add(a&&a.user&&!a.out?'el-user':'el-guest');}catch(e){}})();`;
