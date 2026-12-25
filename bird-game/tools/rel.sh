#!/bin/bash
export TOOLS=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
# rel.sh <dir> <outfile>: every release check on a frozen build
cd $TOOLS; export NODE_PATH=$(npm root -g) GAME_DIR=$PWD/$1; O=$2; : > $O
bash checks.sh 1 >> $O 2>&1; bash checks.sh 2 >> $O 2>&1; timeout 600 node ulchk.js >> $O 2>&1; timeout 600 node hi4.js island,desert,arctic,tropics high >> $O 2>&1; echo ALLDONE >> $O
