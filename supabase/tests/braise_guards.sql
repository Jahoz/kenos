-- KENOS security tests — LA BRAISE's guards (docs/PORT_WEB_V4.md, D4).
-- An extinguished body creates no new addressing: launch_echo said it
-- since V3.60, rebound_echo forgot it. The phoenix is a launch too.
-- And the guardian's live count tells the truth: a fingerprint that
-- died and waits for the reaper is ash, not a pending ember.
begin;
select plan(8);

create schema if not exists tests;
grant usage on schema tests to authenticated;

-- c1: the reader whose body will transmit its ember; c2: launches the
-- echo c1 reads. c3: the new body that claims c1's ember — and inherits
-- the lineage c1 earned. c4 and c5: a living reader and its author.
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-4000-8000-0000000000d1', 'bg-c1@test.kenos', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-0000000000d2', 'bg-c2@test.kenos', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-0000000000d3', 'bg-c3@test.kenos', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-0000000000d4', 'bg-c4@test.kenos', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-0000000000d5', 'bg-c5@test.kenos', 'authenticated', 'authenticated');

-- Scratch: the echoes the fixtures launch, and the embers the forge
-- returned (the key crosses the wire exactly once — the table stands
-- for the traveller's link).
create table if not exists tests.bg_echoes (label text primary key, echo_id uuid);
truncate tests.bg_echoes;
create table if not exists tests.bg_keys (label text primary key, token text);
truncate tests.bg_keys;
grant select, insert, update, truncate on table tests.bg_echoes to authenticated;
grant select, insert, update, truncate on table tests.bg_keys to authenticated;

-- ── Fixtures ───────────────────────────────────────────────────────────
-- c2 launches e1; c1 reads it — a lineage is born, in its ten-minute
-- window. c5 launches e2; c4 reads it.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d2","role":"authenticated"}', true);
insert into tests.bg_echoes (label, echo_id)
select 'e1', id from public.launch_echo('bg-la-un', '', 0.5, 0.31, 0.5, 'TEAL');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d1","role":"authenticated"}', true);
select public.consume_echo((select echo_id from tests.bg_echoes where label = 'e1')) is not null;
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d5","role":"authenticated"}', true);
insert into tests.bg_echoes (label, echo_id)
select 'e2', id from public.launch_echo('bg-la-deux', '', 0.5, 0.32, 0.5, 'INDIGO');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d4","role":"authenticated"}', true);
select public.consume_echo((select echo_id from tests.bg_echoes where label = 'e2')) is not null;
reset role;

-- The guardian's stock before anything is forged (another proof may
-- have left a living ember on this ether: the difference is the truth).
create table if not exists tests.bg_pending (label text primary key, n integer not null);
truncate tests.bg_pending;
grant select, insert, update, truncate on table tests.bg_pending to authenticated;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d9","role":"authenticated","app_metadata":{"role":"admin"}}', true);
insert into tests.bg_pending (label, n)
select 'before', (public.admin_fetch_metrics() -> 'live' ->> 'braises_pending')::integer;
reset role;

-- ── A. The forge: the guardian counts the ember alive ──────────────────
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d1","role":"authenticated"}', true);
insert into tests.bg_keys (label, token) values ('k1', public.forge_passage());
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d9","role":"authenticated","app_metadata":{"role":"admin"}}', true);
select is(
  (public.admin_fetch_metrics() -> 'live' ->> 'braises_pending')::integer,
  (select n from tests.bg_pending where label = 'before') + 1,
  'the guardian counts the forged ember — alive for ten minutes'
);
reset role;

-- ── B. The claim: c1 is extinguished, c3 carries the ember ─────────────
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d3","role":"authenticated"}', true);
select lives_ok(
  $$select public.claim_passage((select token from tests.bg_keys where label = 'k1'))$$,
  'the new body claims the ember'
);
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d9","role":"authenticated","app_metadata":{"role":"admin"}}', true);
select is(
  (public.admin_fetch_metrics() -> 'live' ->> 'braises_pending')::integer,
  (select n from tests.bg_pending where label = 'before'),
  'a claimed ember leaves no fingerprint to count'
);
reset role;

-- ── C. The extinguished body creates no new addressing ─────────────────
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d1","role":"authenticated"}', true);
select throws_ok(
  $$select * from public.rebound_echo(
       (select echo_id from tests.bg_echoes where label = 'e1'),
       0, 0.5, 0.5, 0.9, 'bg-phoenix-mort', '')$$,
  'P0001', 'KENOS_BRAISE_PASSED',
  'an extinguished body creates no new addressing — on the phoenix''s road too'
);
reset role;

-- The heir holds what the old body read (claim_passage remaps the
-- lineages): the same phoenix rises under the living body.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d3","role":"authenticated"}', true);
select is(
  (select r.momentum from public.rebound_echo(
       (select echo_id from tests.bg_echoes where label = 'e1'),
       0, 0.5, 0.5, 0.9, 'bg-phoenix-vivant', '') r),
  1,
  'the body that received the ember rises the phoenix the old one read'
);
reset role;

-- A living body that never transmitted rebounces as before.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d4","role":"authenticated"}', true);
select is(
  (select r.momentum from public.rebound_echo(
       (select echo_id from tests.bg_echoes where label = 'e2'),
       0, 0.5, 0.5, 0.9, 'bg-phoenix-lecteur', '') r),
  1,
  'a living body rebounces — momentum 1, the gate unchanged'
);
reset role;

-- ── D. The reaper's leavings are not a stock ───────────────────────────
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d5","role":"authenticated"}', true);
insert into tests.bg_keys (label, token) values ('k2', public.forge_passage());
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d9","role":"authenticated","app_metadata":{"role":"admin"}}', true);
select is(
  (public.admin_fetch_metrics() -> 'live' ->> 'braises_pending')::integer,
  (select n from tests.bg_pending where label = 'before') + 1,
  'a second ember, alive, is counted too'
);
reset role;

-- Ten minutes pass for k2; the reaper has not come yet.
update public.kenos_passages
   set expires_at = now() - interval '1 second'
 where key_hash = encode(digest((select token from tests.bg_keys where label = 'k2'), 'sha256'), 'hex');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d9","role":"authenticated","app_metadata":{"role":"admin"}}', true);
select is(
  (public.admin_fetch_metrics() -> 'live' ->> 'braises_pending')::integer,
  (select n from tests.bg_pending where label = 'before'),
  'an ember dead for ten minutes is ash — the guardian counts it no more'
);
reset role;

select * from finish();
rollback;
