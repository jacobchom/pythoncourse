# synwt.sh <worktree letter>: syntax check of the built page
S=/tmp/claude-0/s/044279401934/scratchpad; python3 -I - $S/wt/$1/bird-game/index.html $S/synw_$1.mjs <<'P'
import sys
s=open(sys.argv[1]).read(); i=s.index('<script type="module">')+22; open(sys.argv[2],'w').write(s[i:s.rindex('</script>')])
P
node --check $S/synw_$1.mjs 2>&1 | head -6
