-- Elink Community: baza testlari (elink_staging). Hammasi bitta tranzaksiyada, oxirida ROLLBACK — bazada hech narsa qolmaydi.
-- Ishga tushirish (serverda): scripts/27.24-community-db-test.sh
-- Har tekshiruv xato bo'lsa "FAIL: ..." bilan to'xtaydi (ON_ERROR_STOP).
\set ON_ERROR_STOP 1
begin;
-- Yordamchilar admin nomidan (service_role'ga vaqtinchalik jadval yaratish huquqi yo'q — bu to'g'ri)
create temp table t_ok(n int) on commit drop;
create temp table t_ids(a bigint, b bigint) on commit drop;
create temp table t_p(id bigint) on commit drop;
grant select, insert on t_ok, t_ids, t_p to public;
create function pg_temp.ok(cond boolean, msg text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', msg; end if; insert into t_ok values (1); end $$;
-- Kutilgan xato: SQL shu SQLSTATE (yoki 'a|b' ro'yxatdagisi) bilan yiqilishi kerak
create function pg_temp.fails(q text, state text, msg text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then
    if sqlstate = any(string_to_array(state, '|')) then insert into t_ok values (1); return; end if;
    raise exception 'FAIL: % (kutilgan %, keldi % %)', msg, state, sqlstate, sqlerrm;
  end;
  raise exception 'FAIL: % (xato kutilgan edi, lekin bajarildi)', msg;
end $$;
set local role service_role;

-- ── Login va sessiya ──
select pg_temp.ok((cm_login('telegram','t-1','','Test Bir','https://t.me/a.jpg','zz_test', repeat('a',64), 30,'ua','1.1.1.1')->>'user_id') is not null, 'yangi login');
select pg_temp.ok((select count(*) from cm_users where username = 'zz_test') = 1, 'username hint');
select pg_temp.ok((cm_login('telegram','t-1','','Boshqa ism','','zz_test', repeat('b',64), 30,'','')->>'linked') = 'false', 'qayta kirish — o''sha akkaunt');
select pg_temp.ok((select count(*) from cm_users where username like 'zz\_test%') = 1, 'qayta kirishda yangi akkaunt ochilmaydi');
select cm_login('google','g-1','x@example.com','Test Ikki','http://bad.example/a.jpg','zz_test', repeat('c',64), 30,'','');
select pg_temp.ok((select count(*) from cm_users where username = 'zz_test_2') = 1, 'band username → _2');
select pg_temp.ok((select avatar_url from cm_users where username = 'zz_test_2') is null, 'http avatar qabul qilinmaydi');
select pg_temp.ok((cm_login('google','g-9','','L','','', repeat('d',64), 30,'','', (select id from cm_users where username='zz_test'))->>'linked') = 'true', 'ikkinchi usulni ulash');
select pg_temp.ok((cm_login('google','g-10','','L','','', repeat('e',64), 30,'','', (select id from cm_users where username='zz_test'))->>'error') = 'provider_taken', 'bir akkauntga ikki Google ulanmaydi');
select pg_temp.ok(cm_session_user(repeat('a',64), 30)->>'username' = 'zz_test', 'sessiya ishlaydi');
select pg_temp.ok(cm_session_user(repeat('f',64), 30) is null, 'noma''lum token');
update cm_sessions set expires_at = now() - interval '1 second' where token_hash = repeat('b',64);
select pg_temp.ok(cm_session_user(repeat('b',64), 30) is null, 'muddati o''tgan sessiya');
select cm_logout(repeat('d',64));
select pg_temp.ok(cm_session_user(repeat('d',64), 30) is null, 'chiqish (logout)');
update cm_users set status = 'banned' where username = 'zz_test_2';
select pg_temp.ok(cm_session_user(repeat('c',64), 30) is null, 'ban — sessiya ishlamaydi');
select pg_temp.ok((cm_login('google','g-1','','','','', repeat('9',64), 30,'','')->>'error') = 'banned', 'ban — qayta kira olmaydi');
update cm_users set status = 'active' where username = 'zz_test_2';

-- ── Rate limit ──
select pg_temp.ok(cm_hit('zz:rl', 60, 2) and cm_hit('zz:rl', 60, 2) and not cm_hit('zz:rl', 60, 2), '3-urinish bloklanadi');
select pg_temp.ok(cm_hit('zz:rl2', 60, 2), 'boshqa kalit alohida');

-- ── Post cheklovlari ──
insert into cm_resource_refs(url_key, name) values ('zz-test.example/a', 'ZZ');
insert into t_ids select (select id from cm_users where username='zz_test'), (select id from cm_users where username='zz_test_2');
select pg_temp.fails($q$insert into cm_posts(user_id,url_key,url,title) select a,'zz-test.example/a','javascript:alert(1)','Sarlavha' from t_ids$q$, '23514', 'javascript: havola');
select pg_temp.fails($q$insert into cm_posts(user_id,url_key,url,title) select a,'zz-test.example/a','https://zz-test.example/a','X' from t_ids$q$, '23514', '1 harfli sarlavha');
select pg_temp.fails($q$insert into cm_posts(user_id,url_key,url,title,tags) select a,'zz-test.example/a','https://zz-test.example/a','Sarlavha','{1,2,3,4,5,6,7,8,9}' from t_ids$q$, '23514', '9 ta teg');
select pg_temp.fails($q$insert into cm_posts(user_id,url_key,url,title,status) select a,'zz-test.example/a','https://zz-test.example/a','Sarlavha','boshqa' from t_ids$q$, '23514', 'noma''lum status');
select pg_temp.fails($q$insert into cm_posts(user_id,url_key,url,title) select a,'yoq.example','https://yoq.example/','Sarlavha' from t_ids$q$, '23503', 'resurs yozuvisiz post');
insert into cm_posts(user_id, url_key, url, title, status, published_at) select a, 'zz-test.example/a', 'https://zz-test.example/a', 'ZZ post', 'published', now() from t_ids;
insert into t_p select id from cm_posts where title = 'ZZ post';

-- ── Hisoblagichlar (triggerlar) ──
insert into cm_likes(user_id, post_id) select a, (select id from t_p) from t_ids union all select b, (select id from t_p) from t_ids;
insert into cm_bookmarks(user_id, post_id) select a, (select id from t_p) from t_ids;
insert into cm_comments(post_id, user_id, body) select (select id from t_p), a, 'birinchi' from t_ids;
insert into cm_comments(post_id, user_id, body) select (select id from t_p), b, 'ikkinchi' from t_ids;
select pg_temp.ok((select like_count = 2 and bookmark_count = 1 and comment_count = 2 from cm_posts where id = (select id from t_p)), 'sonlar oshadi');
select pg_temp.fails($q$insert into cm_likes(user_id, post_id) select a, (select id from t_p) from t_ids$q$, '23505', 'ikki marta like');
delete from cm_likes where user_id = (select a from t_ids);
update cm_comments set status = 'hidden' where body = 'birinchi';
select pg_temp.ok((select like_count = 1 and comment_count = 1 from cm_posts where id = (select id from t_p)), 'like olinsa / izoh yashirilsa kamayadi');
update cm_comments set status = 'published' where body = 'birinchi';
select pg_temp.ok((select comment_count = 2 from cm_posts where id = (select id from t_p)), 'qaytarilgan izoh yana sanaladi');

-- ── Obuna, shikoyat, bildirishnoma cheklovlari ──
select pg_temp.fails($q$insert into cm_follows(follower_id, followee_id) select a, a from t_ids$q$, '23514', 'o''ziga obuna');
insert into cm_follows(follower_id, followee_id) select a, b from t_ids;
select pg_temp.fails($q$insert into cm_follows(follower_id, followee_id) select a, b from t_ids$q$, '23505', 'ikki marta obuna');
select pg_temp.fails($q$insert into cm_reports(reporter_id, post_id, target_user_id, reason) select a, (select id from t_p), b, 'spam' from t_ids$q$, '23514', 'shikoyatda ikki nishon');
select pg_temp.fails($q$insert into cm_reports(reporter_id, reason) select a, 'spam' from t_ids$q$, '23514', 'shikoyatda nishon yo''q');
select pg_temp.fails($q$insert into cm_reports(reporter_id, post_id, reason) select a, (select id from t_p), 'x' from t_ids$q$, '23514', 'juda qisqa sabab');
select pg_temp.fails($q$insert into cm_notifications(user_id, kind) select a, 'hack' from t_ids$q$, '23514', 'noma''lum bildirishnoma turi');
select pg_temp.fails($q$update cm_users set role = 'superadmin' where username = 'zz_test'$q$, '23514', 'noma''lum rol');

-- ── O'chirish zanjiri: akkaunt o'chsa — postlari, like'lari, sessiyalari ham ──
delete from cm_users where username = 'zz_test';
select pg_temp.ok((select count(*) from cm_posts where title = 'ZZ post') = 0, 'post o''chdi');
select pg_temp.ok((select count(*) from cm_sessions where token_hash = repeat('a',64)) = 0, 'sessiya o''chdi');
select pg_temp.ok((select count(*) from cm_follows where follower_id = (select a from t_ids)) = 0, 'obuna o''chdi');

-- ── Tashqi rollar: anon / authenticated hech narsa ko'rmaydi va qila olmaydi ──
-- (42501 = ruxsat yo'q; 42P01/42883 = sxemaga kirish huquqi yo'qligi sababli jadval/funksiya umuman ko'rinmaydi)
reset role;
set local role anon;
select pg_temp.fails('select count(*) from cm_users', '42501|42P01|42883', 'anon cm_users o''qiy olmaydi');
select pg_temp.fails('select count(*) from cm_sessions', '42501|42P01|42883', 'anon cm_sessions o''qiy olmaydi');
select pg_temp.fails($q$select cm_session_user(repeat('a',64), 30)$q$, '42501|42P01|42883', 'anon cm_session_user chaqira olmaydi');
select pg_temp.fails($q$select cm_hit('x', 60, 1)$q$, '42501|42P01|42883', 'anon cm_hit chaqira olmaydi');
reset role;
set local role authenticated;
select pg_temp.fails('select count(*) from cm_posts', '42501|42P01|42883', 'authenticated cm_posts o''qiy olmaydi');
select pg_temp.fails($q$select cm_login('telegram','x','','x','','', repeat('a',64), 1,'','')$q$, '42501|42P01|42883', 'authenticated cm_login chaqira olmaydi');
reset role;
select 'DB TEST OK: ' || count(*) || ' ta tekshiruv' from t_ok;
rollback;
