# KENOS — canonical commands (see CONTRIBUTING.md for the full picture)
.DEFAULT_GOAL := help
.PHONY: help dev dev-cloud dev-local analyze test test-cloud test-coverage anchor-check build-web client-install client-dev client-check deploy-web deploy-web-preview deploy-rollback deploy-web-legacy deploy-site serve-web db-start db-reset db-test db-push db-push-dry db-seed-load db-verify-load db-load-report db-wipe-load db-garden db-curate db-sow-vestiges prod-reset prod-sow prod-desow prod-watch prod-artifact-backlog prod-artifact-release prod-vestiges-corpus prod-vestiges-sow prod-vestiges-emit e2e gen-icons gen-audio coverage

help: ## List available targets
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-14s\033[0m %s\n", $$1, $$2}'

dev: ## FLUTTER (the web: production until the bascule; the native door — Android, iOS — kept afterwards): run it in demo mode, without credentials
	flutter run

dev-cloud: ## LEGACY (Flutter): run it on the real ether (.env.cloud required)
	@touch .env.cloud
	flutter run $$(grep -v '^#' .env.cloud | sed 's/^/--dart-define=/' | tr '\n' ' ')

dev-local: ## LEGACY (Flutter): run it on the LOCAL seeded ether (release PWA, :4308)
	flutter build web --release \
		--dart-define=SUPABASE_URL=$$(supabase status -o env | sed -n 's/.*API_URL=//p' | tr -d '"') \
		--dart-define=SUPABASE_ANON_KEY=$$(supabase status -o env | sed -n 's/.*ANON_KEY=//p' | tr -d '"')
	@# Perf is judged on RELEASE builds only — `flutter run` is debug
	@# (5-20× slower) and will always feel broken under volume.
	python3 tool/serve_web.py 4308

analyze: ## Static analysis (must be 0 issue)
	flutter analyze

test: ## Dart test suite
	flutter test

anchor-check: ## Verify the dossier anchor: every thread resolves
	bash scripts/anchor_check.sh

coverage: ## Generate test coverage report (LCOV format)
	@dart pub global activate coverage
	@flutter test --coverage
	@dart pub global activate lcov
	@lcov --remove coverage/lcov.info -o coverage/lcov.info 'lib/main.dart' '**.g.dart' '**.config.dart'
	@genhtml coverage/lcov.info -o coverage/html --quiet
	@echo "Coverage report generated: open coverage/html/index.html"

test-cloud: ## Real-ether smoke test (seal → escrow → decrypt); needs .env.cloud
	@touch .env.cloud
	flutter test test/cloud_smoke_test.dart $$(grep -v '^#' .env.cloud | sed 's/^/--dart-define=/' | tr '\n' ' ')

build-web: ## LEGACY (Flutter): release build of the PWA (compiles the fragment shader) — the V4 builds with make client-check
	flutter build web --release

# ── The web client V4 (client/, docs/PORT_WEB_V4.md) ─────────────────────
client-install: ## Install the web client V4's dependencies
	cd client && pnpm install --frozen-lockfile

client-dev: ## Run the web client V4 on its dev server (the demo ether without env)
	cd client && pnpm dev

client-check: ## The web client V4's local gate: lint, types, tests, build, budget (the CI adds pnpm audit)
	cd client && pnpm check

deploy-web: ## The bascule (KENOS_BASCULE=1 make deploy-web): build the V4 for the real ether, smoke a preview, promote it to prod, gate the address
	@# Three guarded gestures in one (scripts/deploy_v4.sh): the ether's
	@# values stay in the shell, the bundle is gated to carry the ether
	@# (else it would open the demo), and production receives the very
	@# deployment the smoke read. Two doors before anything is built:
	@# the word of the bascule (plan §7, phase 5 — Hugo's), and the
	@# ether's migrations, every one the repository holds. The Flutter
	@# stays deployable the whole time: deploy-web-legacy, and
	@# deploy-rollback brings it back.
	bash scripts/deploy_v4.sh prod

deploy-web-preview: ## Build the web client V4 for the real ether, deploy a PREVIEW and smoke it — production untouched
	bash scripts/deploy_v4.sh preview

deploy-rollback: ## Bring production back to its previous deployment (the Flutter's, after the bascule)
	bash scripts/deploy_v4.sh rollback

deploy-web-legacy: ## LEGACY (seven days from the bascule): build the Flutter PWA for the real ether and deploy it to Vercel (prod)
	@# NB: this rebuilds build/web with PROD credentials — the :4308
	@# server then serves the real ether. Run `make dev-local` after a
	@# deploy to restore the local-ether build on :4308.
	@touch .env.cloud
	@# SALON_LINK_ORIGIN: invite links point at THIS deployment (the
	@# claim route /#/c/<key>). Local builds omit it — the web falls
	@# back to the current origin (localhost:4308 in dev-local).
	flutter build web --release $$(grep -v '^#' .env.cloud | sed 's/^/--dart-define=/' | tr '\n' ' ') \
		--dart-define=SALON_LINK_ORIGIN=https://kenos-lemon.vercel.app
	@# Deploy FROM build/web (the documented static path): the root link
	@# state travels with the copied .vercel so nothing else uploads.
	rm -rf build/web/.vercel && cp -R .vercel build/web/.vercel
	cd build/web && vercel deploy --prod --yes
	@# Build gate: the web pickers MUST be in the bundle. A poisoned
	@# incremental cache once shipped a bundle without them — the buttons
	@# then hung silently forever. If this fails: flutter clean && retry.
	@grep -q getUserMedia build/web/main.dart.js \
		&& echo "build sane: web pickers present" \
		|| (echo "BROKEN BUILD CACHE - run: flutter clean && make deploy-web-legacy" && exit 1)
	@# Post-deploy gate: the domain MUST serve the app (it once silently
	@# served an empty redeploy). Fails the target if not.
	@sleep 5; curl -fsS -o /dev/null https://kenos-lemon.vercel.app/main.dart.js \
		&& echo "production verified: main.dart.js 200" \
		|| (echo "PRODUCTION BROKEN - redeploy" && exit 1)

serve-web: build-web ## Serve the built PWA on :4308 (no-cache dev server)
	python3 tool/serve_web.py 4308

deploy-site: ## Deploy the landing (kenos-site) + pin the production alias
	@# The alias assignment at deploy time is a known race (it lost
	@# twice) — pin it explicitly to the fresh deployment. The project
	@# is CLI-only on purpose: no git link (a repo-root push once
	@# built an EMPTY site that shadowed the real one for an hour).
	cd site && DEPLOY=$$(vercel deploy --prod --yes 2>&1); \
	  echo "$$DEPLOY" | tail -2; \
	  URL=$$(echo "$$DEPLOY" | grep -oE 'https://[a-z0-9.-]+jahozs-projects\.vercel\.app' | tail -1); \
	  test -n "$$URL" || (echo "LANDING BROKEN — no deployment URL in output" && exit 1); \
	  vercel alias set "$$URL" kenos-site.vercel.app; \
	  sleep 3; \
	  BODY=$$(curl -sS "https://kenos-site.vercel.app/?v=$$(date +%s)"); \
	  echo "$$BODY" | grep -q 'La main tendue' \
	    && echo "landing verified: 200, the sanctuary serves (its own origin)" \
	    || (echo "LANDING BROKEN — expected the served landing, got: $$(echo "$$BODY" | head -c 200)" && exit 1)

db-start: ## Start the local Supabase stack (ports 56321-56324)
	supabase start

db-reset: ## Recreate the local database from the migrations
	supabase db reset

db-test: ## pgTAP suite: RPC + RLS invariants, 17 files
	supabase test db

db-push: ## Push unapplied migrations to the linked cloud project (dry run: make db-push-dry)
	@# --remote is not optional: since the CLI 3.7, `db push` alone targets
	@# the LOCAL stack — a push that "succeeds" and reaches no cloud.
	supabase db push --remote

db-push-dry: ## List the migrations db-push would apply to the cloud — pushes nothing
	supabase db push --remote --dry-run

db-seed-load: ## Seed a 30-day load ramp into the local ether (READABLE sealed payloads, ~12k rows)
	dart run tool/gen_load_payloads.dart > /tmp/kenos_payloads.csv
	docker exec -i supabase_db_kenos psql -U postgres -d postgres -v ON_ERROR_STOP=1 \
		-c "drop table if exists public.kenos_load_payloads" \
		-c "create unlogged table public.kenos_load_payloads (seq serial primary key, text_value text, key_b64 text, payload_b64 text)"
	{ printf '\\copy public.kenos_load_payloads (text_value, key_b64, payload_b64) FROM STDIN WITH (FORMAT csv)\n'; cat /tmp/kenos_payloads.csv; printf '\\.\n'; } \
		| docker exec -i supabase_db_kenos psql -U postgres -d postgres -v ON_ERROR_STOP=1
	docker exec -i supabase_db_kenos psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/snippets/load_seed.sql

db-verify-load: ## End-to-end proof: consume a seeded echo + corpse, open on-device
	dart run tool/verify_load_seed.dart

db-load-report: ## Visualize the ramp: daily volumes, sector culling, case coverage
	docker exec -i supabase_db_kenos psql -U postgres -d postgres < supabase/snippets/load_report.sql

db-garden: ## Plant open constellation rings up to target (local gardener)
	docker exec -i supabase_db_kenos psql -U postgres -d postgres \
		-c "select public.kenos_garden_seed();"

db-sow-vestiges: ## AI-sow vestige shards (2-pass verify; review staging, then --emit)
	dart run tool/gen_vestiges.dart $(SOW_ARGS)

db-curate: ## Curate poetry artifacts + vestiges (local, idempotent)
	docker exec -i supabase_db_kenos psql -U postgres -d postgres \
		-v ON_ERROR_STOP=1 < supabase/snippets/curate_constellations.sql
	docker exec -i supabase_db_kenos psql -U postgres -d postgres \
		-v ON_ERROR_STOP=1 < supabase/snippets/curate_vestiges.sql

db-wipe-load: ## Clean reset: remove every seeded row (real data + KEK untouched)
	docker exec -i supabase_db_kenos psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/snippets/load_wipe.sql

prod-reset: ## LAUNCH RESET (cloud): wipe test wake, keep curated+vestiges, replant garden
	bash scripts/prod_admin.sh file supabase/snippets/prod_reset.sql

prod-sow: ## RETIRED (Hugo, 2026-09-29): sky has enough echoes — vestiges are the food now
	@# No more generated confidences: a re-sow replants texts already read
	@# (single-read is per-ECHO, not per-text — "relire des échos détruits",
	@# the live report). The sky is nourished by VESTIGES instead:
	@# the Observatory's Semeur (SEMER, keys server-side) or the CLI path
	@# prod-vestiges-sow → review → prod-vestiges-emit. Kept for reversibility.
	@echo "RETIRED — the echo sow is retired by arbitration (2026-09-29)."
	@echo "Nourish the sky with vestiges: Observatory → SEMER (guardian gate),"
	@echo "or 'make prod-vestiges-sow' then review + 'make prod-vestiges-emit'."
	@exit 1

prod-desow: ## LAUNCH DESOW (cloud): the generated sky goes home — adoption legible
	bash scripts/prod_admin.sh sql "delete from auth.users where email like 'sky-%@seed.kenos.local'"
	bash scripts/prod_admin.sh sql "delete from public.kenos_constellations c where c.state = 'OPEN' and not exists (select 1 from public.kenos_constellation_lines l where l.constellation_id = c.id) and c.seeder_id in (select u.id from auth.users u where not exists (select 1 from public.echoes e where e.author_id = u.id) and not exists (select 1 from public.kenos_constellation_lines l where l.contributor_id = u.id))"
	bash scripts/prod_admin.sh sql "select (select count(*) from public.echoes) as real_echoes, (select count(*) from public.kenos_constellations) as rings, (select count(*) from public.kenos_vestiges) as vestiges"

prod-watch: ## Daily prod watch (cloud): Observatory ledger + live sky, read-only
	bash scripts/prod_admin.sh file supabase/snippets/prod_watch.sql

prod-artifact-backlog: ## Load/refresh the artifact backlog corpus (cloud, idempotent)
	bash scripts/prod_admin.sh filemulti supabase/snippets/artifact_backlog.sql

prod-artifact-release: ## Release the next backlog poem into the sky (cloud)
	bash scripts/prod_admin.sh sql "select public.kenos_artifact_release()"

prod-vestiges-corpus: ## Dump prod's live vestige texts for dedup (read-only)
	@bash scripts/prod_admin.sh sql "select coalesce(json_agg(text), '[]'::json) as texts from public.kenos_vestiges" \
		| python3 -c 'import json,sys; d=json.load(sys.stdin); json.dump(json.loads(d[0]["texts"]), open("/tmp/kenos_vestige_corpus.json","w"), ensure_ascii=False)' \
		&& echo 'corpus prod → /tmp/kenos_vestige_corpus.json'

prod-vestiges-sow: ## AI-sow shards deduped against PROD's corpus (staging + 2-pass verify)
	@$(MAKE) --no-print-directory prod-vestiges-corpus
	dart run tool/gen_vestiges.dart $(SOW_ARGS) --corpus-json /tmp/kenos_vestige_corpus.json
	@echo '— relis vestiges_staging.md, ajuste si besoin, puis : make prod-vestiges-emit'

prod-vestiges-emit: ## Apply the REVIEWED AI batch to PROD (the human gate passed)
	bash scripts/prod_admin.sh filemulti supabase/snippets/vestiges_ai_batch.sql
	@bash scripts/prod_admin.sh sql "select count(*) as vestiges_live from public.kenos_vestiges where live"

e2e: ## Full bottle-in-the-sea loop over the real local PostgREST
	bash scripts/e2e_local.sh

gen-icons: ## Regenerate Web/Android/iOS icons (stdlib only)
	python3 tool/gen_icons.py

gen-audio: ## Regenerate the synthesized audio assets (stdlib only)
	python3 tool/gen_audio.py
