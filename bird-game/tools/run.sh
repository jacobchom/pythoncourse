#!/bin/bash
export TOOLS=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
# run.sh light|heavy <command...> : at most 3 light runs share the machine; a heavy run waits for it to be empty, and new light runs queue behind it
S=$TOOLS; L=$S/machine.lock; G=$S/gate.lock; m=$1; shift
if [ "$m" = heavy ]; then exec 8>$G; flock -x 8; exec 9>$L; flock -x 9; exec 8>&-; exec "$@"; fi
while :; do for i in 1 2 3; do exec 7>$S/slot$i.lock; if flock -n 7; then exec 8>$G; flock -s 8; exec 9>$L; flock -s 9; exec 8>&-; exec "$@"; fi; done; sleep 2; done
