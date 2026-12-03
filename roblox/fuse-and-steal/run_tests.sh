#!/usr/bin/env bash
# Runs every test. Needs Python 3 and the Luau CLI (https://github.com/luau-lang/luau/releases).
# If luau isn't on your PATH: LUAU_DIR=/path/to/luau/folder ./run_tests.sh
set -euo pipefail
cd "$(dirname "$0")"

LUAU="${LUAU_DIR:+$LUAU_DIR/}luau"
LUAU_COMPILE="${LUAU_DIR:+$LUAU_DIR/}luau-compile"

python3 tests/bundle_sources.py
"$LUAU_COMPILE" --null src/shared/*.luau src/server/*.luau src/client/*.luau tests/*.luau > /dev/null
echo "All scripts compile."

for t in Creatures.test GameLogic.test Server.sim Client.sim; do
	printf '%-16s ' "$t"
	"$LUAU" "tests/$t.luau" | tail -n 1
done
