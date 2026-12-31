-- KENOS backend tests — the heatmap reads the whole sky (PORT_WEB_V4
-- §10.3, S15; 20261230130000_heatmap_floor): since « beyond the square »
-- a thought is stored anywhere in [-0.6, 1.6]², but the guardian's Grille
-- des secteurs read generated columns with no floor — the west and the
-- north landed on negative indices and were thrown away, and the grid
-- summed to less than the drift. The sectors now fold at both rims, and
-- the generated columns keep their law (no rewrite of the ether's table).
begin;
select plan(8);

create schema if not exists tests;
grant usage on schema tests to authenticated;
create table if not exists tests.hf_before (label text primary key, n integer not null);

insert into auth.users (id, email, aud, role, created_at) values
  ('00000000-0000-4000-8000-0000000000d1', 'hf-guardian@test.kenos', 'authenticated', 'authenticated', now() - interval '1 day'),
  ('00000000-0000-4000-8000-0000000000d2', 'hf-sower@test.kenos',   'authenticated', 'authenticated', now() - interval '1 day');

-- The guardian's claims, for the whole transaction (artifact_reports'
-- grammar: app_metadata carries the role).
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-0000000000d1","role":"authenticated","app_metadata":{"role":"admin"}}', true);

-- A cell's star count, and the grid's sum, as the guardian reads them.
create or replace function tests.hf_cell(px integer, py integer)
returns integer
language sql stable as $$
  select coalesce((select (c ->> 2)::int
                     from jsonb_array_elements(public.admin_fetch_metrics() -> 'sectors') c
                    where (c ->> 0)::int = px and (c ->> 1)::int = py
                    limit 1), 0)
$$;
create or replace function tests.hf_total()
returns integer
language sql stable as $$
  select coalesce(sum((c ->> 2)::int), 0)
    from jsonb_array_elements(public.admin_fetch_metrics() -> 'sectors') c
$$;

-- ── Before anything is sown ─────────────────────────────────────────────
insert into tests.hf_before (label, n)
values ('west',    tests.hf_cell(0, 4)),
       ('north',   tests.hf_cell(4, 0)),
       ('far',     tests.hf_cell(7, 4)),
       ('inside',  tests.hf_cell(4, 4)),
       ('beyond', (select count(*)::int from public.echoes e
                    where e.sector_x < 0 or e.sector_y < 0));

-- ── Sown: beyond the square, and inside it ──────────────────────────────
-- Three west (x < 0), two north (y < 0), one on the far side (x > 1),
-- two inside — every one at the fourth cell on its other axis.
insert into public.echoes (author_id, encrypted_text, coord_x, coord_y, coord_z, color_theme) values
  ('00000000-0000-4000-8000-0000000000d2', 'hf-west-1',    -0.55,  0.55, 1, 'TEAL'),
  ('00000000-0000-4000-8000-0000000000d2', 'hf-west-2',    -0.01,  0.59, 1, 'TEAL'),
  ('00000000-0000-4000-8000-0000000000d2', 'hf-west-3',    -0.6,   0.6,  1, 'INDIGO'),
  ('00000000-0000-4000-8000-0000000000d2', 'hf-north-1',    0.55, -0.3,  1, 'TEAL'),
  ('00000000-0000-4000-8000-0000000000d2', 'hf-north-2',    0.6,  -0.6,  1, 'TEAL'),
  ('00000000-0000-4000-8000-0000000000d2', 'hf-far-1',      1.5,   0.55, 1, 'TEAL'),
  ('00000000-0000-4000-8000-0000000000d2', 'hf-inside-1',   0.55,  0.55, 1, 'TEAL'),
  ('00000000-0000-4000-8000-0000000000d2', 'hf-inside-2',   0.59,  0.51, 1, 'TEAL');

-- ── The rim is counted ──────────────────────────────────────────────────
select is(
  tests.hf_cell(0, 4),
  (select n from tests.hf_before where label = 'west') + 3,
  'the west rim: three thoughts beyond the square are counted at the rim, not lost'
);
select is(
  tests.hf_cell(4, 0),
  (select n from tests.hf_before where label = 'north') + 2,
  'the north rim: two thoughts beyond the square are counted at the rim, not lost'
);
select is(
  tests.hf_cell(7, 4),
  (select n from tests.hf_before where label = 'far') + 1,
  'the far side folds into the last cell, as the culling does'
);
select is(
  tests.hf_cell(4, 4),
  (select n from tests.hf_before where label = 'inside') + 2,
  'the square keeps its own cells'
);

-- ── The grid sums to the drift ──────────────────────────────────────────
select is(
  tests.hf_total(),
  (select count(*)::int from public.echoes),
  'the grid sums to the drift: every star lies in one cell'
);
select is(
  (select count(*)::int
     from jsonb_array_elements(public.admin_fetch_metrics() -> 'sectors') c
    where (c ->> 0)::int < 0 or (c ->> 1)::int < 0),
  0,
  'no cell is negative — the guardian never loses the rim again'
);
select is(
  (select count(*)::int
     from jsonb_array_elements(public.admin_fetch_metrics() -> 'sectors') c
    where (c ->> 0)::int > 7 or (c ->> 1)::int > 7),
  0,
  'no cell past the eighth — the grid stays the map''s 8×8'
);

-- ── The generated columns keep their law ────────────────────────────────
-- The fix reads the coordinates; it is not a rewrite of the ether's
-- table. Pinned: the columns still have no floor (the culling reads
-- them, and partitions the beyond-square sky by their negative indices).
select is(
  (select count(*)::int from public.echoes e where e.sector_x < 0 or e.sector_y < 0),
  (select n from tests.hf_before where label = 'beyond') + 5,
  'the generated sector columns are untouched — five of the sown still lie on a negative index'
);

select * from finish();
rollback;
