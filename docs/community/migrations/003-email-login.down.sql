-- 003 ni qaytarish: kod jadvali va funksiyalar o'chadi; pochta orqali ulangan kirish usullari ham o'chadi
-- (akkauntlarning o'zi, postlari qoladi — faqat pochta bilan kirib bo'lmaydi).
begin;
drop function if exists cm_email_code_set(text, text, int), cm_email_code_check(text, text, int);
drop table if exists cm_email_codes;
delete from cm_identities where provider = 'email';
alter table cm_identities drop constraint if exists cm_identities_provider_check;
alter table cm_identities add constraint cm_identities_provider_check check (provider in ('telegram', 'google'));
commit;
notify pgrst, 'reload schema';
