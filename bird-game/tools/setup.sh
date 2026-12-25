#!/bin/bash
# one-time setup in a fresh container: the game's three.js version, served locally to the test browser
cd "$(dirname "$0")"; mkdir -p lib; cd lib; [ -d node_modules/three ] || npm install --silent --no-audit --no-fund three@0.160.0; ls node_modules/three/build | head -3
