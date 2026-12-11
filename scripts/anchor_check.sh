#!/usr/bin/env bash
# anchor_check.sh — keep docs/ANCRAGE.md honest as a liaison device.
#
# The anchor must link, not mirror: its threads are the corpus files it
# points to. This check fails (exit 1) when:
#   - LINK ROT: a linked file no longer exists.
# A hub with a broken thread is worse than no hub.
#
# It says nothing about recency, on purpose (2026-12-11): the journal and
# the roadmap move by construction, and a check that goes red at every
# milestone gets silenced, not heard. The anchor moves when the intent
# moves, never to carry news.
# The remedy is human: restore the thread, or revise the anchor.
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"
anchor="docs/ANCRAGE.md"

if [ ! -f "$anchor" ]; then
	echo "ANCHOR MISSING: $anchor"
	exit 1
fi

fail=0

# Markdown targets are relative to docs/ — deduplicated.
while IFS= read -r link; do
	if [ ! -f "docs/${link}" ]; then
		echo "LINK ROT     : ${link}"
		fail=1
	fi
done < <(grep -oE '\]\([^)]+\.md' "$anchor" | sed -E 's/^\]\(//' | sort -u)

if [ "$fail" -eq 0 ]; then
	echo "anchor OK: every thread resolves"
fi
exit "$fail"
