'use client';
// Yorug' / tungi mavzu (tanlov brauzerda: cm_theme). Login bilan bog'liq emas.
export default function ThemeToggle({ label }: { label: string }) {
  const flip = () => {
    const d = document.documentElement;
    const dark = !d.classList.contains('dark');
    d.classList.toggle('dark', dark);
    try { localStorage.setItem('cm_theme', dark ? 'dark' : 'light'); } catch { /* yashirin rejim */ }
  };
  return (
    <button type="button" className="btn btn-ico" onClick={flip} aria-label={label} title={label}>
      <i className="fa-solid fa-circle-half-stroke" aria-hidden="true" />
    </button>
  );
}
