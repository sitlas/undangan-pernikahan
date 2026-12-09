#!/usr/bin/env bash
# Menolak (exit 2) perintah Bash yang berisiko bagi data produksi atau alur deploy (CLAUDE.md, aturan keras).
# Masukan: JSON PreToolUse di stdin, perintah di .tool_input.command.
cmd="$(cat | python3 -c 'import json,sys; print(json.load(sys.stdin).get("tool_input",{}).get("command",""))' 2>/dev/null)"
[ -z "$cmd" ] && exit 0
deny() { echo "vibe-guard: $1" >&2; exit 2; }
echo "$cmd" | grep -Eq 'firestore:delete|firebase[^|;]*(projects:delete|hosting:disable)' && \
  [ "${VIBE_ALLOW_DESTRUCTIVE:-}" != "1" ] && deny "menghapus data/hosting produksi diblokir. Ekspor CSV dulu, lalu set VIBE_ALLOW_DESTRUCTIVE=1 bila pemilik setuju."
echo "$cmd" | grep -Eq 'firebase[^|;]* deploy' && ! echo "$cmd" | grep -q 'demo-' && \
  [ "${VIBE_ALLOW_MANUAL_DEPLOY:-}" != "1" ] && deny "deploy produksi lewat CI (push ke main, ADR-005). Untuk darurat set VIBE_ALLOW_MANUAL_DEPLOY=1 dan catat di docs/iterations/."
echo "$cmd" | grep -Eq 'git push[^|;]*(--force|-f( |$))[^|;]*main' && deny "force-push ke main diblokir."
exit 0
