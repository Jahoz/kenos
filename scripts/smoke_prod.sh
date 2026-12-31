#!/usr/bin/env bash
# KENOS — nightly anonymous smoke test against PRODUCTION (F-13).
#
# The V3.11a regression (constellations read empty in the shipped app
# while every CI job stayed green) was caught by a human eye. This
# script is the minimal anonymous tripwire, in the spirit of the
# manual post-deploy gate in the Makefile (curl the domain, never
# trust a green deploy):
#
#   1. the app is served — the page says which client answers: the web
#      client V4 (its fingerprinted entry, immutable, the page's CSP, the
#      manifest) or the Flutter PWA (GET /main.dart.js: 200, sane
#      bundle size, must-revalidate cache policy on the bundle);
#   1b. the LANDING is served (200 + the KENOS title). A reconnected
#      Git link once built the repo root as an empty deployment that
#      shadowed the CLI-deployed landing with a 404 for a full day —
#      the smoke only watched the app and never noticed;
#   2. every RPC the client references exists on the PROD schema.
#      Probed with correctly-typed INERT payloads and the publishable
#      key alone (role: anon). Every client RPC is granted to
#      `authenticated` only, so PostgREST resolves the signature then
#      denies execution: 401 + 42501 "permission denied for function"
#      is the existence proof — nothing ever runs, zero side effects.
#      A missing/renamed RPC answers 404 (PGRST202), a broken one 500.
#   3. the read-only RPCs execute end-to-end behind an anonymous user
#      JWT (the exact surface that broke in V3.11a) — payloads are
#      inert viewports, answers must be 200 + JSON;
#   4. the door-preview edge function answers coherently (never 5xx)
#      on an invalid track id.
#
# The RPC list is DERIVED from lib/ (never hand-maintained): any new
# `.rpc('...')` call without a probe payload here fails the run.
#
# Usage (CI sets the same env):
#   APP_URL=... SUPABASE_URL=... SUPABASE_ANON_KEY=... ./scripts/smoke_prod.sh
# Cost: nothing that stays — the anonymous body signed in for the deep
# probes dissolves itself before the run ends (§5, 2026-09-27).

set -euo pipefail

APP_URL="${APP_URL:-https://kenos-lemon.vercel.app}"
LANDING_URL="${LANDING_URL:-https://kenos-site.vercel.app}"
SUPABASE_URL="${SUPABASE_URL:?SUPABASE_URL must be set (https://<ref>.supabase.co)}"
SUPABASE_ANON_KEY="${SUPABASE_ANON_KEY:?SUPABASE_ANON_KEY must be set (repository secret, publishable key — Project Settings → API)}"
REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BUNDLE_MIN_BYTES=1000000 # a poisoned/empty redeploy serves far less; sane build ≈ 3.1 MB
V4_ENTRY_MIN_BYTES=150000 # the web client V4's entry module (three.js and supabase live in their own chunks); sane build ≈ 216 kB

