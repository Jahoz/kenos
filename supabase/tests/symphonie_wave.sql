-- KENOS security tests — the Symphonie's three gestures (V4,
-- 20261230051000): a wave can be held, carry a phrase, join another
-- traveller's wave — and the ether, not the client, holds the law of
-- each. The gates of the traversable void on emit_frequency and
-- rebound_echo. One door each, no zombie overload (seed_one_law).
begin;
select plan(38);

create schema if not exists tests;
grant usage on schema tests to authenticated;

-- Scratch table for ids the RPCs do not return (a wave's id, an echo's
-- id before its consumption): postgres-owned, readable by the roles.
create table if not exists tests.sw_waves (label text primary key, id uuid not null);
truncate tests.sw_waves;
grant select, insert on table tests.sw_waves to authenticated;

insert into auth.users (id, email, aud, role, created_at) values
  ('00000000-0000-4000-8000-0000000000a7', 'sw-a7@test.kenos', 'authenticated', 'authenticated', now()),
  ('00000000-0000-4000-8000-0000000000a8', 'sw-a8@test.kenos', 'authenticated', 'authenticated', now()),
  ('00000000-0000-4000-8000-0000000000b4', 'sw-b4@test.kenos', 'authenticated', 'authenticated', now()),
  ('00000000-0000-4000-8000-0000000000b5', 'sw-b5@test.kenos', 'authenticated', 'authenticated', now());

-- ── A. One door each, and the hearing carries no name ───────────────────
select is(
  (select count(*) from pg_proc p
     join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'emit_frequency'),
  1::bigint,
  'exactly one emit_frequency overload — the four-argument call can never meet a PostgREST ambiguity'
);
select is(
  (select count(*) from pg_proc p
     join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'fetch_nearby_frequencies'),
  1::bigint,
  'exactly one fetch_nearby_frequencies overload'
);
select is(
  (select count(*) from pg_proc p
     join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'rebound_echo'),
  1::bigint,
  'exactly one rebound_echo overload'
);
select is(
  (select count(*)
     from pg_proc p, unnest(p.proargnames) as arg
    where p.oid = to_regprocedure('public.fetch_nearby_frequencies(double precision,double precision,double precision,integer)')
      and arg = 'author_id'),
  0::bigint,
  'the hearing never names a traveller — no author_id leaves the ether'
);

-- ── B. The Flutter client's door still opens (a7) ───────────────────────
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a7","role":"authenticated"}', true);

select lives_ok(
  $$select public.emit_frequency(0.5::float8, 0.5::float8, 9::smallint, 2::smallint)$$,
  'the four-argument call — the Flutter client''s own — still crosses'
);
reset role;
insert into tests.sw_waves (label, id)
select 'a7-door', id from public.kenos_frequencies
where author_id = '00000000-0000-4000-8000-0000000000a7' and x_pos = 0.5;

-- ── C. The gate of the traversable void (a7) ────────────────────────────
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a7","role":"authenticated"}', true);

select lives_ok(
  $$select public.emit_frequency(-0.45::float8, 1.45::float8, 9::smallint, 2::smallint)$$,
  'a wave rises in the traversable void, beyond the old square'
);
select throws_ok(
  $$select public.emit_frequency(1.7::float8, 0.5::float8, 9::smallint, 2::smallint)$$,
  'P0001', 'KENOS_INVALID_COORDS',
  'past the far shore of the void, the wall holds'
);
select throws_ok(
  $$select public.emit_frequency(-0.7::float8, 0.5::float8, 9::smallint, 2::smallint)$$,
  'P0001', 'KENOS_INVALID_COORDS',
  'past the near shore of the void, the wall holds too'
);
select throws_ok(
  $$select public.emit_frequency(null::float8, 0.5::float8, 9::smallint, 2::smallint)$$,
  'P0001', 'KENOS_INVALID_COORDS',
  'no wave without a place'
);

-- ── D. Held (a8) ────────────────────────────────────────────────────────
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a8","role":"authenticated"}', true);

select lives_ok(
  $$select public.emit_frequency(0.6::float8, 0.6::float8, 4::smallint, 1::smallint, 2400::integer)$$,
  'a wave can be held — the hold crosses the ether'
);
select throws_ok(
  $$select public.emit_frequency(0.6::float8, 0.6::float8, 4::smallint, 1::smallint, 9001::integer)$$,
  'P0001', 'KENOS_INVALID_HOLD',
  'a hold longer than nine seconds is not a hold'
);
select throws_ok(
  $$select public.emit_frequency(0.6::float8, 0.6::float8, 4::smallint, 1::smallint, -1::integer)$$,
  'P0001', 'KENOS_INVALID_HOLD',
  'a negative hold is nothing'
);

