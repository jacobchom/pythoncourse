#!/bin/bash
export TOOLS=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
# relq.sh <new> <old> <outfile>: release checks, then speed against the old build and fight against Free flight
cd $TOOLS; rm -f $3; bash rel.sh $1 $3; for m in island desert; do for f in "" 1; do echo "$m flip=$f"; FLIP=$f NEW=$PWD/$1 OLD=$PWD/$2 timeout 90 node abx.js lite $m 24 2>&1 | grep ratio | cut -c1-120; done; GAME_DIR=$PWD/$1 timeout 90 node ft.js lite $m knockout 2>&1 | grep ratio | cut -c1-110; done > $3.speed; GAME_DIR=$PWD/$1 timeout 250 node ft.js high island knockout 6 2>&1 | grep ratio | cut -c1-110 >> $3.speed
