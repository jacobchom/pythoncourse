#!/bin/bash
# mkrv.sh : tr/rvc = present main copy plus the ev() test hook
S=/tmp/claude-0/s/044279401934/scratchpad; rm -rf $S/tr/rvc; cp -r /tmp/claude-0/s/044279401934/scratchpad/wt/c/bird-game $S/tr/rvc; sed -i 's/window.__updraft = {/window.__updraft = { ev: s => eval(s),/' $S/tr/rvc/index.html; grep -c "ev: s => eval" $S/tr/rvc/index.html
