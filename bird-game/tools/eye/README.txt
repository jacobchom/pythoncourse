Eye tracking tests. No real person's photo is used: bench.js draws a synthetic 3D face (MediaPipe's canonical face model, canon.obj, plus eyeballs) looking at known points.
bench.js game <label> <face seed>   the game's own tracker, calibration and fit against the truth (needs three in lib/, the tasks-vision package in mp/package, face.task in mp/, canon.obj beside it)
bench.js cal|test <out.json> <seed> raw tracker output, for an.py / an2.py / an3.py, which compare methods
eyesim.js <map> steer|hunt|ground|land|down   flies with simulated eyes: glances, blinks, jitter, a different seat (run beside tools/h.js)
cam2.js [head]   the set-up screens in a browser with a fake camera
