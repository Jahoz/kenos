-- KENOS security tests — the ether's counts tell the truth (PORT_WEB_V4
-- §10.3, S16 and S17): a body the broom dissolves was never a birth,
-- and the reaper folds the readers into their day before the journal
-- that proves them burns — whether or not a guardian ever looked.
begin;
select plan(10);

create schema if not exists tests;
grant usage on schema tests to authenticated;
create table if not exists tests.mt_marks (label text primary key, n integer not null);

-- ── S16 — a dissolved newborn was never a birth ────────────────────────
insert into tests.mt_marks (label, n)
select 'before', coalesce((select m.new_users from public.kenos_metrics_daily m where m.day = current_date), 0);

insert into auth.users (id, email, aud, role, created_at) values
  ('00000000-0000-4000-8000-0000000000b6', 'mt-newborn@test.kenos', 'authenticated', 'authenticated', now()),
  ('00000000-0000-4000-8000-0000000000b7', 'mt-lived@test.kenos', 'authenticated', 'authenticated', now() - interval '1 hour'),
  ('00000000-0000-4000-8000-0000000000b8', 'mt-smoke@test.kenos', 'authenticated', 'authenticated', now()),
  ('00000000-0000-4000-8000-0000000000b9', 'mt-reader@test.kenos', 'authenticated', 'authenticated', now());

select is(
  (select m.new_users from public.kenos_metrics_daily m where m.day = current_date),
  (select n from tests.mt_marks where label = 'before') + 4,
  'every body is a birth on the day it arrives'
);

delete from auth.users where id = '00000000-0000-4000-8000-0000000000b6';
select is(
  (select m.new_users from public.kenos_metrics_daily m where m.day = current_date),
  (select n from tests.mt_marks where label = 'before') + 3,
  'a body younger than a quarter of an hour takes its birth back when it leaves'
);

delete from auth.users where id = '00000000-0000-4000-8000-0000000000b7';
select is(
  (select m.new_users from public.kenos_metrics_daily m where m.day = current_date),
  (select n from tests.mt_marks where label = 'before') + 3,
  'a body that lived past the quarter hour keeps its birthday'
);

-- The broom itself, as the nightly smoke calls it.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000b8","role":"authenticated"}', true);
select lives_ok(
  $$select public.dissolve_body()$$,
  'the broom unmakes the fresh body that asks'
);
reset role;
select is(
  (select m.new_users from public.kenos_metrics_daily m where m.day = current_date),
  (select n from tests.mt_marks where label = 'before') + 2,
  'the nightly smoke leaves no birth behind'
);

-- ── S17 — the fold before the burn ──────────────────────────────────────
-- Two readers yesterday (a minute before midnight: on yesterday's date
-- and still inside the journal at any hour but the day's last minute),
-- one the day before (twenty-five hours before today: the reaper burns
-- it). Anchored to the day, never to « n hours ago »: twenty hours ago
-- is yesterday at ten in the morning and today at ten at night — the
-- proof passed the morning smoke and failed at 22 h 50 (30/12).
insert into auth.users (id, email, aud, role, created_at) values
  ('00000000-0000-4000-8000-0000000000ba', 'mt-second@test.kenos', 'authenticated', 'authenticated', now()),
  ('00000000-0000-4000-8000-0000000000bb', 'mt-older@test.kenos', 'authenticated', 'authenticated', now());
insert into public.kenos_reads (reader_id, echo_id, read_at) values
  ('00000000-0000-4000-8000-0000000000b9', gen_random_uuid(), date_trunc('day', now()) - interval '1 minute'),
  ('00000000-0000-4000-8000-0000000000ba', gen_random_uuid(), date_trunc('day', now()) - interval '1 minute'),
  ('00000000-0000-4000-8000-0000000000bb', gen_random_uuid(), date_trunc('day', now()) - interval '25 hours');

-- A day nobody watched has no row: the reaper gives it one.
delete from public.kenos_metrics_daily where day = current_date - 1;
select public.kenos_purge();
select is(
  (select m.active_readers from public.kenos_metrics_daily m where m.day = current_date - 1),
  2::integer,
  'the reaper folds yesterday''s readers into a row of their own, before the journal burns'
);
select is(
  (select count(*)::integer from public.kenos_metrics_daily where day = current_date - 2),
  0::integer,
  'the fold reaches yesterday and today, never further'
);
select is(
  (select count(*)::integer from public.kenos_reads where read_at < now() - interval '1 day'),
  0::integer,
  'the journal older than a day is gone'
);
select is(
  (select count(*)::integer from public.kenos_reads where reader_id = '00000000-0000-4000-8000-0000000000b9'),
  1::integer,
  'yesterday''s young reads stay — their truth is folded anyway'
);
select public.kenos_purge();
select is(
  (select m.active_readers from public.kenos_metrics_daily m where m.day = current_date - 1),
  2::integer,
  'a second passage of the reaper never lowers a day'
);

select * from finish();
rollback;
