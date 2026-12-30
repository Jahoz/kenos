-- ═══════════════════════════════════════════════════════════════════════
-- KENOS — the Symphonie's three gestures cross the ether (V4,
-- docs/PORT_WEB_V4.md §9)
--
-- A wave learns to be HELD, to carry a PHRASE, and to be JOINED —
-- what the web client plays between travellers. Contentless still:
-- a hold is a duration, a phrase is points and notes, a join is a
-- thread of light to another wave — never a name, never a word.
--
--  - hold_ms   : 0 – 9000, written at the release.
--  - path      : at most 24 points, each exactly {x, y, n} — a point
--                carrying any other key is refused: nothing rides a
--                phrase that is not a point.
--  - parent_id : the wave joined — checked HERE: it exists, belongs
--                to ANOTHER traveller, is younger than 14 s and stands
--                within reach (0.045). The client never decides alone.
--  - the gates open to the traversable void [-0.6, 1.6]: V3.77
--                widened the tables, emit_frequency and rebound_echo
--                still refused at the old square. They catch up.
--
-- ONE DOOR each (the lesson of seed_one_law): the four-argument
-- emit_frequency is dropped, never left as a zombie overload beside
-- the new one. The Flutter client's call keeps crossing through the
-- new door, whose extra arguments default to silence.
-- ═══════════════════════════════════════════════════════════════════════

alter table public.kenos_frequencies
    add column if not exists hold_ms integer not null default 0
        check (hold_ms between 0 and 9000),
    add column if not exists path jsonb,
    add column if not exists parent_id uuid
        references public.kenos_frequencies (id) on delete set null;

-- ── RPC: emit a wave (held, phrased, joined) ────────────────────────────
drop function if exists public.emit_frequency(
    double precision, double precision, smallint, smallint
);

create function public.emit_frequency(
    p_x          double precision,
    p_y          double precision,
    p_note_index smallint,
    p_hue_index  smallint,
    p_hold_ms    integer default 0,
    p_path       jsonb default null,
    p_parent_id  uuid default null
)
-- The wave's id: the hand learns which wave is its own, and hears the
-- join that answers it even after its light has left the hand's sky.
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
    uid     uuid := auth.uid();
    point   jsonb;
    px      double precision;
    py      double precision;
    pn      double precision;
    hold    integer := coalesce(p_hold_ms, 0);
    wave_id uuid;
