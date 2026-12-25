# vsheet.py <out.png> <dirA> <dirB> [cell width] [pattern] : pairs of pictures from views.js side by side, with the average difference
import sys,os,fnmatch
from PIL import Image,ImageDraw,ImageChops,ImageStat
o,a,b=sys.argv[1:4]; w=int(sys.argv[4]) if len(sys.argv)>4 else 620; pat=sys.argv[5] if len(sys.argv)>5 else '*'
F=[f for f in sorted(os.listdir(b)) if fnmatch.fnmatch(f,pat+'*') and os.path.exists(a+'/'+f)]; h=int(w*.6); S=Image.new('RGB',(w*2,h*len(F)))
for i,f in enumerate(F):
    A,B=(Image.open(d+'/'+f).convert('RGB') for d in (a,b)); d=sum(ImageStat.Stat(ImageChops.difference(A,B)).mean)/3
    for j,I in enumerate((A,B)): S.paste(I.resize((w,h)),(j*w,i*h))
    ImageDraw.Draw(S).text((6,i*h+4),f'{f[:-4]} diff {d:.1f}',fill='yellow')
S.save(o); print(o,len(F))
