// "3000+ resurs" kabi matnlardagi son — katalogdagi haqiqiy son 500 ga pastga yaxlitlanadi (3492 → 3000, 3500 → 3500, 4010 → 4000).
// Matnlarda (va i18n/spa.json kalitlarida) "3000+" belgi sifatida qoladi; withTotal uni tarjimadan keyin almashtiradi.
// Son hali noma'lum (0 yoki 500 dan kam) bo'lsa — matn o'zgarmaydi.
export const roundTotal = (n: number) => Math.floor(n / 500) * 500;
export const withTotal = (s: string, n: number) => (n >= 500 ? s.replace(/3000\+/g, roundTotal(n) + '+') : s);
