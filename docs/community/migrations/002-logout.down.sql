begin;
drop function if exists cm_logout(text), cm_logout_all(text);
commit;
notify pgrst, 'reload schema';
