-- ═══════════════════════════════════════════════════════════════════════
-- KENOS — the daily watch (production): the guardian reads the sky
--
-- READ-ONLY, CONTENTLESS, ZERO SIDE EFFECTS. The nightly CI smoke
-- (scripts/smoke_prod.sh) proves the ether still WORKS; nothing told
-- the guardian whether anyone sailed it. This is that glance:
--
--   series_7d   the Observatory's ledger, last 7 days incl. today —
--               its fifteen counters, the whole series admin_fetch_metrics
--               serves (PORT_WEB_V4 S19: the watch had stayed at ten)
--   live        the sky right now (drifting echoes, users, rings,
--               salons, vestiges, proposals, open reports, braises) —
--               same shapes the admin dashboard's live block carries
--   db          a pulse: postmaster age, database size, connections
--
-- The astronomer never reads the messages: they count the stars. No
-- table is written, no function with side effects is called, no
-- anonymous user is created (unlike the smoke — so this probe never
-- bumps new_users itself; and since 20261230060000 the smoke's dissolved
-- body takes its own birth back). One statement so prod_admin.sh `file`
-- runs it whole.
--
-- Run (or: make prod-watch):
--   bash scripts/prod_admin.sh file supabase/snippets/prod_watch.sql
-- ═══════════════════════════════════════════════════════════════════════

select jsonb_pretty(jsonb_build_object(
    'watch', 'prod-daily',
    'ran_at', now(),
    'series_7d', (
        select coalesce(jsonb_agg(to_jsonb(d) order by d.day), '[]'::jsonb)
        from (
            select to_char(m.day, 'YYYY-MM-DD') as day,
                   m.echoes_launched, m.echoes_consumed, m.echoes_rebound,
                   m.traces_left, m.reports_filed,
                   m.corpses_seeded, m.corpses_closed, m.lines_contributed,
                   m.new_users, m.active_readers, m.salons_seeded,
                   m.corpses_reported, m.corpses_retracted,
                   m.vestiges_published, m.braises_passed
              from public.kenos_metrics_daily m
             where m.day > current_date - 7
        ) d
    ),
    'live', jsonb_build_object(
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
              where state = 'OPEN' and invite_token_hash is not null),
        'vestiges_live',
            (select count(*) from public.kenos_vestiges where live),
        'vestige_proposals_pending',
            (select count(*) from public.kenos_vestige_proposals),
        'reports_open',
            (select count(*) from public.kenos_echo_reports),
        'constellation_reports_open',
            (select count(*) from public.kenos_constellation_reports),
        'braises_pending',
            (select count(*) from public.kenos_passages)
    ),
    'culture', (
        select case when to_regclass('public.kenos_artifact_backlog') is null
                then jsonb_build_object(
                    'artifacts_alive',
                    (select count(*) from public.kenos_constellations
                      where curated_by is not null))
                else jsonb_build_object(
                    'artifacts_alive',
                        (select count(*) from public.kenos_constellations
                          where curated_by is not null),
                    'backlog_remaining',
                        (select count(*) from public.kenos_artifact_backlog
                          where released_at is null),
                    'last_release',
                        (select poet || ' — ' || title
                           from public.kenos_artifact_backlog
                          where released_at is not null
                          order by released_at desc limit 1),
                    'oldest_artifact_days',
                        (select round(extract(epoch from (now() - min(closed_at))) / 86400)::int
                           from public.kenos_constellations
                          where curated_by is not null)
                )
        end
    ),
    'db', jsonb_build_object(
        'postmaster_since', pg_postmaster_start_time(),
        'db_size_mb',
            round(pg_database_size(current_database())::numeric / 1048576, 1),
        'connections', (select count(*) from pg_stat_activity),
        'connections_active',
            (select count(*) from pg_stat_activity where state = 'active')
    )
)) as watch;
