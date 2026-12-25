# pkrun.sh <tag> <secs> <seed> <modes> [options] : four maps at once
T=$1 N=$2 S=$3 MO=$4; shift 4; mkdir -p out; k=0; for m in island desert arctic tropics; do timeout $((N+150)) node pkb.js 9999 $((S+k*10000)) $m $MO normal T=$N "$@" > out/$T.$k.$m 2>&1 & k=$((k+1)); done; wait
