// <html> dagi belgilar (tungi rejim, bayram, akkaunt) sahifa chizilishidan oldin skript bilan qo'yiladi. React server matni bilan
// brauzernikini mos topmasa, sahifani qaytadan chizadi va ularni o'chirib yuboradi (2026-12-30: bayram chizig'i yo'qolib qolardi).
// Shunda skriptlar qayta ishlaydi: qiymatlar localStorage'dan olinadi, shuning uchun odam o'zi o'zgartirgani ham to'g'ri qoladi.
export const keepHead = (scripts: string) => `(function(){var d=document.documentElement,S=d.className.trim(),A={attributes:true,attributeFilter:['class']};function f(){${scripts}}f();
try{new MutationObserver(function(_,o){if(d.className.trim()!==S)return;o.disconnect();f();o.observe(d,A)}).observe(d,A)}catch(e){}})();`;
