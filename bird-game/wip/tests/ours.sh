# ours.sh <letter>: merge main; in conflicts keep this branch's side, then rebuild
S=/tmp/claude-0/s/044279401934/scratchpad; cd $S/wt/$1
python3 - <<'P'
import re,glob
for f in glob.glob('bird-game/src/*')+['bird-game/index.html']:
    s=open(f,encoding='utf8').read(); t,n=re.subn(r'<<<<<<< [^\n]*\n(.*?)=======\n.*?>>>>>>> [^\n]*\n',r'\1',s,flags=re.S)
    if n: open(f,'w',encoding='utf8').write(t); print(f,n)
P
cd bird-game; python3 scripts/build-heroes.py; bash $S/synwt.sh $1; python3 $S/skel.py index.html $S/sk_$1; python3 $S/skel.py $S/base170/index.html $S/sk_170; diff $S/sk_170 $S/sk_$1 | cut -c1-260 | head -${2:-14}
