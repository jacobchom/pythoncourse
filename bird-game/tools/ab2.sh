#!/bin/bash
export TOOLS=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
# order-balanced side-by-side timing: ab2.sh <q> <rounds> <map>... ; prints new/old ratio with the page-order bias cancelled
export NODE_PATH=$(npm root -g); q=$1; R=$2; shift 2; for m in "$@"; do rm -f ab_$m.txt; timeout 290 node ab.js $q $m $R > ab_$m.txt 2>&1; FLIP=1 timeout 290 node ab.js $q $m $R >> ab_$m.txt 2>&1
python3 - ab_$m.txt "$q $m" <<'P'
import re,sys
t=open(sys.argv[1]).read(); d={}
for v,r in re.findall(r' (ground|cliff) .*pair ratio ([\d.]+)',t): d.setdefault(v,[]).append(float(r))
print(sys.argv[2],{v:(round((a[0]*a[1])**.5,3) if len(a)==2 else 'INCOMPLETE',a) for v,a in d.items()} or t[-400:])
P
done
