#!/bin/bash
# film3.sh <sheet.png> <cols> "<name> <map> <tod> <scene> <n> <dt> <bird> [PRE json]" ... : up to three strips at once, then one sheet
cd "$(dirname "$0")"; export NODE_PATH=$(npm root -g); OUT=$1; C=$2; shift 2; D=${OUT%/*}/st; mkdir -p $D; F=()
for a in "$@"; do read -r n m t s k d b pre <<< "$a"; rm -f $D/${n}_*.png; PRE="${pre:-{\}}" WARM=${WARM:-4} SUB=${SUB:-.05} timeout 112 node strip.js $D/$n $m $t $s $k $d $b 2>&1 | grep -v '"st"' & for ((i=0;i<k;i++)); do F+=($D/${n}_$i.png); done; done; wait; rm -f $OUT; python3 sheet.py $OUT $C ${SW:-480} "${F[@]}" | tail -1
