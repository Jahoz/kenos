-- ═══════════════════════════════════════════════════════════════════════
-- KENOS — migration : LA BRAISE's three guards (docs/PORT_WEB_V4.md, D4)
--
-- An extinguished body creates no new addressing — launch_echo already
-- refuses it (20260919100000). But the phoenix is a launch too, and
-- rebound_echo forgot the tombstone: a body that had transmitted its
-- ember could still re-seal a read text and give it velocity, and the
-- receptions that answered would address a dead uid (docs/ROADMAP_V3.md
-- :2042). The same guard, the same word, the same place — right after
-- the session, before anything is read.
--
-- The guardian's live count told a stock that was not there:
-- `braises_pending` counted every fingerprint still lying in the table,
-- and the reaper only passes once an hour — an ember dead for nine
-- minutes and one still burning weighed the same. It now counts what
-- its own name says: the links alive right now.
--
-- And a comment that lied: claim_passage says its heart moves "unread
-- bottles" — the statement below it moves every reception of the old
-- body, seen or not. The code was right; the words now are too.
--
-- What stays sacred: consume_echo untouched, single-read atomicity
-- untouched, FOR UPDATE SKIP LOCKED where it stood, absent == fake.
-- ═══════════════════════════════════════════════════════════════════════

-- ── rebound_echo: an extinguished body creates no new addressing ───────
-- (20261230051000 in full, one guard more — nothing else changed.)
create or replace function public.rebound_echo(
    p_source_id       uuid,
    p_parent_momentum integer,
    p_x               double precision,
    p_y               double precision,
    p_z               double precision,
    p_ciphertext      text,
    p_key             text
)
returns table (id uuid, created_at timestamptz, momentum integer)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
    uid      uuid := auth.uid();
    lineage  integer;
    inherited_theme varchar(20);
    new_id   uuid;
    ts       timestamptz;
    next_m   integer;
begin
    if uid is null then
        raise exception 'KENOS_UNAUTHENTICATED';
    end if;
    -- LA BRAISE: a body that transmitted its ember creates no new
    -- addressing — on the phoenix's road as on launch_echo's (a dead
    -- uid would be handed the receptions to come).
    if exists (select 1 from public.kenos_passed t where t.passed_uid = uid) then
        raise exception 'KENOS_BRAISE_PASSED';
    end if;

    -- Only the reader of THIS echo, within the 10-minute window.
    select l.momentum, l.color_theme into lineage, inherited_theme
    from public.kenos_lineages l
    where l.echo_id = p_source_id
      and l.read_by = uid
      and l.consumed_at > now() - interval '10 minutes';

    if lineage is null then
        raise exception 'KENOS_REBOUND_DENIED';
    end if;
    -- The client may not inflate the comet: the server holds the truth.
    if p_parent_momentum <> lineage then
        raise exception 'KENOS_REBOUND_DENIED';
    end if;

    -- Shared launch cadence: one echo at a time, whatever its origin.
    if exists (
        select 1 from public.echoes e
        where e.author_id = uid
          and e.created_at > now() - interval '20 seconds'
    ) then
        raise exception 'KENOS_RATE_LIMIT';
    end if;

    if length(p_ciphertext) < 1 or length(p_ciphertext) > 4000 then
        raise exception 'KENOS_INVALID_LENGTH';
    end if;
    if length(coalesce(p_key, '')) > 256 then
        raise exception 'KENOS_INVALID_LENGTH';
    end if;
    if p_x < -0.6 or p_x > 1.6 or p_y < -0.6 or p_y > 1.6 or p_z < 0.05 or p_z > 1 then
        raise exception 'KENOS_INVALID_COORDS';
    end if;

    next_m := lineage + 1;

    -- The phoenix inherits its parent's color (captured in the lineage
    -- at consumption — the parent row itself is long gone).
    insert into public.echoes (
        author_id, encrypted_text, key_seal,
        coord_x, coord_y, coord_z, color_theme,
        parent_id, momentum
    )
    values (
        uid,
        p_ciphertext,
        case when coalesce(p_key, '') = '' then ''
             else encode(pgp_sym_encrypt(p_key, public.kenos_ether_kek()), 'base64')
        end,
        p_x, p_y, p_z,
        coalesce(inherited_theme, 'TEAL'),
        p_source_id, next_m
    )
    returning public.echoes.id, public.echoes.created_at
    into new_id, ts;

    -- Observatory: one rebirth counted, contentless, same transaction.
    perform public.kenos_metrics_touch('rebound');

    -- The lineage burns with its decision: one rebound, once.
    delete from public.kenos_lineages where echo_id = p_source_id;

    return query select new_id, ts, next_m;
end;
$$;

revoke all on function public.rebound_echo(
    uuid, integer, double precision, double precision, double precision, text, text
) from public, anon;
grant execute on function public.rebound_echo(
    uuid, integer, double precision, double precision, double precision, text, text
) to authenticated;

