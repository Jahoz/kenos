-- ═══════════════════════════════════════════════════════════════════════
-- KENOS — the ether's counts tell the truth (docs/PORT_WEB_V4.md §10.3,
-- S16 and S17)
--
-- S17 — the fold before the burn. admin_fetch_metrics folds the day's
--       distinct readers into kenos_metrics_daily, but only when a
--       guardian looks; the reaper burned kenos_reads without folding,
--       and a day nobody watched lost its readers. The reaper now
--       folds yesterday and today BEFORE the journal goes — and gives
--       a day without a row its own, rather than losing the readers.
--
-- S16 — a dissolved newborn was never a birth. The nightly smoke
--       signs a body in and dissolve_body sweeps it within minutes;
--       the birth trigger had counted it. An AFTER DELETE trigger
--       takes the birth back — only under the broom's own law: a body
--       younger than a quarter of an hour. A body that lived keeps
--       its birthday.
-- ═══════════════════════════════════════════════════════════════════════

create or replace function public.kenos_purge()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
    -- S17 — the fold before the burn: yesterday's and today's readers
    -- are counted into their rows before the journal that proves them
    -- goes. A day without a row gets one: a reader is never lost to an
    -- absent line. Greatest, never lower: a second passage changes
    -- nothing.
    insert into public.kenos_metrics_daily (day, active_readers)
    select d.day, count(distinct r.reader_id)::integer
      from (values (current_date - 1), (current_date)) as d(day)
      join public.kenos_reads r on r.read_at::date = d.day
     group by d.day
    on conflict (day) do update
       set active_readers = greatest(public.kenos_metrics_daily.active_readers, excluded.active_readers),
           updated_at = now();

    -- Drifting echoes: 30 days without interception, back to the void.
    delete from public.echoes
    where created_at < now() - interval '30 days';

    -- Audit journal: the trace window is 10 minutes, the read anti-spam
    -- 5 seconds — a day of retention is already generous.
    delete from public.kenos_reads
    where read_at < now() - interval '1 day';

    -- Ring reads follow the same day (the quota's journal IS the
    -- quota's memory — a new day, a new measure).
    delete from public.kenos_constellation_reads
    where read_at < now() - interval '1 day';

    delete from public.kenos_receptions
    where read_at < now() - interval '30 days';
    delete from public.kenos_echo_reports
    where reported_at < now() - interval '30 days';
    delete from public.kenos_frequencies
    where created_at < now() - interval '60 seconds';
    delete from public.kenos_lineages
    where consumed_at < now() - interval '1 hour';
    -- Constellations that never closed: the poem goes back to the void.
    delete from public.kenos_constellations
    where state = 'OPEN' and created_at < now() - interval '7 days';
    -- Finished corpses: artifacts for a moon, then the ether forgets.
    delete from public.kenos_constellations
    where state = 'CLOSED' and closed_at < now() - interval '30 days';
    -- La Braise: an unclaimed link dies at ten minutes; the reaper
    -- sweeps the fingerprints the next hour it passes. kenos_passed
    -- never purges — an extinguished body stays extinguished.
    delete from public.kenos_passages
    where expires_at < now();
end;
$$;

revoke all on function public.kenos_purge() from public, anon, authenticated;

-- ── A dissolved newborn was never a birth ───────────────────────────────
create or replace function public.kenos_metrics_user_unborn()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    -- The broom's own law (dissolve_body): only a body younger than a
    -- quarter of an hour. Its birthday is the day it was born, not the
    -- day it left.
    if old.created_at > now() - interval '15 minutes' then
        update public.kenos_metrics_daily
           set new_users = greatest(0, new_users - 1),
               updated_at = now()
         where day = (old.created_at at time zone 'utc')::date;
    end if;
    return old;
end;
$$;

revoke all on function public.kenos_metrics_user_unborn()
    from public, anon, authenticated;
-- GoTrue deletes users as supabase_auth_admin: the trigger function
-- must stay executable by that server-side role (never by clients) —
-- the birth trigger's own law.
grant execute on function public.kenos_metrics_user_unborn()
    to supabase_auth_admin;

drop trigger if exists kenos_metrics_user_unborn on auth.users;
create trigger kenos_metrics_user_unborn
    after delete on auth.users
    for each row execute function public.kenos_metrics_user_unborn();
