-- Elink Community: asosiy jadvallar (001). Qaytarish: 001-community-core.down.sql
-- Ishga tushirish: elink_owner sifatida (psql: SET ROLE elink_owner), bitta tranzaksiyada.
-- Hamma jadval public sxemada "cm_" prefiksi bilan: PostgREST sozlamasi o'zgarmaydi (faqat public ochiq).
-- Kirish faqat server orqali (service_role, PostgREST). RLS yoqilgan, anon/authenticated'ga huquq yo'q.
begin;

-- ── Foydalanuvchilar va login ─────────────────────────────────────────────
create table cm_users (
  id            bigint generated always as identity primary key,
  username      text not null unique check (username ~ '^[a-z0-9_]{3,24}$'),
  display_name  text not null check (char_length(display_name) between 1 and 60),
  avatar_url    text check (avatar_url is null or avatar_url ~ '^https://'),
  bio           text not null default '' check (char_length(bio) <= 300),
  role          text not null default 'user' check (role in ('user', 'moderator', 'admin')),
  status        text not null default 'active' check (status in ('active', 'banned')),
  lang          text not null default 'uz' check (lang in ('uz', 'ru', 'en')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Bir odamning bir nechta kirish usuli (Telegram + Google) bitta akkauntga ulanadi
create table cm_identities (
  provider    text not null check (provider in ('telegram', 'google')),
  subject     text not null check (char_length(subject) between 1 and 128),
  user_id     bigint not null references cm_users(id) on delete cascade,
  email       text,
  created_at  timestamptz not null default now(),
  last_login  timestamptz not null default now(),
  primary key (provider, subject),
  unique (user_id, provider)
);

-- Sessiya: brauzerdagi tasodifiy token'ning faqat SHA-256 xeshi (hex) saqlanadi
create table cm_sessions (
  token_hash    text primary key check (token_hash ~ '^[0-9a-f]{64}$'),
  user_id       bigint not null references cm_users(id) on delete cascade,
  created_at    timestamptz not null default now(),
  last_used_at  timestamptz not null default now(),
  expires_at    timestamptz not null,
  user_agent    text,
  ip            text
);
create index cm_sessions_user on cm_sessions(user_id);
create index cm_sessions_expires on cm_sessions(expires_at);

-- ── Resurslar va postlar ──────────────────────────────────────────────────
-- Katalog resursining barqaror kaliti: normallashtirilgan URL. Katalogning o'zi (data.js + site_resources) yagona manba.
create table cm_resource_refs (
  url_key      text primary key check (char_length(url_key) between 4 and 500),
  name         text not null,
  category_id  text,
  in_catalog   boolean not null default false,
  created_at   timestamptz not null default now()
);

create table cm_posts (
  id              bigint generated always as identity primary key,
  user_id         bigint not null references cm_users(id) on delete cascade,
  url_key         text not null references cm_resource_refs(url_key),
  url             text not null check (url ~ '^https?://' and char_length(url) <= 1000),
  title           text not null check (char_length(title) between 2 and 140),
  body            text not null default '' check (char_length(body) <= 2000),
  category_id     text,
  tags            text[] not null default '{}' check (cardinality(tags) <= 8),
  meta            jsonb not null default '{}',     -- sayt sarlavhasi, tavsifi, og:image (metadata olishdan)
  status          text not null default 'pending' check (status in ('pending', 'published', 'hidden', 'removed')),
  like_count      int not null default 0,
  comment_count   int not null default 0,
  bookmark_count  int not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  published_at    timestamptz
);
create index cm_posts_feed on cm_posts(published_at desc, id desc) where status = 'published';
create index cm_posts_user on cm_posts(user_id, created_at desc);
create index cm_posts_resource on cm_posts(url_key, published_at desc) where status = 'published';
create index cm_posts_pending on cm_posts(created_at) where status = 'pending';
create index cm_posts_tags on cm_posts using gin(tags);

-- ── Ijtimoiy aloqalar ─────────────────────────────────────────────────────
create table cm_follows (
  follower_id  bigint not null references cm_users(id) on delete cascade,
  followee_id  bigint not null references cm_users(id) on delete cascade,
  created_at   timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);
create index cm_follows_followee on cm_follows(followee_id);

create table cm_likes (
  user_id     bigint not null references cm_users(id) on delete cascade,
  post_id     bigint not null references cm_posts(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, post_id)
);
create index cm_likes_post on cm_likes(post_id);

create table cm_comments (
  id          bigint generated always as identity primary key,
  post_id     bigint not null references cm_posts(id) on delete cascade,
  user_id     bigint not null references cm_users(id) on delete cascade,
  parent_id   bigint references cm_comments(id) on delete cascade,
  body        text not null check (char_length(body) between 1 and 1000),
  status      text not null default 'published' check (status in ('published', 'hidden', 'removed')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index cm_comments_post on cm_comments(post_id, created_at);

create table cm_bookmarks (
  user_id     bigint not null references cm_users(id) on delete cascade,
  post_id     bigint not null references cm_posts(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, post_id)
);

create table cm_collections (
  id           bigint generated always as identity primary key,
  user_id      bigint not null references cm_users(id) on delete cascade,
  title        text not null check (char_length(title) between 1 and 80),
  description  text not null default '' check (char_length(description) <= 300),
  is_public    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index cm_collections_user on cm_collections(user_id);

-- To'plamga resurs (url_key) qo'shiladi, post emas: bitta resurs bir marta
create table cm_collection_items (
  collection_id  bigint not null references cm_collections(id) on delete cascade,
  url_key        text not null references cm_resource_refs(url_key),
  note           text not null default '' check (char_length(note) <= 200),
  created_at     timestamptz not null default now(),
  primary key (collection_id, url_key)
);

create table cm_notifications (
  id          bigint generated always as identity primary key,
  user_id     bigint not null references cm_users(id) on delete cascade,
  actor_id    bigint references cm_users(id) on delete cascade,
  kind        text not null check (kind in ('follow', 'like', 'comment', 'reply', 'post_published', 'post_rejected')),
  post_id     bigint references cm_posts(id) on delete cascade,
  comment_id  bigint references cm_comments(id) on delete cascade,
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index cm_notifications_user on cm_notifications(user_id, created_at desc);
create index cm_notifications_unread on cm_notifications(user_id) where read_at is null;

-- ── Moderatsiya ───────────────────────────────────────────────────────────
create table cm_reports (
  id              bigint generated always as identity primary key,
  reporter_id     bigint not null references cm_users(id) on delete cascade,
  post_id         bigint references cm_posts(id) on delete cascade,
  comment_id      bigint references cm_comments(id) on delete cascade,
  target_user_id  bigint references cm_users(id) on delete cascade,
  reason          text not null check (char_length(reason) between 3 and 500),
  status          text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  resolved_by     bigint references cm_users(id) on delete set null,
  resolved_at     timestamptz,
  created_at      timestamptz not null default now(),
  check (num_nonnulls(post_id, comment_id, target_user_id) = 1)
);
create index cm_reports_open on cm_reports(created_at) where status = 'open';

create table cm_moderation_log (
  id            bigint generated always as identity primary key,
  moderator_id  bigint references cm_users(id) on delete set null,
  action        text not null,
  target_type   text not null check (target_type in ('post', 'comment', 'user', 'report')),
  target_id     bigint not null,
  note          text not null default '',
  created_at    timestamptz not null default now()
);

-- So'rov cheklovi (bir nechta konteynerda ham bir xil ishlaydi)
create table cm_rate_limits (
  key           text not null,
  window_start  timestamptz not null,
  hits          int not null default 1,
  primary key (key, window_start)
);

-- ── Hisoblagichlar (trigger) ──────────────────────────────────────────────
create function cm_count_trg() returns trigger language plpgsql as $$
declare d int := case when tg_op = 'INSERT' then 1 else -1 end;
        pid bigint := coalesce(new.post_id, old.post_id);
begin
  if tg_table_name = 'cm_likes' then update cm_posts set like_count = greatest(like_count + d, 0) where id = pid;
  elsif tg_table_name = 'cm_bookmarks' then update cm_posts set bookmark_count = greatest(bookmark_count + d, 0) where id = pid;
  end if;
  return null;
end $$;
create trigger cm_likes_count after insert or delete on cm_likes for each row execute function cm_count_trg();
create trigger cm_bookmarks_count after insert or delete on cm_bookmarks for each row execute function cm_count_trg();

-- Izohlar soni faqat ko'rinadigan izohlar bo'yicha
create function cm_comment_count_trg() returns trigger language plpgsql as $$
declare pid bigint := coalesce(new.post_id, old.post_id);
begin
  update cm_posts set comment_count = (select count(*) from cm_comments where post_id = pid and status = 'published') where id = pid;
  return null;
end $$;
create trigger cm_comments_count after insert or update of status or delete on cm_comments for each row execute function cm_comment_count_trg();

-- ── Funksiyalar (server RPC orqali chaqiradi) ─────────────────────────────

-- So'rov cheklovi: true = ruxsat, false = limit oshdi
create function cm_hit(p_key text, p_window_secs int, p_max int) returns boolean language plpgsql as $$
declare w timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_secs) * p_window_secs);
        n int;
begin
  insert into cm_rate_limits(key, window_start) values (p_key, w)
  on conflict (key, window_start) do update set hits = cm_rate_limits.hits + 1
  returning hits into n;
  if random() < 0.01 then delete from cm_rate_limits where window_start < now() - interval '1 day'; end if;
  return n <= p_max;
end $$;

-- Takrorlanmaydigan username: "ali" band bo'lsa "ali_2", "ali_3"...
create function cm_free_username(p_hint text) returns text language plpgsql as $$
declare base text := left(regexp_replace(lower(coalesce(p_hint, '')), '[^a-z0-9_]', '', 'g'), 20);
        u text; i int := 1;
begin
  if char_length(base) < 3 then base := 'user' || base; end if;
  u := base;
  while exists (select 1 from cm_users where username = u) loop
    i := i + 1; u := left(base, 20) || '_' || i;
  end loop;
  return u;
end $$;

-- Login: kirish usuli tekshirilgandan keyin server chaqiradi. Yangi odam bo'lsa akkaunt yaratadi,
-- p_link_user_id berilsa (allaqachon kirgan odam) yangi usulni shu akkauntga ulaydi. Sessiya yaratadi.
create function cm_login(p_provider text, p_subject text, p_email text, p_name text, p_avatar text, p_username_hint text,
                         p_token_hash text, p_ttl_days int, p_user_agent text, p_ip text, p_link_user_id bigint default null)
returns jsonb language plpgsql as $$
declare uid bigint; st text; linked boolean := false;
begin
  select user_id into uid from cm_identities where provider = p_provider and subject = p_subject;
  if uid is null and p_link_user_id is not null then
    if exists (select 1 from cm_identities where user_id = p_link_user_id and provider = p_provider) then
      return jsonb_build_object('error', 'provider_taken');   -- bu akkauntda shu turdagi boshqa login bor
    end if;
    uid := p_link_user_id; linked := true;
    insert into cm_identities(provider, subject, user_id, email) values (p_provider, p_subject, uid, p_email);
  elsif uid is null then
    insert into cm_users(username, display_name, avatar_url)
      values (cm_free_username(coalesce(nullif(p_username_hint, ''), split_part(coalesce(p_email, ''), '@', 1))),
              left(coalesce(nullif(trim(p_name), ''), 'Elink user'), 60),
              case when p_avatar ~ '^https://' then p_avatar end)
      returning id into uid;
    insert into cm_identities(provider, subject, user_id, email) values (p_provider, p_subject, uid, p_email);
  else
    update cm_identities set last_login = now(), email = coalesce(p_email, email) where provider = p_provider and subject = p_subject;
  end if;
  select status into st from cm_users where id = uid;
  if st = 'banned' then return jsonb_build_object('error', 'banned'); end if;
  insert into cm_sessions(token_hash, user_id, expires_at, user_agent, ip)
    values (p_token_hash, uid, now() + make_interval(days => p_ttl_days), left(p_user_agent, 300), left(p_ip, 64));
  return jsonb_build_object('user_id', uid, 'linked', linked);
end $$;

-- Sessiya bo'yicha foydalanuvchi. Faol sessiya soatiga bir marta uzaytiriladi (sliding)
create function cm_session_user(p_token_hash text, p_ttl_days int) returns jsonb language plpgsql as $$
declare s cm_sessions; u cm_users;
begin
  select * into s from cm_sessions where token_hash = p_token_hash and expires_at > now();
  if not found then return null; end if;
  select * into u from cm_users where id = s.user_id;
  if u.status <> 'active' then return null; end if;
  if s.last_used_at < now() - interval '1 hour' then
    update cm_sessions set last_used_at = now(), expires_at = now() + make_interval(days => p_ttl_days) where token_hash = p_token_hash;
  end if;
  return jsonb_build_object('id', u.id, 'username', u.username, 'display_name', u.display_name, 'avatar_url', u.avatar_url,
    'role', u.role, 'lang', u.lang,
    'providers', (select coalesce(jsonb_agg(provider order by provider), '[]') from cm_identities where user_id = u.id));
end $$;

-- ── Huquqlar ──────────────────────────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['cm_users','cm_identities','cm_sessions','cm_resource_refs','cm_posts','cm_follows','cm_likes',
    'cm_comments','cm_bookmarks','cm_collections','cm_collection_items','cm_notifications','cm_reports','cm_moderation_log','cm_rate_limits']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on %I to service_role', t);
  end loop;
end $$;
revoke all on function cm_hit(text, int, int), cm_free_username(text), cm_session_user(text, int),
  cm_login(text, text, text, text, text, text, text, int, text, text, bigint) from public, anon, authenticated;
grant execute on function cm_hit(text, int, int), cm_free_username(text), cm_session_user(text, int),
  cm_login(text, text, text, text, text, text, text, int, text, text, bigint) to service_role;

commit;
notify pgrst, 'reload schema';
