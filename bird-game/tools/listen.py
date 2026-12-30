# listen.py <out.png> <rate> <name=file.f32>... : loudness, clipping, steadiness and a spectrogram of each recording
import sys, numpy as np
from PIL import Image, ImageDraw
out, sr = sys.argv[1], int(sys.argv[2]); P = []
for a in sys.argv[3:]:
    n, f = a.split('='); x = np.fromfile(f, np.float32); N = 2048; w = np.hanning(N); X = np.array([np.abs(np.fft.rfft(x[i:i+N]*w)) for i in range(0, len(x)-N, 1024)]).T; fr = np.fft.rfftfreq(N, 1/sr)
    e = (X**2).sum(0); c = (X*fr[:, None]).sum()/max(X.sum(), 1e-9); lv = np.sqrt(e); r = np.abs(np.fft.rfft(lv-lv.mean())); pk = r[1:].max()/max(r[1:].mean(), 1e-9)
    print(f'{n:14s} rms {np.sqrt((x**2).mean()):.4f} peak {np.abs(x).max():.3f} centre {c:.0f} Hz  wobble {lv.std()/max(lv.mean(),1e-9):.2f}  one-rhythm {pk:.1f}  low<200Hz {100*e.dtype.type((X[fr<200]**2).sum()/max((X**2).sum(),1e-9)):.0f}%')
    b = np.unique(np.geomspace(2, len(fr)-1, 200).astype(int)); I = 20*np.log10(X[b][::-1]+1e-4); I = np.clip((I+50)/70, 0, 1)*255; im = Image.fromarray(I.astype('uint8')).resize((700, 220)); ImageDraw.Draw(im).text((6, 6), n+'  (low notes at the bottom)', fill=255); P.append(im)
o = Image.new('L', (1410, 230*((len(P)+1)//2)))
for i, im in enumerate(P): o.paste(im, (710*(i % 2), 230*(i//2)))
o.save(out)
