#!/usr/bin/env bash
# KENOS — deploy the web client V4 (docs/PORT_WEB_V4.md §7, phase 5).
#
#   scripts/deploy_v4.sh preview   build for the real ether, deploy a PREVIEW and smoke it there — production untouched
#   scripts/deploy_v4.sh prod      the same; then promote THAT deployment — the one the smoke read — and gate the address
#   scripts/deploy_v4.sh rollback  bring production back to its previous deployment
#
# Why in gestures: the V4 reads its ether at BUILD time
# (client/src/ether/service.ts). Without its two variables it opens its
# DEMO — and a demo on the production address would be the catastrophe.
# So the ether's values come from .env.cloud, in this shell only (never
# printed, never written outside the bundle); the built bundle is gated
# to carry the ether's host; and the artifact is smoked on its preview
# address before anything promotes it. The Flutter stays deployable the
# whole time (`make deploy-web-legacy`): rollback is one command.
set -euo pipefail

MODE="${1:-}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PROD="https://kenos-lemon.vercel.app"
STAGE="$ROOT/build/v4-deploy"

die() { echo "✗ $*" >&2; exit 1; }

if [ "$MODE" = "rollback" ]; then
  cd "$ROOT"
  if [ ! -d "$STAGE/.vercel" ]; then
    rm -rf "$STAGE"
    mkdir -p "$STAGE"
    cp -R .vercel "$STAGE/.vercel"
  fi
  cd "$STAGE"
  vercel rollback --yes
  exit 0
fi

[ "$MODE" = "preview" ] || [ "$MODE" = "prod" ] || die "usage: scripts/deploy_v4.sh preview | prod | rollback"

# ── The word, for production ───────────────────────────────────────────
# Production is the bascule (docs/PORT_WEB_V4.md §7, phase 5): each of its
# gestures is Hugo's. The preview and the rollback need no word.
if [ "$MODE" = "prod" ] && [ "${KENOS_BASCULE:-}" != "1" ]; then
  die "production is the bascule — a word of Hugo's (plan §7, phase 5). Say it: KENOS_BASCULE=1 make deploy-web"
fi

# ── The ether first ────────────────────────────────────────────────────
# The V4 asks the ether in shapes the port's migrations give it: a page
# posed before them would knock on doors that are not there yet. Every
# migration the repository holds must live on the ether — save the ones
# waived here, which belong to what the V4 does not call.
#   20260929120000 — the trace guard (V3.88): never wired on the ether;
#   its migration and its secrets are Hugo's gesture, not the port's.
WAIVED=" 20260929120000 "
cd "$ROOT"
applied="$(bash scripts/prod_admin.sh sql 'select version from supabase_migrations.schema_migrations' 2>/dev/null | jq -r '.[].version' 2>/dev/null)"
missing=""
for file in supabase/migrations/*.sql; do
  version="${file##*/}"; version="${version%%_*}"
  case "$WAIVED" in *" $version "*) continue ;; esac
  if ! printf '%s\n' "$applied" | grep -qxF -- "$version"; then missing="$missing $version"; fi
done
[ -z "$missing" ] || die "the ether is not ready — the repository holds migrations the ether lacks:$missing
  apply them first: PROD_ADMIN_DRY=1 bash scripts/prod_admin.sh filemulti <file>  (the rehearsal)
  then:            PROD_ADMIN_RECORD=1 bash scripts/prod_admin.sh filemulti <file>
  Nothing was built, nothing was deployed."

# ── The ether, from .env.cloud — this script knows the names, never the values ──
[ -f "$ROOT/.env.cloud" ] || die ".env.cloud is missing (SUPABASE_URL, SUPABASE_ANON_KEY)"
url="$(sed -n 's/^SUPABASE_URL=//p' "$ROOT/.env.cloud" | tr -d "\"'" | tail -1)"
key="$(sed -n 's/^SUPABASE_ANON_KEY=//p' "$ROOT/.env.cloud" | tr -d "\"'" | tail -1)"
[ -n "$url" ] && [ -n "$key" ] || die ".env.cloud must carry SUPABASE_URL and SUPABASE_ANON_KEY"
# Only values of the right shape go any further (an address, a key) — and
# always as quoted arguments, never as a command line.
printf '%s' "$url" | grep -Eq '^https://[A-Za-z0-9.-]+(/|$)' || die "SUPABASE_URL in .env.cloud is not an https address"
printf '%s' "$key" | grep -Eq '^[A-Za-z0-9._-]+$' || die "SUPABASE_ANON_KEY in .env.cloud carries characters a key never has"
host="$(printf '%s' "$url" | sed -E 's#^https?://##; s#/.*$##')"

# ── Build, gated ───────────────────────────────────────────────────────
cd "$ROOT/client"
pnpm install --frozen-lockfile
VITE_SUPABASE_URL="$url" VITE_SUPABASE_PUBLISHABLE_KEY="$key" pnpm check
# The bundle must carry the ether: without its host, the page opens the demo.
grep -l -F -- "$host" dist/assets/index-*.js >/dev/null 2>&1 \
  || die "the built bundle does not carry the ether's host — it would open the demo. Nothing was deployed."