begin
    if uid is null then
        raise exception 'KENOS_UNAUTHENTICATED';
    end if;
    -- The traversable void: the echo gates' own field.
    if p_x is null or p_y is null or p_x < -0.6 or p_x > 1.6 or p_y < -0.6 or p_y > 1.6 then
        raise exception 'KENOS_INVALID_COORDS';
    end if;
    if p_note_index is null or p_hue_index is null
       or p_note_index < 0 or p_note_index > 19 or p_hue_index < 0 or p_hue_index > 3 then
        raise exception 'KENOS_INVALID_FREQUENCY';
    end if;
    if hold < 0 or hold > 9000 then
        raise exception 'KENOS_INVALID_HOLD';
    end if;

    -- A phrase: an array of at most 24 points, each exactly {x, y, n}.
    if p_path is not null then
        if jsonb_typeof(p_path) <> 'array' then
            raise exception 'KENOS_INVALID_PATH';
        end if;
        if jsonb_array_length(p_path) > 24 then
            raise exception 'KENOS_INVALID_PATH';
        end if;
        for point in select value from jsonb_array_elements(p_path) loop
            if jsonb_typeof(point) <> 'object' then
                raise exception 'KENOS_INVALID_PATH';
            end if;
            if not (point ?& array['x', 'y', 'n'])
               or point - 'x' - 'y' - 'n' <> '{}'::jsonb
               or jsonb_typeof(point->'x') <> 'number'
               or jsonb_typeof(point->'y') <> 'number'
               or jsonb_typeof(point->'n') <> 'number' then
                raise exception 'KENOS_INVALID_PATH';
            end if;
            px := (point->>'x')::double precision;
            py := (point->>'y')::double precision;
            pn := (point->>'n')::double precision;
            if px < -0.6 or px > 1.6 or py < -0.6 or py > 1.6
               or pn <> floor(pn) or pn < 0 or pn > 19 then
                raise exception 'KENOS_INVALID_PATH';
            end if;
        end loop;
    end if;

    -- A join: ANOTHER traveller's wave, alive and within reach.
    if p_parent_id is not null then
        if not exists (
            select 1 from public.kenos_frequencies f
            where f.id = p_parent_id
              and f.author_id <> uid
              and f.created_at > now() - interval '14 seconds'
              and sqrt((f.x_pos - p_x) ^ 2 + (f.y_pos - p_y) ^ 2) <= 0.045
        ) then
            raise exception 'KENOS_INVALID_PARENT';
        end if;
    end if;

    -- Chords yes, floods no: at most 3 waves per 5 s per emitter.
    if (
        select count(*) from public.kenos_frequencies f
        where f.author_id = uid
          and f.created_at > now() - interval '5 seconds'
    ) >= 3 then
        raise exception 'KENOS_RATE_LIMIT';
    end if;

    insert into public.kenos_frequencies (
        author_id, x_pos, y_pos, note_index, hue_index, hold_ms, path, parent_id
    )
    values (uid, p_x, p_y, p_note_index, p_hue_index, hold, p_path, p_parent_id)
    returning id into wave_id;
    return wave_id;
end;
$$;

revoke all on function public.emit_frequency(
    double precision, double precision, smallint, smallint, integer, jsonb, uuid
) from public, anon;
grant execute on function public.emit_frequency(
    double precision, double precision, smallint, smallint, integer, jsonb, uuid
) to authenticated;

-- ── RPC: hear the nearby waves (never your own) ────────────────────────
-- The hearing carries the three gestures; it still never carries a name.
drop function if exists public.fetch_nearby_frequencies(
    double precision, double precision, double precision, integer
);

create function public.fetch_nearby_frequencies(
    p_x      double precision default 0.5,
    p_y      double precision default 0.5,
    p_radius double precision default 0.35,
    p_limit  integer default 50
)
returns table (
    id          uuid,
    x_pos       double precision,
    y_pos       double precision,
    note_index  smallint,
    hue_index   smallint,
    created_at  timestamptz,
    hold_ms     integer,
    path        jsonb,
    parent_id   uuid
)
language plpgsql
security definer
set search_path = public
as $$
begin
    if auth.uid() is null then
        raise exception 'KENOS_UNAUTHENTICATED';
    end if;
    if p_radius <= 0 or p_radius > 1 then
        raise exception 'KENOS_INVALID_COORDS';
    end if;

    return query
    select f.id, f.x_pos, f.y_pos, f.note_index, f.hue_index, f.created_at,
           f.hold_ms, f.path, f.parent_id
    from public.kenos_frequencies f
    where f.created_at > now() - interval '60 seconds'
      and f.author_id <> auth.uid()          -- you never hear yourself
      and f.x_pos >= p_x - p_radius
      and f.x_pos <= p_x + p_radius
      and f.y_pos >= p_y - p_radius
      and f.y_pos <= p_y + p_radius
    order by f.created_at desc
    limit greatest(1, least(p_limit, 100));
end;
$$;

revoke all on function public.fetch_nearby_frequencies(
    double precision, double precision, double precision, integer
) from public, anon;
grant execute on function public.fetch_nearby_frequencies(
    double precision, double precision, double precision, integer
) to authenticated;

-- ── rebound_echo: the gate of the traversable void ─────────────────────
-- (20260904043728 in full, one line changed: the phoenix may rise where
-- its parent already stood — the echoes table accepted it since V3.77.)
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
