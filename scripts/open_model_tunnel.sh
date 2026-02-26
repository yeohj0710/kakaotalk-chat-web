#!/usr/bin/env bash
set -euo pipefail

TARGET_URL="${TARGET_URL:-http://127.0.0.1:8000}"
WINGET_CF="/c/Users/${USERNAME:-$USER}/AppData/Local/Microsoft/WinGet/Packages/Cloudflare.cloudflared_Microsoft.Winget.Source_8wekyb3d8bbwe/cloudflared.exe"

if command -v cloudflared >/dev/null 2>&1; then
  CF_BIN="cloudflared"
elif [[ -x "$WINGET_CF" ]]; then
  CF_BIN="$WINGET_CF"
else
  echo "[error] cloudflared not found."
  echo "install once: winget install -e --id Cloudflare.cloudflared --accept-package-agreements --accept-source-agreements"
  exit 1
fi

echo "[tunnel] target=$TARGET_URL"
echo "[tunnel] starting cloudflared..."
echo

SEEN_URL=""
"$CF_BIN" tunnel --url "$TARGET_URL" 2>&1 | while IFS= read -r line; do
  echo "$line"
  if [[ -z "$SEEN_URL" && "$line" =~ https://[-a-z0-9]+\.trycloudflare\.com ]]; then
    SEEN_URL="${BASH_REMATCH[0]}"
    echo
    echo "==============================================="
    echo "Set this in Vercel:"
    echo "MODEL_API_URL=${SEEN_URL}/v1/chat"
    echo "==============================================="
    echo
  fi
done

