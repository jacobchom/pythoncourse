#!/bin/bash
export TOOLS=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
# full check loop, in parallel groups
export NODE_PATH=$(npm root -g); [ "$1" = 2 ] || rm -f o_*.txt
run() { for c in "$@"; do (timeout 280 node $c > "o_$(echo $c | tr ' .' '__').txt" 2>&1; echo "exit $?" >> "o_$(echo $c | tr ' .' '__').txt")& done; wait; }
if [ "$1" != 2 ]; then run "reg.js lite" "reg.js med" "reg.js surv"; run "reg.js sw"; fi
if [ "$1" != 1 ]; then run "reg.js hunt" "reg.js phone" "net.js"; run "rab.js" "td.js" "regl.js sw"; fi
for f in o_*.txt; do echo "== $f"; grep -v "GPU stall" $f | cut -c1-330 | tail -6; done
