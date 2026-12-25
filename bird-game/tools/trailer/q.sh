#!/bin/bash
# q.sh <log> <mode> <file:shot...>
cd "$(dirname "$0")"; export NODE_PATH=$(npm root -g); l=$1; m=$2; shift 2; for x in "$@"; do timeout 1500 node film.js ${x%%:*}.js ${x##*:} $m 2>&1 | grep -v "GPU st" >> $l; done; echo QDONE >> $l
