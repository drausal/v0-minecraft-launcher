#!/usr/bin/env bash
# Puts the four secrets on a Cloudflare Worker, run on your Mac.
#   scripts/set-cloudflare-secrets.sh staging      (minecraft-launcher-staging)
#   scripts/set-cloudflare-secrets.sh production   (minecraft-launcher)
# Each value comes from the login Keychain (service minecraft-launcher.<name>, account <NAME>).
# A value not in the Keychain yet is taken from the clipboard: copy it, press Return,
# and it is saved to the Keychain for next time. Nothing is printed.
set -euo pipefail
env="${1:?usage: $0 staging|production}"
case "$env" in staging|production) ;; *) echo "staging or production" >&2; exit 1 ;; esac
cd "$(dirname "$0")/.."

for name in JWT_SECRET AUTH_PASSWORD VULTR_API_KEY VULTR_INSTANCE_ID; do
  service="minecraft-launcher.$(echo "$name" | tr 'A-Z_' 'a-z-')"
  if ! value="$(security find-generic-password -s "$service" -a "$name" -w 2>/dev/null)"; then
    if [ "$name" = JWT_SECRET ]; then
      read -r -p "No $name in the Keychain. Make a new random one? [Y/n] " yn
      if [ "${yn:-y}" != n ] && [ "${yn:-y}" != N ]; then
        value="$(openssl rand -base64 48)"
      fi
    fi
    if [ -z "${value:-}" ]; then
      read -r -p "Copy $name to the clipboard, then press Return. " _
      value="$(pbpaste)"
      [ -n "$value" ] || { echo "Clipboard is empty; stopping." >&2; exit 1; }
    fi
    security add-generic-password -U -s "$service" -a "$name" -w "$value"
    echo "Saved $name to the Keychain ($service)."
  fi
  printf '%s' "$value" | npx wrangler@4 secret put "$name" --env "$env" >/dev/null
  echo "Set $name on $env."
  unset value
done
