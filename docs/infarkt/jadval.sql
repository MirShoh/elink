-- Hikoya-o'yin natijalari (/game/infarkt/). elink_staging'da qo'llangan (2026-12-24); elink (production) bazasida faqat alohida ruxsat bilan. elink_owner nomidan.
create table if not exists public.infarkt_results (
  id          text primary key check (id ~ '^[0-9a-f]{32}$'),
  ism         text not null check (char_length(ism) between 2 and 40),
  familiya    text not null check (char_length(familiya) between 2 and 40),
  yonalish    text not null check (char_length(yonalish) between 2 and 80),
  bosqich     text not null check (bosqich in ('Bakalavriat', 'Magistratura')),
  kurs        smallint not null check (kurs between 1 and case when bosqich = 'Magistratura' then 2 else 5 end),
  done        boolean not null default false,
  ball smallint not null, foiz smallint not null, pre smallint not null, post smallint not null,
  kun smallint not null, sos smallint not null, yurak smallint not null, kechikish smallint not null,
  vada        text not null default '',
  javoblar    jsonb not null default '{}',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists infarkt_results_updated on public.infarkt_results (updated_at desc);
grant select, insert, update, delete on public.infarkt_results to service_role;
notify pgrst, 'reload schema';