-- ── E. Phrased (a8 — two emissions left under the chord ceiling) ────────
select lives_ok(
  $$select public.emit_frequency(0.4::float8, 0.4::float8, 7::smallint, 0::smallint, 300::integer,
      '[{"x":0.4,"y":0.4,"n":7},{"x":0.45,"y":0.42,"n":9},{"x":-0.3,"y":1.2,"n":12}]'::jsonb)$$,
  'a phrase crosses the ether — points and notes, into the void too'
);
select throws_ok(
  $$select public.emit_frequency(0.4::float8, 0.4::float8, 7::smallint, 0::smallint, 0::integer,
      '{"x":0.4,"y":0.4,"n":7}'::jsonb)$$,
  'P0001', 'KENOS_INVALID_PATH',
  'a phrase is an array of points or is nothing'
);
select throws_ok(
  $$select public.emit_frequency(0.5::float8, 0.5::float8, 3::smallint, 0::smallint, 0::integer,
      (select jsonb_agg(jsonb_build_object('x', 0.5, 'y', 0.5, 'n', 3)) from generate_series(1, 25)))$$,
  'P0001', 'KENOS_INVALID_PATH',
  'a phrase holds at most twenty-four points'
);
select lives_ok(
  $$select public.emit_frequency(0.5::float8, 0.5::float8, 3::smallint, 0::smallint, 0::integer,
      (select jsonb_agg(jsonb_build_object('x', 0.5, 'y', 0.5, 'n', 3)) from generate_series(1, 24)))$$,
  'twenty-four points is a phrase — the ceiling is inclusive'
);
select throws_ok(
  $$select public.emit_frequency(0.4::float8, 0.4::float8, 7::smallint, 0::smallint, 0::integer,
      '[{"x":0.4,"y":0.4,"n":7,"word":"hello"}]'::jsonb)$$,
  'P0001', 'KENOS_INVALID_PATH',
  'a point carrying a word is refused — nothing rides a phrase that is not a point'
);
select throws_ok(
  $$select public.emit_frequency(0.4::float8, 0.4::float8, 7::smallint, 0::smallint, 0::integer,
      '[{"x":1.7,"y":0.4,"n":7}]'::jsonb)$$,
  'P0001', 'KENOS_INVALID_PATH',
  'a phrase stays inside the traversable void'
);
select throws_ok(
  $$select public.emit_frequency(0.4::float8, 0.4::float8, 7::smallint, 0::smallint, 0::integer,
      '[{"x":0.4,"y":0.4,"n":20}]'::jsonb)$$,
  'P0001', 'KENOS_INVALID_PATH',
  'a phrase holds notes of the scale only'
);
select throws_ok(
  $$select public.emit_frequency(0.4::float8, 0.4::float8, 7::smallint, 0::smallint, 0::integer,
      '[{"x":0.4,"y":0.4,"n":2.5}]'::jsonb)$$,
  'P0001', 'KENOS_INVALID_PATH',
  'a note is a whole note'
);

-- ── F. Joined (b4) ──────────────────────────────────────────────────────
-- A join is a thread to ANOTHER traveller's wave, alive and within reach.
reset role;
insert into public.kenos_frequencies (author_id, x_pos, y_pos, note_index, hue_index, created_at)
values ('00000000-0000-4000-8000-0000000000a8', 0.3, 0.3, 5, 0, now() - interval '20 seconds');
-- A second one, past its minute of life: still on the table, off the air.
insert into public.kenos_frequencies (author_id, x_pos, y_pos, note_index, hue_index, created_at)
values ('00000000-0000-4000-8000-0000000000a8', 0.2, 0.2, 5, 0, now() - interval '70 seconds');
insert into tests.sw_waves (label, id)
select 'a8-old', id from public.kenos_frequencies
where author_id = '00000000-0000-4000-8000-0000000000a8' and x_pos = 0.3;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000b4","role":"authenticated"}', true);

select lives_ok(
  $$select public.emit_frequency(0.52::float8, 0.51::float8, 11::smallint, 3::smallint, 0::integer, null::jsonb,
      (select id from tests.sw_waves where label = 'a7-door'))$$,
  'a wave can join another traveller''s wave — the thread crosses the ether'
);
reset role;
insert into tests.sw_waves (label, id)
select 'b4-join', id from public.kenos_frequencies
where author_id = '00000000-0000-4000-8000-0000000000b4' and parent_id is not null;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000b4","role":"authenticated"}', true);