# ── Stage: the files, their headers, the link ──────────────────────────
cd "$ROOT"
rm -rf "$STAGE"
mkdir -p "$STAGE"
cp -R client/dist/. "$STAGE/"
# Headers only: a staged directory is deployed as the files it is — never
# rebuilt anywhere else. And the staged CSP names the ONE ether this build
# speaks to: its exact host, where the repository's carries the wildcard
# (the demo knows no host). Nothing else on that cloud may be reached.
jq --arg host "$host" '
  (.headers[] | select(.source == "/(.*)") | .headers[] | select(.key == "Content-Security-Policy") | .value)
    |= (sub("https://\\*\\.supabase\\.co"; "https://" + $host)
      | sub("wss://\\*\\.supabase\\.co"; "wss://" + $host))
  | del(.framework, .installCommand, .buildCommand, .outputDirectory)
' client/vercel.json > "$STAGE/vercel.json"
grep -q -F -- "https://$host" "$STAGE/vercel.json" || die "the staged CSP does not name the ether — nothing was deployed"
if grep -q -F -- '*.supabase.co' "$STAGE/vercel.json"; then die "the staged CSP still carries the wildcard — nothing was deployed"; fi
cp -R .vercel "$STAGE/.vercel"

# ── Preview ────────────────────────────────────────────────────────────
cd "$STAGE"
if ! DEPLOY_LOG="$(vercel deploy --yes 2>&1)"; then
  printf '%s\n' "$DEPLOY_LOG" | sed -E 's/(eyJ[A-Za-z0-9_-]{10})[A-Za-z0-9_.-]+/\1…/g' >&2
  die "the preview deployment failed"
fi
PREVIEW="$(printf '%s\n' "$DEPLOY_LOG" | grep -oE 'https://[a-z0-9.-]+\.vercel\.app' | tail -1)"
[ -n "$PREVIEW" ] || { printf '%s\n' "$DEPLOY_LOG" >&2; die "no preview address in the deployment's answer"; }
echo "preview: $PREVIEW"
sleep 5

# The headers as SERVED: the page's CSP names the ether, exactly, and no
# other cloud of its kind.
csp="$(curl -fsSI "$PREVIEW/" | tr -d '\r' | grep -i '^content-security-policy:' | head -1)"
[ -n "$csp" ] || die "the preview serves no CSP. Nothing reached production."
printf '%s' "$csp" | grep -q -F -- "https://$host" || die "the preview's CSP does not name the ether — the page could not speak to it. Nothing reached production."
if printf '%s' "$csp" | grep -q -F -- '*.supabase.co'; then die "the preview's CSP still carries the wildcard. Nothing reached production."; fi

# ── The smoke reads the preview, on the real ether ─────────────────────
echo "── smoke on the preview ($PREVIEW) ──"
APP_URL="$PREVIEW" SUPABASE_URL="$url" SUPABASE_ANON_KEY="$key" bash "$ROOT/scripts/smoke_prod.sh"

if [ "$MODE" = "preview" ]; then
  echo "── the preview is smoked; production is untouched."
  echo "   to promote it: vercel promote $PREVIEW --yes   (or scripts/deploy_v4.sh prod, which rebuilds)"
  exit 0
fi

# ── Promote: the deployment the smoke read, nothing else ───────────────
vercel promote "$PREVIEW" --yes
sleep 5

# ── Post-deploy gates on the production address ────────────────────────
page="$(curl -fsS "$PROD/")" || die "PRODUCTION BROKEN — GET / failed. Back: scripts/deploy_v4.sh rollback"
entry="$(printf '%s' "$page" | grep -oE 'src="[^"]*assets/index-[A-Za-z0-9_-]+\.js"' | head -1 | sed -E 's/^src="//; s/"$//')"
[ -n "$entry" ] || die "PRODUCTION BROKEN — the page names no V4 entry. Back: scripts/deploy_v4.sh rollback"
bundle="$(curl -fsS "$PROD/${entry#./}")" || die "PRODUCTION BROKEN — the entry module does not answer. Back: scripts/deploy_v4.sh rollback"
printf '%s' "$bundle" | grep -q -F -- "$host" \
  || die "PRODUCTION BROKEN — the served bundle carries no ether: it would open the demo. Back: scripts/deploy_v4.sh rollback"
curl -fsSI "$PROD/" | grep -qi '^content-security-policy' \
  || die "PRODUCTION BROKEN — no CSP on the page. Back: scripts/deploy_v4.sh rollback"

echo "── smoke on production ($PROD) ──"
APP_URL="$PROD" SUPABASE_URL="$url" SUPABASE_ANON_KEY="$key" bash "$ROOT/scripts/smoke_prod.sh"
echo "production verified: the V4 is served on $PROD — its ether, its CSP, its smoke with it."