PASS=0; FAIL=0; FAILURES=""
ok() { PASS=$((PASS + 1)); echo "  ✓ $1"; }
ko() { FAIL=$((FAIL + 1)); FAILURES="${FAILURES}- $1
"; echo "  ✗ $1"; }

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
# Pre-created so a curl that never connects still reads as "" bodies.
: > "$TMP/root" ; : > "$TMP/root.h" ; : > "$TMP/rpc" ; : > "$TMP/deep" ; : > "$TMP/door" ; : > "$TMP/landing.h"

# ── RPC identifiers actually referenced by the clients ───────────────────
# Two clients read the same ether during the bascule (docs/PORT_WEB_V4.md
# §7, phase 5): the Flutter's lib/ and the web client V4's client/src.
# Multiline-safe: flatten the sources first, then pick the quoted
# identifier right after `.rpc(`.
client_rpcs() {
  {
    find "$REPO_ROOT/lib" -name '*.dart' -exec cat {} +
    find "$REPO_ROOT/client/src" -name '*.ts' -not -name '*.test.ts' -exec cat {} +
  } \
    | tr '\n\r' '  ' \
    | grep -oE "\.rpc\( *'[a-z_0-9]+'" \
    | sed -E "s/.*'([a-z_0-9]+)'/\1/" \
    | sort -u
}

# Inert, correctly-typed payloads per RPC (param NAMES must match the
# live signature — that is the point). Values are never executed.
rpc_probe_payload() {
  case "$1" in
    fetch_map_sector)         echo '{"p_min_x":0,"p_min_y":0,"p_max_x":0,"p_max_y":0,"p_max_per_sector":1,"p_max_total":1}' ;;
    launch_echo)              echo '{"p_ciphertext":"","p_key":"","p_x":0,"p_y":0,"p_z":0.05,"p_theme":"TEAL","p_media_kind":"","p_media_path":""}' ;;
    rebound_echo)             echo '{"p_source_id":"","p_parent_momentum":0,"p_x":0,"p_y":0,"p_z":0.05,"p_ciphertext":"","p_key":""}' ;;
    leave_trace)              echo '{"p_echo_id":"","p_text":""}' ;;
    report_echo)              echo '{"p_echo_id":"","p_reason_code":""}' ;;
    fetch_receptions)         echo '{}' ;;
    burn_reception)           echo '{"p_echo_id":""}' ;;
    seed_constellation)       echo '{"p_seed_x":0,"p_seed_y":0,"p_kind":"POEM","p_invited":false}' ;;
    contribute_line)          echo '{"p_constellation_id":"","p_ciphertext":"","p_key":""}' ;;
    fetch_constellations)     echo '{"p_min_x":0,"p_min_y":0,"p_max_x":0,"p_max_y":0}' ;;
    peek_previous_line)       echo '{"p_constellation_id":""}' ;;
    read_constellation)       echo '{"p_constellation_id":""}' ;;
    fetch_vestiges)           echo '{}' ;;
    has_contributed)          echo '{"p_constellation_id":""}' ;;
    fetch_invited_constellation) echo '{"p_token":""}' ;;
    consume_constellation)    echo '{"p_constellation_id":""}' ;;
    emit_frequency)           echo '{"p_x":0,"p_y":0,"p_note_index":0,"p_hue_index":0}' ;;
    fetch_nearby_frequencies) echo '{"p_x":0,"p_y":0,"p_radius":0.01}' ;;
    report_constellation)     echo '{"p_constellation_id":"","p_reason_code":""}' ;;
    reseed_salon_key)         echo '{"p_constellation_id":""}' ;;
    # La Braise (V3.60): the passage RPCs — no-arg forge, one-key claim.
    forge_passage)            echo '{}' ;;
    claim_passage)            echo '{"p_key":""}' ;;
    admin_list_vestige_proposals) echo '{}' ;;
    admin_decide_vestige_proposal) echo '{"p_proposal_id":"","p_approve":true}' ;;
    admin_fetch_vestiges)     echo '{"p_locale":"fr"}' ;;
    admin_set_vestige_live)   echo '{"p_id":"","p_locale":"fr","p_live":true}' ;;
    admin_sow_vestige_proposals) echo '{"p_proposals":[],"p_theme":""}' ;;
    # No-arg payload: the anon probe must resolve the signature then be
    # denied (granted to authenticated, gated to the guardian inside).
    admin_fetch_metrics) echo '{}' ;;
    admin_list_constellation_reports) echo '{}' ;;
    admin_retract_constellation) echo '{"p_constellation_id":""}' ;;
    *) return 1 ;;
  esac
}

# RPCs safe to actually execute anonymously (strictly read-only).
deep_probe_payload() {
  case "$1" in
    fetch_constellations)     echo '{"p_min_x":0,"p_min_y":0,"p_max_x":0,"p_max_y":0}' ;;
    fetch_map_sector)         echo '{"p_min_x":0,"p_min_y":0,"p_max_x":0,"p_max_y":0,"p_max_per_sector":1,"p_max_total":1}' ;;
    fetch_nearby_frequencies) echo '{"p_x":0,"p_y":0,"p_radius":0.01}' ;;
    fetch_receptions)         echo '{}' ;;
    fetch_past_moons)         echo '{}' ;;
    *) return 1 ;;
  esac
}

echo "── KENOS anonymous smoke @ $(date -u +%FT%TZ) ──"
echo "app: $APP_URL   ether: $SUPABASE_URL"

