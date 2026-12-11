#!/usr/bin/env bash
# anchor_check.sh — keep docs/ANCRAGE.md honest as a liaison device.
#
# The anchor must link, not mirror: its threads are the corpus files it
# points to. This check fails (exit 1) when:
#   - LINK ROT: a linked file no longer exists;
#   - STALE THREAD: a linked file changed after the anchor's last
#     commit — the corpus may have moved past what the anchor says.
# The remedy is human: re-read the flagged file, then revise the anchor
# (the anchor moves when the intent moves, never to carry news).
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"
anchor="docs/ANCRAGE.md"

if [ ! -f "$anchor" ]; then
	echo "ANCHOR MISSING: $anchor"
	exit 1
fi

anchor_ts=$(git log -1 --format='%ct' -- "$anchor")
fail=0

# Markdown targets are relative to docs/ — deduplicated.
while IFS= read -r link; do
	if [ ! -f "docs/${link}" ]; then
		echo "LINK ROT     : ${link}"
		fail=1
		continue
	fi
	thread_ts=$(cd docs && git log -1 --format='%ct' -- "${link}" 2>/dev/null || echo 0)
	if [ "${thread_ts:-0}" -gt "$anchor_ts" ]; then
		echo "STALE THREAD : ${link} moved after the anchor — re-read it"
		fail=1
	fi
done < <(grep -oE '\]\([^)]+\.md' "$anchor" | sed -E 's/^\]\(//' | sort -u)

if [ "$fail" -eq 0 ]; then
	echo "anchor OK: every thread exists, none moved past the anchor"
fi
exit "$fail"
