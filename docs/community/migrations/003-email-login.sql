-- Elink Community: pochta bilan kirish (6 xonali kod). Kod bazada faqat xesh ko'rinishida, 10 daqiqa yashaydi,
-- 5 ta noto'g'ri urinishdan keyin yaroqsiz. Kirish usuli 'email' (subject = kichik harfli pochta manzili).
begin;
alter table cm_identities drop constraint if exists cm_identities_provider_check;
alter table cm_identities add constraint cm_identities_provider_check check (provider in ('telegram', 'google', 'email'));

create table cm_email_codes (
  email       text primary key check (char_length(email) between 3 and 254),
  code_hash   text not null,
  expires_at  timestamptz not null,
  attempts    int not null default 0,
  created_at  timestamptz not null default now()
);
alter table cm_email_codes enable row level security;
revoke all on cm_email_codes from public, anon, authenticated;
grant select, insert, update, delete on cm_email_codes to service_role;

-- Yangi kod (eskisi almashtiriladi, urinishlar nollanadi); eskirgan yozuvlar tozalanadi
create function cm_email_code_set(p_email text, p_hash text, p_ttl_secs int) returns void language sql as $$
  insert into cm_email_codes(email, code_hash, expires_at) values (p_email, p_hash, now() + make_interval(secs => p_ttl_secs))
    on conflict (email) do update set code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0, created_at = now();
  delete from cm_email_codes where expires_at < now() - interval '1 day';
$$;

-- Kodni tekshirish: 'ok' (kod o'chiriladi) | 'bad' | 'expired' | 'locked'
create function cm_email_code_check(p_email text, p_hash text, p_max int) returns text language plpgsql as $$
declare r cm_email_codes;
begin
  select * into r from cm_email_codes where email = p_email for update;
  if not found or r.expires_at < now() then return 'expired'; end if;
  if r.attempts >= p_max then return 'locked'; end if;
  if r.code_hash <> p_hash then
    update cm_email_codes set attempts = attempts + 1 where email = p_email;
    return 'bad';
  end if;
  delete from cm_email_codes where email = p_email;
  return 'ok';
end $$;

revoke all on function cm_email_code_set(text, text, int), cm_email_code_check(text, text, int) from public, anon, authenticated;
grant execute on function cm_email_code_set(text, text, int), cm_email_code_check(text, text, int) to service_role;
commit;
notify pgrst, 'reload schema';
