'use client';
// Chap menyuni yig'ish / ochish (katalog va statik sahifalar uchun bitta tugma).
// Holat <html class="sb-mini"> va localStorage "lh_sb_mini" da; sahifa yuklanishida <head> skripti darhol qo'yadi (miltillamaydi).
export default function SbToggle({ label }: { label: string }) {
  const toggle = () => {
    const d = document.documentElement;
    const on = !d.classList.contains('sb-mini');
    d.classList.toggle('sb-mini', on);
    try { localStorage.setItem('lh_sb_mini', on ? '1' : '0'); } catch { /* */ }
  };
  return (
    <button type="button" className="sb-toggle" onClick={toggle} aria-label={label} title={label}>
      <i className="fa-solid fa-angles-left" aria-hidden="true" />
    </button>
  );
}
