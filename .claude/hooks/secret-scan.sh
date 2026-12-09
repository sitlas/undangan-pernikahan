#!/usr/bin/env bash
# Menolak `git commit` bila staged diff memuat kunci rahasia (ADR-005: deploy tanpa kunci).
cmd="$(cat | python3 -c 'import json,sys; print(json.load(sys.stdin).get("tool_input",{}).get("command",""))' 2>/dev/null)"
echo "$cmd" | grep -q 'git commit' || exit 0
if git diff --cached -U0 | grep -E '^\+' | grep -Eq '"private_key"|BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY|ghp_[A-Za-z0-9]{30,}|"type": *"service_account"'; then
  echo "secret-scan: staged diff memuat sesuatu yang mirip kunci rahasia. Keluarkan dari commit." >&2
  exit 2
fi
exit 0