# ── 1. The app is served ─────────────────────────────────────────────────
# Two clients may answer during the bascule (docs/PORT_WEB_V4.md §7): the
# Flutter PWA (main.dart.js) or the web client V4 (a fingerprinted module
# under /assets). The page says which — the smoke reads what it meets.
code=$(curl -sS -D "$TMP/root.h" -o "$TMP/root" -w '%{http_code}' "$APP_URL/") || code="curl-error"
[ "$code" = "200" ] && ok "GET / → 200" || ko "GET / → $code (empty redeploy? see Makefile deploy-web gate)"

# (A page without the V4's entry is the Flutter's: the grep's silence is
# the answer, never a failure of the run.)
entry="$({ grep -oE 'src="[^"]*assets/index-[A-Za-z0-9_-]+\.js"' "$TMP/root" || true; } | head -1 | sed -E 's/^src="//; s/"$//')"
if [ -n "$entry" ]; then
  # ── 1a. The web client V4 ──────────────────────────────────────────────
  # A relative, fingerprinted entry: resolved against the app's root.
  bundle="$APP_URL/${entry#./}"
  code=$(curl -sS -D "$TMP/js.h" -o "$TMP/bundle" -w '%{http_code} %{size_download}' "$bundle") || code="curl-error 0"
  jcode="${code%% *}"; jsize="${code##* }"
  if [ "$jcode" = "200" ] && [ "$jsize" -gt "$V4_ENTRY_MIN_BYTES" ]; then
    ok "GET ${entry} → 200, $jsize bytes (> $V4_ENTRY_MIN_BYTES)"
  else
    ko "GET ${entry} → $code (an empty or partial redeploy)"
  fi
  # Fingerprinted assets are immortal; the page that names them never caches.
  cache=$(tr -d '\r' < "$TMP/js.h" | sed -n 's/^[Cc]ache-[Cc]ontrol:[[:space:]]*//p' | tail -1)
  if printf '%s' "$cache" | grep -qi 'immutable'; then
    ok "asset cache-control: $cache"
  else
    ko "asset cache-control is '$cache' — expected immutable (client/vercel.json)"
  fi
  page_cache=$(tr -d '\r' < "$TMP/root.h" | sed -n 's/^[Cc]ache-[Cc]ontrol:[[:space:]]*//p' | tail -1)
  if printf '%s' "$page_cache" | grep -Eqi 'must-revalidate|max-age=0'; then
    ok "page cache-control: $page_cache"
  else
    ko "page cache-control is '$page_cache' — expected max-age=0 / must-revalidate (a stale page names a dead bundle)"
  fi
  # The page's CSP is its law (docs/PORT_WEB_V4.md §5.2): a deployment
  # without it is a broken one.
  csp=$(tr -d '\r' < "$TMP/root.h" | sed -n 's/^[Cc]ontent-[Ss]ecurity-[Pp]olicy:[[:space:]]*//p' | tail -1)
  if printf '%s' "$csp" | grep -q "script-src 'self'" && printf '%s' "$csp" | grep -q "frame-ancestors 'none'"; then
    ok "page CSP served (script-src 'self', frame-ancestors 'none')"
  else
    ko "page CSP missing or altered — expected script-src 'self' and frame-ancestors 'none' (client/vercel.json)"
  fi
  code=$(curl -sS -o "$TMP/manifest" -w '%{http_code}' "$APP_URL/manifest.webmanifest") || code="curl-error"
  [ "$code" = "200" ] && grep -q '"name"' "$TMP/manifest" \
    && ok "manifest.webmanifest → 200 (installable)" \
    || ko "manifest.webmanifest → $code — the PWA's papers are gone"
else
  # ── 1b. The Flutter PWA ────────────────────────────────────────────────
  code=$(curl -sS -D "$TMP/js.h" -o "$TMP/main.dart.js" -w '%{http_code} %{size_download}' "$APP_URL/main.dart.js") || code="curl-error 0"
  jcode="${code%% *}"; jsize="${code##* }"
  if [ "$jcode" = "200" ] && [ "$jsize" -gt "$BUNDLE_MIN_BYTES" ]; then
    ok "GET /main.dart.js → 200, $jsize bytes (> $BUNDLE_MIN_BYTES)"
  else
    ko "GET /main.dart.js → $code (broken build cache or empty redeploy)"
  fi
  cache=$(tr -d '\r' < "$TMP/js.h" | sed -n 's/^[Cc]ache-[Cc]ontrol:[[:space:]]*//p' | tail -1)
  if printf '%s' "$cache" | grep -qi 'must-revalidate'; then
    ok "bundle cache-control: $cache"
  else
    ko "bundle cache-control is '$cache' — expected must-revalidate (stale-bundle risk)"
  fi
fi

# ── 1b. The landing serves its page (the presentation IS the door) ─────
# The landing was restored to serve content (2026-09-29 arbitration:
# "the landing lives") — it presents the product, links to the app,
# and must ANSWER. A 404, a redirect loop, or an empty body IS the
# regression this watches for.
code=$(curl -sS -o "$TMP/landing" -w '%{http_code}' "$LANDING_URL/") || code="curl-error"
if [ "$code" = "200" ] && grep -q 'KENOS' "$TMP/landing" 2>/dev/null; then
  ok "landing → 200, content present (the presentation lives)"
else
  ko "landing GET / → $code — expected 200 with KENOS content (check vercel alias / deploy)"
fi

# ── 2. Every client RPC exists on the prod schema (never executed) ───────
for fn in $(client_rpcs); do
  payload="$(rpc_probe_payload "$fn" || true)"
  if [ -z "$payload" ]; then
    ko "$fn is referenced by a client (lib/ or client/src) but has no smoke payload — add one to rpc_probe_payload()"
    continue
  fi
  code=$(curl -sS -o "$TMP/rpc" -w '%{http_code}' -X POST "$SUPABASE_URL/rest/v1/rpc/$fn" \
    -H "apikey: $SUPABASE_ANON_KEY" -H 'Content-Type: application/json' -d "$payload") || code="curl-error"
  body="$(cat "$TMP/rpc")"
  if [ "$code" = "401" ] && printf '%s' "$body" | grep -q 'permission denied for function'; then
    ok "$fn exists on prod schema (resolved, anon-denied)"
  elif [ "$code" = "404" ]; then
    ko "$fn MISSING on prod schema (PGRST202) — drifted migration or bad deploy"
  else
    ko "$fn unexpected answer $code: $(printf '%s' "$body" | head -c 120)"
  fi
done
# consume_constellation stays probe-able but is no longer in lib/
# (V3.13 renamed the read) — already-deployed PWA clients still call
# it, so its payload above documents that legacy surface.
for fn in fetch_map_sector launch_echo rebound_echo leave_trace report_echo \
          fetch_receptions burn_reception seed_constellation contribute_line \
          fetch_constellations peek_previous_line read_constellation \
          fetch_vestiges emit_frequency fetch_nearby_frequencies \
          report_constellation reseed_salon_key \
          admin_list_vestige_proposals admin_decide_vestige_proposal \
          admin_fetch_vestiges admin_set_vestige_live \
          admin_fetch_metrics admin_list_constellation_reports \
          admin_retract_constellation; do
  client_rpcs | grep -qx "$fn" \
    || ko "$fn has a probe payload but no client references it (lib/, client/src) — stale probe, remove it"
done
# admin_sow_vestige_proposals is called by the vestige-sow EDGE
# FUNCTION (TypeScript), never from lib/ — its payload above stays on
# purpose: the existence probe is the V3.11a lesson, wherever the
# caller lives.

# ── 3. Read-only RPCs execute end-to-end (anonymous user) ────────────────
JWT=$(curl -sS -X POST "$SUPABASE_URL/auth/v1/signup" \
  -H "apikey: $SUPABASE_ANON_KEY" -H 'Content-Type: application/json' \
  -d '{}' | python3 -c 'import json,sys; print(json.load(sys.stdin).get("access_token",""))' 2>/dev/null || true)
if [ -n "$JWT" ]; then
  ok "anonymous sign-up works (the app's own entry door)"
else
  ko "anonymous sign-up failed — every deep probe below is skipped"
fi
if [ -n "$JWT" ]; then
  for fn in fetch_constellations fetch_map_sector fetch_nearby_frequencies fetch_receptions fetch_past_moons; do
    payload="$(deep_probe_payload "$fn")"
    code=$(curl -sS -o "$TMP/deep" -w '%{http_code}' -X POST "$SUPABASE_URL/rest/v1/rpc/$fn" \
      -H "apikey: $SUPABASE_ANON_KEY" -H "Authorization: Bearer $JWT" \
      -H 'Content-Type: application/json' -d "$payload") || code="curl-error"
    body="$(cat "$TMP/deep")"
    if [ "$code" = "200" ] && printf '%s' "$body" | python3 -c 'import json,sys; json.loads(sys.stdin.read())' 2>/dev/null; then
      ok "$fn executes for an anonymous user (200, JSON)"
    else
      ko "$fn broken for real users: $code $(printf '%s' "$body" | head -c 120)"
    fi
  done

  # ── 4. door-preview answers coherently, never 5xx ──────────────────────
  code=$(curl -sS -o "$TMP/door" -w '%{http_code}' -X POST "$SUPABASE_URL/functions/v1/door-preview" \
    -H "apikey: $SUPABASE_ANON_KEY" -H "Authorization: Bearer $JWT" \
    -H "Content-Type: application/json" -d '{"trackId":"not-a-valid-id"}') || code="curl-error"
  body="$(cat "$TMP/door")"
  if { [ "$code" = "200" ] || [ "$code" = "400" ]; } \
     && printf '%s' "$body" | python3 -c 'import json,sys; json.loads(sys.stdin.read())' 2>/dev/null; then
    ok "door-preview invalid id → $code (coherent: $(printf '%s' "$body" | head -c 80))"
  else
    ko "door-preview broken: $code $(printf '%s' "$body" | head -c 120)"
  fi

  # ── 4b. vestige-sow refuses the anonymous honestly, never 5xx ──────────
  code=$(curl -sS -o "$TMP/sow" -w '%{http_code}' -X POST "$SUPABASE_URL/functions/v1/vestige-sow" \
    -H "apikey: $SUPABASE_ANON_KEY" -H "Authorization: Bearer $JWT" \
    -H "Content-Type: application/json" -d '{"count":4,"theme":"smoke"}') || code="curl-error"
  body="$(cat "$TMP/sow")"
  if [ "$code" = "200" ] \
     && printf '%s' "$body" | python3 -c 'import json,sys; json.loads(sys.stdin.read())' 2>/dev/null; then
    ok "vestige-sow anonymous → $code (coherent: $(printf '%s' "$body" | head -c 80))"
  else
    ko "vestige-sow broken: $code $(printf '%s' "$body" | head -c 120)"
  fi

  # ── 5. The broom: the harness body dissolves itself ────────────────────
  # Every run signs one anonymous body in through the app's own door;
  # since 2026-09-27 it also unmakes it before leaving — auth.users
  # stops growing by one traveller per night. dissolve_body's own
  # guards (fresh + empty only) make real users untouchable by design.
  code=$(curl -sS -o "$TMP/rpc" -w '%{http_code}' -X POST "$SUPABASE_URL/rest/v1/rpc/dissolve_body" \
    -H "apikey: $SUPABASE_ANON_KEY" -H "Authorization: Bearer $JWT" \
    -H 'Content-Type: application/json' -d '{}') || code="curl-error"
  body="$(cat "$TMP/rpc")"
  # A `returns void` RPC answers 204 No Content when it executes — the
  # body is gone, which is the success itself.
  if [ "$code" = "200" ] || [ "$code" = "204" ]; then
    ok "dissolve_body — the harness body returns to the ether"
  elif [ "$code" = "404" ]; then
    echo "  ⚠ dissolve_body not on the prod schema yet — run make db-push (20260927120000); harness bodies keep accumulating until then"
  else
    ko "dissolve_body unexpected answer $code: $(printf '%s' "$body" | head -c 120)"
  fi
fi

# ── Verdict ──────────────────────────────────────────────────────────────
echo "──"
echo "Result: $PASS ✓ / $FAIL ✗"
if [ "$FAIL" -gt 0 ]; then
  {
    echo "## Anonymous smoke failures"
    echo "$FAILURES"
  } | tee "${SMOKE_SUMMARY:-/dev/null}" >&2
  exit 1
fi
