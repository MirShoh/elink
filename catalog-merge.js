// Admin paneldan qo'shilgan / o'zgartirilgan resurslar (Supabase: site_resources) — katalogga qo'shish.
// Brauzerdagi render.js → _syncSiteResources() bilan AYNAN bir xil qoida. Server shu bilan data.js va statik
// sahifalarni oldindan tayyorlaydi: sahifa ochilganda resurslar soni darhol to'g'ri chiqadi, keyin o'zgarmaydi
// va katalog qayta chizilmaydi.
'use strict';

function applySiteResources(data, rows) {
  if (!Array.isArray(data) || !Array.isArray(rows) || !rows.length) return data;
  const low = s => String(s || '').toLowerCase();
  for (const sr of rows) {
    if (!sr || !sr.name || !sr.url) continue;
    if (sr.is_active === false) {   // o'chirib qo'yilgan — katalogdan olib tashlanadi
      data.forEach(c => { if (Array.isArray(c.items)) c.items = c.items.filter(i => low(i && i.n) !== low(sr.name)); });
      continue;
    }
    let foundCat = null, foundIdx = -1;
    for (const c of data) {
      const idx = (c.items || []).findIndex(i => low(i && i.n) === low(sr.name));
      if (idx !== -1) { foundCat = c; foundIdx = idx; break; }
    }
    const base = foundCat ? foundCat.items[foundIdx] : {};
    const item = Object.assign({}, base, {
      n: sr.name, u: sr.url || base.u || '', d: sr.description || base.d || '',
      t: sr.tags && sr.tags.length ? sr.tags : (base.t || ['web']),
      v: sr.verified != null ? sr.verified : (base.v != null ? base.v : true),
      _fromAdmin: true,
    });
    if (sr.logo_url) item.logoUrl = sr.logo_url;
    if (sr.android) item.androidUrl = sr.android;
    if (sr.ios) item.iosUrl = sr.ios;
    const target = sr.category_id ? data.find(c => c.id === sr.category_id) : null;
    if (foundCat) {
      if (target && target.id !== foundCat.id) { foundCat.items.splice(foundIdx, 1); target.items.unshift(item); }
      else foundCat.items[foundIdx] = item;
    } else {
      const cat = target || data.find(c => c.id === 'uzbekistan') || data[1];
      if (cat) { cat.items = cat.items || []; cat.items.unshift(item); }
    }
  }
  return data;
}

module.exports = { applySiteResources };
