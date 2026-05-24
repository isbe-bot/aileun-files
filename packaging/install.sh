#!/usr/bin/env bash
set -euo pipefail

PREFIX="${PREFIX:-/opt/aileun/aileun-files}"
BIN_DIR="${BIN_DIR:-/usr/local/bin}"
RUNTIME="${AILEUN_FILES_RUNTIME:-/srv/aileun/runtime/files}"

mkdir -p "$RUNTIME"
export AILEUN_FILES_RUNTIME="$RUNTIME"
node "$PREFIX/bin/filectl.js" init --json
ln -sf "$PREFIX/bin/filectl.js" "$BIN_DIR/filectl"

echo "installed filectl -> $BIN_DIR/filectl"
echo "runtime: $RUNTIME"
echo "persist with: export AILEUN_FILES_RUNTIME=$RUNTIME"
