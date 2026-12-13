#!/usr/bin/env bash
# Rebuilds every assets/models/*.glb from assets/src/*.sculta using Sculta (https://github.com/wrong-nebula/sculta, pure-Rust modeling engine, run via npm).
# Usage: scripts/build-models.sh [name ...]   (no arguments = all models)
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p assets/models
names=("$@"); if [ ${#names[@]} -eq 0 ]; then for f in assets/src/*.sculta; do names+=("$(basename "$f" .sculta)"); done; fi
for n in "${names[@]}"; do
  echo "== $n"
  npx -y sculta-3d eval --strict --scene --out "assets/models/$n.glb" "assets/src/$n.sculta" | grep -E "^(OK|ERR)"
  base64 -w0 "assets/models/$n.glb" > "assets/models/$n.glb.txt"
done