-- ── claim_passage: the same statement, honest words ────────────────────
-- (20260919140000 in full — only the comment above the remap changes.)
create or replace function public.claim_passage(p_key text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
    uid    uuid := auth.uid();
    v_old  uuid;
    v_hash text;
begin
    if uid is null then
        raise exception 'KENOS_UNAUTHENTICATED';
    end if;
    if exists (select 1 from public.kenos_passed t where t.passed_uid = uid) then
        raise exception 'KENOS_BRAISE_PASSED';
    end if;
    if p_key is null or length(p_key) < 16 or length(p_key) > 128 then
        raise exception 'KENOS_PASSAGE_UNKNOWN';
    end if;

    v_hash := encode(digest(p_key, 'sha256'), 'hex');
    select p.old_uid
      into v_old
      from public.kenos_passages p
     where p.key_hash = v_hash
       and p.expires_at > now()
       for update skip locked;

    if v_old is null or v_old = uid then
        raise exception 'KENOS_PASSAGE_UNKNOWN';
    end if;

    -- The heart: every bottle follows the living body, seen or not
    -- (view = burn keeps holding — reply_seen flags travel with the rows).
    update public.kenos_receptions
       set author_id = uid
     where author_id = v_old;

    -- Drifted echoes follow too, so the newcomer's own sky still hides
    -- what this being launched ("the author never re-reads": their
    -- echoes stay excluded from their map, exactly as before).
    update public.echoes
       set author_id = uid
     where author_id = v_old;

    -- Rings the body seeded (without this, reseed_salon_key would
    -- refuse the newcomer on their own salon).
    update public.kenos_constellations
       set seeder_id = uid
     where seeder_id = v_old;

    -- Lines given, reports filed, journals kept — each guarded against
    -- the PK collisions: if the new body already touched the same
    -- ring/echo/report, that row stays with the old body.
    update public.kenos_constellation_lines l
       set contributor_id = uid
     where l.contributor_id = v_old
       and not exists (
           select 1 from public.kenos_constellation_lines n
            where n.constellation_id = l.constellation_id
              and n.contributor_id = uid
       );

    update public.kenos_echo_reports r
       set reporter_id = uid
     where r.reporter_id = v_old
       and not exists (
           select 1 from public.kenos_echo_reports n
            where n.echo_id = r.echo_id
              and n.reporter_id = uid
       );

    update public.kenos_constellation_reports r
       set reporter_id = uid
     where r.reporter_id = v_old
       and not exists (
           select 1 from public.kenos_constellation_reports n
            where n.constellation_id = r.constellation_id
              and n.reporter_id = uid
       );

    update public.kenos_constellation_reads q
       set reader_id = uid
     where q.reader_id = v_old
       and not exists (
           select 1 from public.kenos_constellation_reads n
            where n.constellation_id = q.constellation_id
              and n.reader_id = uid
       );

    update public.kenos_reads k
       set reader_id = uid
     where k.reader_id = v_old
       and not exists (
           select 1 from public.kenos_reads n
            where n.echo_id = k.echo_id
              and n.reader_id = uid
       );

    update public.kenos_lineages
       set read_by = uid
     where read_by = v_old;

    update public.kenos_frequencies
       set author_id = uid
     where author_id = v_old;

    -- Observatory: one hand-over counted, contentless, same
    -- transaction (V3.60c).
    perform public.kenos_metrics_touch('braise_passed');

    -- The old body is extinguished; the link is consumed — after this
    -- transaction even the fingerprint is gone.
    insert into public.kenos_passed (passed_uid, passed_at)
    values (v_old, now())
    on conflict (passed_uid) do nothing;

    delete from public.kenos_passages
     where key_hash = v_hash;
end;
$$;

revoke all on function public.claim_passage(text) from public, anon;
grant execute on function public.claim_passage(text) to authenticated;

-- ── admin_fetch_metrics: the pending embers are the living ones ────────
-- (20260919140000 in full — one counter's WHERE changes.)
create or replace function public.admin_fetch_metrics(p_days integer default 30)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
    v_days     integer := greatest(1, least(coalesce(p_days, 30), 90));
    v_series   jsonb;
    v_live     jsonb;
    v_sectors  jsonb;
    v_derived  jsonb;
    v_census   jsonb;
begin
    if auth.uid() is null then
        raise exception 'KENOS_UNAUTHENTICATED';
    end if;
    if not public.kenos_is_admin() then
        raise exception 'KENOS_FORBIDDEN' using errcode = '42501';
    end if;

    update public.kenos_metrics_daily m
       set active_readers = greatest(
               m.active_readers,
               (select count(distinct r.reader_id)
                  from public.kenos_reads r
                 where r.read_at::date = m.day)
           ),
           updated_at = now()
     where m.day >= current_date - 1;

    select coalesce(jsonb_agg(row_to_json(s) order by s.day), '[]'::jsonb)
      into v_series
      from (
          select to_char(d.day, 'YYYY-MM-DD') as day,
                 coalesce(m.echoes_launched, 0)    as echoes_launched,
                 coalesce(m.echoes_consumed, 0)    as echoes_consumed,
                 coalesce(m.echoes_rebound, 0)     as echoes_rebound,
                 coalesce(m.traces_left, 0)        as traces_left,
                 coalesce(m.reports_filed, 0)      as reports_filed,
                 coalesce(m.corpses_seeded, 0)     as corpses_seeded,
                 coalesce(m.corpses_closed, 0)     as corpses_closed,
                 coalesce(m.lines_contributed, 0)  as lines_contributed,
                 coalesce(m.new_users, 0)          as new_users,
                 coalesce(m.active_readers, 0)     as active_readers,
                 coalesce(m.salons_seeded, 0)      as salons_seeded,
                 coalesce(m.corpses_reported, 0)   as corpses_reported,
                 coalesce(m.corpses_retracted, 0)  as corpses_retracted,
                 coalesce(m.vestiges_published, 0) as vestiges_published,
                 coalesce(m.braises_passed, 0)     as braises_passed
            from (
                select generate_series(
                           current_date - (v_days - 1),
                           current_date,
                           interval '1 day'
                       )::date as day
            ) d
            left join public.kenos_metrics_daily m on m.day = d.day
      ) s;

    select jsonb_build_object(
              'echoes_drifting', (select count(*) from public.echoes),
              'users_total', (select count(*) from auth.users),
              'constellations_open',
                  (select count(*) from public.kenos_constellations
                    where state = 'OPEN'),
              'constellations_closed',
                  (select count(*) from public.kenos_constellations
                    where state = 'CLOSED'),
              'salons_open',
                  (select count(*) from public.kenos_constellations
                    where state = 'OPEN'
                      and invite_token_hash is not null),
              'vestiges_live',
                  (select count(*) from public.kenos_vestiges where live),
              'vestige_proposals_pending',
                  (select count(*) from public.kenos_vestige_proposals),
              'reports_open',
                  (select count(*) from public.kenos_echo_reports),
              'constellation_reports_open',
                  (select count(*) from public.kenos_constellation_reports),
              -- LA BRAISE: the links alive right now. A fingerprint that
              -- died and still lies there, waiting for the reaper's next
              -- pass, is ash — not a stock.
              'braises_pending',
                  (select count(*) from public.kenos_passages
                    where expires_at > now())
           )
      into v_live;

    select coalesce(
               jsonb_agg(jsonb_build_array(t.sector_x, t.sector_y, t.n)
                         order by t.n desc),
               '[]'::jsonb
           )
      into v_sectors
      from (select sector_x, sector_y, count(*) as n
              from public.echoes group by 1, 2) t;

    select jsonb_build_object(
              'median_drift_seconds',
                  (select percentile_disc(0.5) within group (order by drift_seconds)
                     from public.kenos_receptions
                    where read_at > now() - interval '30 days'),
              'trace_rate_30d',
                  (select round(count(reply_text)::numeric
                                / greatest(count(*), 1), 3)
                     from public.kenos_receptions
                    where read_at > now() - interval '30 days'),
              'rebound_rate_30d',
                  (select round(sum(echoes_rebound)::numeric
                                / greatest(sum(echoes_consumed), 1), 3)
                     from public.kenos_metrics_daily
                    where day > current_date - 30)
           )
      into v_derived;

    -- V3.56 — the census: the drift's ages, kinds and themes. Fixed
    -- vocabularies on the keys, counts on the values — a shape, as
    -- everywhere in this ledger.
    select jsonb_build_object(
              'echo_ages',
                  (select jsonb_build_object(
                           'fresh', count(*) filter (
                                       where e.created_at > now() - interval '1 day'),
                           'week', count(*) filter (
                                       where e.created_at <= now() - interval '1 day'
                                         and e.created_at > now() - interval '7 days'),
                           'ancient', count(*) filter (
                                       where e.created_at <= now() - interval '7 days')
                       )
                     from public.echoes e),
              'media_kinds',
                  (select coalesce(jsonb_object_agg(t.kind, t.n), '{}'::jsonb)
                     from (select coalesce(e.media_kind, 'TEXT') as kind,
                                  count(*) as n
                             from public.echoes e group by 1) t),
              'themes',
                  (select coalesce(jsonb_object_agg(t.theme, t.n), '{}'::jsonb)
                     from (select e.color_theme as theme, count(*) as n
                             from public.echoes e group by 1) t)
          )
      into v_census;

    return jsonb_build_object(
        'series', v_series,
        'live', v_live,
        'sectors', v_sectors,
        'derived', v_derived,
        'census', v_census
    );
end;
$$;

revoke all on function public.admin_fetch_metrics(integer)
    from public, anon;
grant execute on function public.admin_fetch_metrics(integer)
    to authenticated;
