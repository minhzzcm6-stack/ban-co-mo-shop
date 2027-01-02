#!/usr/bin/env bash
# Build ban-co-mo-shop-package.zip from all shop files (site pages, JS, engine files, og-cover.png).
# The archive is AES-256 encrypted; password: BCM2027 (use: 7z x -pBCM2027 ban-co-mo-shop-package.zip).
set -euo pipefail
cd "$(dirname "$0")"

OUT="ban-co-mo-shop-package.zip"
PW="BCM2027"

rm -f "$OUT"

7z a -tzip -mem=AES256 -p"$PW" "$OUT" \
  -x'!admin.html' -x'!ban-co-mo-admin.html' -x'!ban-co-mo-config.json' \
  .nojekyll robots.txt build-package.sh \
  *.html *.js *.css *.png *.ico \
  engine

echo "Created $OUT (password: $PW)"
