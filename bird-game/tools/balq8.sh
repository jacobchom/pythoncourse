#!/bin/bash
export TOOLS=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
# balq.sh <build dir> <tag> <n per mode and map> <seed> [level] [modes]: four maps side by side, through the heavy queue
S=$TOOLS; cd $S; mkdir -p bq; export NODE_PATH=$(npm root -g) GAME_DIR=$S/$1; T=$2 N=$3 D=$4 L=${5:-normal} MO=${6:-knockout,control,escort}; rm -f bq/$T.*
bash run.sh heavy bash -c "k=0; for m in island desert arctic tropics; do timeout 3000 node bal8.js $N \$(($D+k*1000)) \$m $MO $L $OV > bq/$T.\$m.txt 2>&1 & k=\$((k+1)); done; wait"; python3 bqr.py bq/$T.*
