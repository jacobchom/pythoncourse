# qb.sh <tag> <n> <seed> [level] : freeze the step copy and run a balance
S=/tmp/claude-0/s/044279401934/scratchpad; rm -rf $S/bqd; cp -r $S/wt/c/bird-game $S/bqd; cd $S; timeout 590 bash balq.sh bqd $1 $2 $3 $4 2>&1 | grep -v "GPU"; python3 rates.py $1
