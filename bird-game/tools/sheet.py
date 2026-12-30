import sys
from PIL import Image
out,cols,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); ims=[Image.open(f).convert('RGB') for f in sys.argv[4:] if __import__("os").path.exists(f)]
ims=[i.resize((w,int(i.height*w/i.width))) for i in ims]; h=ims[0].height; r=-(-len(ims)//cols)
o=Image.new('RGB',(cols*w,r*h))
for k,i in enumerate(ims): o.paste(i,((k%cols)*w,(k//cols)*h))
o.save(out)