select throws_ok(
  $$select public.emit_frequency(0.52::float8, 0.51::float8, 11::smallint, 3::smallint, 0::integer, null::jsonb,
      gen_random_uuid())$$,
  'P0001', 'KENOS_INVALID_PARENT',
  'joining a wave that never was: refused'
);
select throws_ok(
  $$select public.emit_frequency(0.52::float8, 0.51::float8, 11::smallint, 3::smallint, 0::integer, null::jsonb,
      (select id from tests.sw_waves where label = 'b4-join'))$$,
  'P0001', 'KENOS_INVALID_PARENT',
  'joining one''s own wave is no join'
);
select throws_ok(
  $$select public.emit_frequency(1.5::float8, 1.5::float8, 11::smallint, 3::smallint, 0::integer, null::jsonb,
      (select id from tests.sw_waves where label = 'a7-door'))$$,
  'P0001', 'KENOS_INVALID_PARENT',
  'a join reaches 0.045 — not across the sky'
);
select throws_ok(
  $$select public.emit_frequency(0.31::float8, 0.31::float8, 11::smallint, 3::smallint, 0::integer, null::jsonb,
      (select id from tests.sw_waves where label = 'a8-old'))$$,
  'P0001', 'KENOS_INVALID_PARENT',
  'a wave older than fourteen seconds can no longer be joined'
);
-- The hand learns its own wave: the ether answers the id, so a join is
-- heard even after the wave's light has left the hand's sky.
select is(
  (select public.emit_frequency(0.3::float8, 0.6::float8, 2::smallint, 1::smallint)::text
     ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'),
  true,
  'emit_frequency answers the wave''s id'
);

-- ── G. The hearing (b5 — emitted nothing, hears everything) ─────────────
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000b5","role":"authenticated"}', true);

select is(
  (select f.hold_ms from public.fetch_nearby_frequencies(0.5, 0.5, 0.01) f
    where f.id = (select id from tests.sw_waves where label = 'a7-door')),
  0::integer,
  'a plain wave is heard unheld'
);
select is(
  (select f.path is null from public.fetch_nearby_frequencies(0.5, 0.5, 0.01) f
    where f.id = (select id from tests.sw_waves where label = 'a7-door')),
  true,
  'a plain wave carries no phrase'
);
select is(
  (select f.hold_ms from public.fetch_nearby_frequencies(0.6, 0.6, 0.1) f where f.hold_ms > 0),
  2400::integer,
  'the hold crosses — the listener hears how long the wave was held'
);
select is(
  (select f.path from public.fetch_nearby_frequencies(0.4, 0.4, 0.1) f
    where jsonb_array_length(f.path) = 3),
  '[{"x":0.4,"y":0.4,"n":7},{"x":0.45,"y":0.42,"n":9},{"x":-0.3,"y":1.2,"n":12}]'::jsonb,
  'the phrase crosses whole — points and notes, none lost'
);
select is(
  (select f.parent_id from public.fetch_nearby_frequencies(0.52, 0.51, 0.05) f where f.parent_id is not null),
  (select id from tests.sw_waves where label = 'a7-door'),
  'the join crosses — the listener sees which wave was joined'
);
select is(
  (select count(*) from public.fetch_nearby_frequencies(-0.45, 1.45, 0.1)),
  1::bigint,
  'the hearing reaches into the traversable void'
);
select is(
  (select count(*) from public.fetch_nearby_frequencies(0.3, 0.3, 0.05)),
  1::bigint,
  'a twenty-second-old wave is still on the air — only the join closes at fourteen'
);
select is(
  (select count(*) from public.fetch_nearby_frequencies(0.2, 0.2, 0.05)),
  0::bigint,
  'a wave older than a minute is no longer on the air'
);

-- ── H. The phoenix rises where its parent stood ─────────────────────────
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a7","role":"authenticated"}', true);

insert into tests.sw_waves (label, id)
select 'a7-echo', id from public.launch_echo('phénix-dans-le-vide', '', 1.45, -0.45, 0.9, 'TEAL');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000b5","role":"authenticated"}', true);

select is(
  (select public.consume_echo((select id from tests.sw_waves where label = 'a7-echo')) ->> 'momentum'),
  '0',
  'the echo of the void is read — its lineage opens to the reader'
);
select throws_ok(
  $$select * from public.rebound_echo(
      (select id from tests.sw_waves where label = 'a7-echo'), 0, 1.7::float8, -0.45::float8, 0.9::float8, 'phénix-trop-loin', '')$$,
  'P0001', 'KENOS_INVALID_COORDS',
  'a phoenix past the far shore of the void is refused at the wall'
);
select lives_ok(
  $$insert into tests.sw_waves (label, id)
    select 'phoenix', r.id from public.rebound_echo(
      (select id from tests.sw_waves where label = 'a7-echo'), 0, 1.45::float8, -0.45::float8, 0.9::float8, 'phénix-dans-le-vide', '') r$$,
  'a phoenix rises where its parent stood, in the traversable void'
);
reset role;
select is(
  (select e.momentum = 1 and e.coord_x = 1.45 and e.coord_y = -0.45
     from public.echoes e
    where e.id = (select id from tests.sw_waves where label = 'phoenix')),
  true,
  'the phoenix carries momentum 1 and stands in the void'
);

select * from finish();
rollback;
