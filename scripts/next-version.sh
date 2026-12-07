#!/usr/bin/env bash
# Próxima versión de la app: la fecha de hoy en Costa Rica (2026.12.07). Si ya hay un
# release ese día, agrega .2, .3… Usa los tags del repo (v2026.12.07), así que el
# checkout necesita el historial completo (fetch-depth: 0).
set -euo pipefail
today=$(TZ=America/Costa_Rica date +%Y.%m.%d)
version=$today
n=1
while git rev-parse -q --verify "refs/tags/v$version" >/dev/null; do
  n=$((n + 1))
  version="$today.$n"
done
echo "$version"
