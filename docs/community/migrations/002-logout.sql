-- 002: chiqish funksiyalari. Qaytarish: 002-logout.down.sql
begin;
-- Bitta sessiyani o'chirish (joriy qurilma)
create function cm_logout(p_token_hash text) returns void language sql as $$
  delete from cm_sessions where token_hash = p_token_hash;
$$;
-- Shu odamning barcha sessiyalari (barcha qurilmalardan chiqish)
create function cm_logout_all(p_token_hash text) returns int language sql as $$
  with u as (select user_id from cm_sessions where token_hash = p_token_hash),
       d as (delete from cm_sessions where user_id in (select user_id from u) returning 1)
  select count(*)::int from d;
$$;
revoke all on function cm_logout(text), cm_logout_all(text) from public, anon, authenticated;
grant execute on function cm_logout(text), cm_logout_all(text) to service_role;
commit;
notify pgrst, 'reload schema';
