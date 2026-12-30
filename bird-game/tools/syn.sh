#!/bin/bash
export TOOLS=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
cd $TOOLS/..; python3 - <<'P'
import os
s=open('index.html').read(); i=s.index('<script type="module">')+22; open(os.environ['TOOLS']+'/syn.mjs','w').write(s[i:s.rindex('</script>')])
P
node --check $TOOLS/syn.mjs > $TOOLS/syn.txt 2>&1; r=$?; head -8 $TOOLS/syn.txt; rm -f $TOOLS/syn.txt; exit $r
