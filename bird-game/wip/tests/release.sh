# release.sh <frozen dir> <message>: commit exactly the frozen build plus the current docs, keep newer work in the tree
S=/tmp/claude-0/s/044279401934/scratchpad; G=/home/user/pythoncourse/bird-game; cd $G; rm -rf $S/hold; mkdir -p $S/hold; cp -r src scripts index.html $S/hold/
rm -rf src scripts; cp -r $S/$1/src $S/$1/scripts .; cp $S/$1/index.html index.html; cd ..; git add -A bird-game; git commit -q -m "$2

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_016eeP8Pvm4RH6MLuYmkm5kb"; git push -q -u origin claude/nice-carson-z7zfz2 2>&1 | tail -1; git log --oneline | head -1; mkdir -p $S/pub; python3 $S/wrap.py bird-game/index.html $S/pub/index.html | tail -1
cd $G; rm -rf src scripts; cp -r $S/hold/src $S/hold/scripts .; cp $S/hold/index.html .; git status --short | wc -l
