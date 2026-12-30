#!/bin/bash
# costs.sh <old dir> <new dir> <outfile> : whole-frame cost of every level on every map, one after another
cd "$(dirname "$0")"; export NODE_PATH=$(npm root -g); : > $3
for m in island desert arctic tropics; do timeout 400 node frame.js $1 $2 ultra $m 6 >> $3 2>&1; timeout 300 node frame.js $1 $2 high $m 18 >> $3 2>&1; for q in lite potato; do timeout 120 node frame.js $1 $2 $q $m 40 >> $3 2>&1; done; done; echo DONE >> $3
