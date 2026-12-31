#!/bin/bash
# KENOS — cloud operator console (Management API SQL against PROD).
#
# The single sanctioned path for hand-run SQL on the linked cloud
# project (same privileges as the dashboard SQL Editor). The token is
# the Supabase CLI's keychain entry — nothing secret lives here.
#
# Usage:
#   scripts/prod_admin.sh sql "select ..."            # one statement
#   scripts/prod_admin.sh file path/to/stmt.sql       # one-statement file (a DO block)
#   scripts/prod_admin.sh filemulti path/to/mig.sql   # a migration: many statements, split on
#                                                     # top-level ';' only (blind to comments,
#                                                     # strings and $$ bodies).
#                                                     # PROD_ADMIN_DRY=1 rehearses the cut,
#                                                     # sends nothing. PROD_ADMIN_RECORD=1 then
#                                                     # writes the version (and the file's
#                                                     # statements) to the CLI's own table.
#   scripts/prod_admin.sh stage payloads.csv          # (re)create + fill kenos_load_payloads
#
# `file`/`sql` keep single statements on purpose: every mutation
# snippet is written as ONE atomic DO block. `filemulti` exists for
# migration files applied by hand when `db push` would drag
# uncommitted local migrations along (shared working tree) — record
# the applied version in supabase_migrations.schema_version after.
set -euo pipefail

REF="xmbdrzkvjxaaoqwluonx"
# The keychain entry is go-keyring-encoded (base64 of the token). On
# some machines `add-generic-password -U` silently never takes (the
# read-back keeps a stale entry) — SUPABASE_TOKEN bypasses the
# keychain entirely: plain sbp_ token from the environment, never
# written to any file.
TOKEN="${SUPABASE_TOKEN:-$(security find-generic-password -s "Supabase CLI" -w \
          | sed 's/^go-keyring-base64://' | base64 -d)}"

api() { # $1 = one SQL statement (or DO block), prints raw JSON answer
  local payload
  payload=$(python3 -c 'import json,sys; print(json.dumps({"query": sys.stdin.read()}))' <<<"$1")
  curl -sS -X POST "https://api.supabase.com/v1/projects/$REF/database/query" \
    -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
    -d "$payload"
}

case "${1:-}" in
  sql)   api "$2" ;;
  file)  api "$(cat "$2")" ;;
  filemulti)
    [ -f "${2:?sql file required}" ]
    python3 - "$2" "$REF" "$TOKEN" <<'PY'
import json, os, re, sys, urllib.request

path, ref, token = sys.argv[1], sys.argv[2], sys.argv[3]


def split_statements(sql):
    """Split on top-level ';' only — blind to -- and /* */ comments, to
    'strings' (and '' inside them), and to $$ / $tag$ bodies.

    A ';' in a comment is not an end of statement: the first cut of this
    splitter read one there, and a migration's header would have gone to
    the API as a statement of its own — the run stopping halfway, a door
    dropped and its replacement never raised."""
    stmts, buf = [], []
    i, n = 0, len(sql)
    while i < n:
        if sql.startswith('--', i):
            j = sql.find('\n', i)
            buf.append('\n')
            i = n if j == -1 else j + 1
        elif sql.startswith('/*', i):
            j = sql.find('*/', i + 2)
            buf.append(' ')
            i = n if j == -1 else j + 2
        elif sql[i] == '$':
            m = re.match(r'\$[A-Za-z_0-9]*\$', sql[i:])
            if not m:
                buf.append(sql[i])
                i += 1
                continue
            tag = m.group(0)
            j = sql.find(tag, i + len(tag))
            end = n if j == -1 else j + len(tag)
            buf.append(sql[i:end])
            i = end
        elif sql[i] == "'":
            j = i + 1
            while j < n:
                # '' is a quote inside the string, not its end.
                if sql.startswith("''", j):
                    j += 2
                elif sql[j] == "'":
                    break
                else:
                    j += 1
            buf.append(sql[i:j + 1])
            i = j + 1
        elif sql[i] == ';':
            stmt = ''.join(buf).strip()
            if stmt:
                stmts.append(stmt)
            buf = []
            i += 1
        else:
            buf.append(sql[i])
            i += 1
    tail = ''.join(buf).strip()
    if tail:
        stmts.append(tail)
    return stmts


def call(stmt):
    req = urllib.request.Request(
        f'https://api.supabase.com/v1/projects/{ref}/database/query',
        data=json.dumps({'query': stmt}).encode(),
        # Cloudflare 1010 bans the bare python-urllib signature.
        headers={'Authorization': f'Bearer {token}', 'Content-Type': 'application/json',
                 'User-Agent': 'kenos-ops/1.0'})
    try:
        with urllib.request.urlopen(req) as resp:
            return resp.read().decode()
    except urllib.error.HTTPError as e:
        sys.exit(f'Management API HTTP {e.code}: {e.read().decode()[:400]}')


