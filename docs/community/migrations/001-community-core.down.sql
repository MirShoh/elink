-- 001 ni qaytarish: barcha community jadvallari va funksiyalari o'chadi (ichidagi ma'lumot bilan birga!)
-- Faqat test bazada yoki zaxira olingandan keyin ishlating.
begin;
drop table if exists cm_rate_limits, cm_moderation_log, cm_reports, cm_notifications, cm_collection_items, cm_collections,
  cm_bookmarks, cm_comments, cm_likes, cm_follows, cm_posts, cm_resource_refs, cm_sessions, cm_identities, cm_users cascade;
drop function if exists cm_count_trg(), cm_comment_count_trg(), cm_hit(text, int, int), cm_free_username(text),
  cm_session_user(text, int), cm_login(text, text, text, text, text, text, text, int, text, text, bigint);
commit;
notify pgrst, 'reload schema';
