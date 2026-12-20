#!/usr/bin/env bash
# Rebuilds assets/vendor/three-stage.min.js (three.js for the /3d/ page) from tools/three-vendor.js.
# The CSP allows only same-origin scripts, so three.js is vendored, not loaded from a CDN.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d)"
cd "$TMP"
npm init -y >/dev/null
npm i --silent three@0.171.0 esbuild@0.24.0
cp "$ROOT/tools/three-vendor.js" entry.js
npx esbuild entry.js --bundle --format=esm --minify --legal-comments=none \
  --banner:js="/* three.js r171 (MIT, three.js authors) — subset for henrix.lv/3d/, built by tools/build-three.sh */" \
  --outfile="$ROOT/assets/vendor/three-stage.min.js"
rm -rf "$TMP"