stmts = split_statements(open(path, encoding='utf-8').read())
print(f'{path}: {len(stmts)} statements')
# PROD_ADMIN_DRY=1: the cut alone, nothing sent — the rehearsal before a
# migration, read against the CLI's own count
# (supabase_migrations.schema_migrations, locally).
if os.environ.get('PROD_ADMIN_DRY'):
    # What a statement may begin with. Anything else is a piece of
    # comment, a string cut short — read it before anything is sent.
    verbs = {'create', 'alter', 'drop', 'revoke', 'grant', 'insert', 'update', 'delete',
             'select', 'with', 'do', 'comment', 'notify', 'listen', 'unlisten', 'set',
             'reset', 'lock', 'truncate', 'call', 'explain', 'analyze', 'vacuum', 'copy',
             'merge', 'values', 'table', 'show'}
    odd = 0
    for k, stmt in enumerate(stmts, 1):
        code = [l.strip() for l in stmt.splitlines() if l.strip()]
        first = code[0] if code else ''
        word = re.match(r'[A-Za-z]+', first)
        flag = '' if word and word.group(0).lower() in verbs else '  ← NOT A STATEMENT'
        odd += 1 if flag else 0
        print(f'  [{k}/{len(stmts)}] {first[:70]}{flag}')
    print(f'filemulti dry run — {len(stmts)} statements, {odd} not a statement, nothing sent')
    sys.exit(1 if odd else 0)
for k, stmt in enumerate(stmts, 1):
    head = next((l for l in stmt.splitlines() if l.strip() and not l.strip().startswith('--')),
                stmt.splitlines()[0] if stmt.splitlines() else '')
    out = call(stmt)
    brief = out.strip().replace('\n', ' ')[:80]
    print(f'  [{k}/{len(stmts)}] {head.strip()[:70]} → {brief or "ok"}')
print('filemulti done')

# PROD_ADMIN_RECORD=1, for a file named like a migration: the version goes
# to the CLI's own table with the file's statements — a later `db push`
# will not play it twice (the CLI compares versions, nothing else).
named = re.match(r'^(\d{14})_([a-z0-9_]+)\.sql$', os.path.basename(path))
if os.environ.get('PROD_ADMIN_RECORD'):
    if not named:
        sys.exit('not named like a migration (YYYYMMDDHHMMSS_name.sql) — nothing recorded')
    def q(s):  # SQL string literal
        return "'" + s.replace("'", "''") + "'"
    version, name = named.group(1), named.group(2)
    print(call(
        'insert into supabase_migrations.schema_migrations (version, statements, name) '
        f"values ({q(version)}, array[{', '.join(q(s) for s in stmts)}]::text[], {q(name)}) "
        'on conflict (version) do nothing'))
    print(f'recorded: {version} {name} ({len(stmts)} statements)')
PY
    ;;
  stage)
    [ -f "${2:?csv path required}" ]
    python3 - "$2" "$REF" "$TOKEN" <<'PY'
import csv, json, sys, urllib.request

csv_path, ref, token = sys.argv[1], sys.argv[2], sys.argv[3]
rows = []
with open(csv_path, newline='', encoding='utf-8') as f:
    for r in csv.reader(f):
        if len(r) == 3:
            rows.append(r)
if not rows:
    sys.exit('no payload rows parsed — refusing to stage nothing')

def q(s):  # SQL single-quote literal
    return "'" + s.replace("'", "''") + "'"

def call(sql):
    req = urllib.request.Request(
        f'https://api.supabase.com/v1/projects/{ref}/database/query',
        data=json.dumps({'query': sql}).encode(),
        headers={'Authorization': f'Bearer {token}', 'Content-Type': 'application/json',
                 'User-Agent': 'kenos-ops/1.0'})
    try:
        with urllib.request.urlopen(req) as resp:
            return resp.read().decode()
    except urllib.error.HTTPError as e:
        sys.exit(f'Management API HTTP {e.code}: {e.read().decode()[:300]}')

print(call('drop table if exists public.kenos_load_payloads'))
print(call('create table public.kenos_load_payloads '
           '(seq serial primary key, text_value text, key_b64 text, payload_b64 text)'))

BATCH = 120
for i in range(0, len(rows), BATCH):
    values = ','.join(f'({q(t)},{q(k)},{q(p)})' for t, k, p in rows[i:i + BATCH])
    call(f'insert into public.kenos_load_payloads (text_value, key_b64, payload_b64) values {values}')
print(f'staged {len(rows)} payloads in {(len(rows) + BATCH - 1) // BATCH} batches')
PY
    ;;
  *)
    echo "usage: $0 sql '<statement>' | file <one-statement.sql> | filemulti <migration.sql> | stage <payloads.csv>" >&2
    exit 2
    ;;
esac
