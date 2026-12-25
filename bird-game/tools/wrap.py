# wrap.py <page.html> <out.html>: adds the skeleton the live artifact uses
import sys,hashlib
H='<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><style>:root{color-scheme:light;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}html{scroll-padding-top:env(safe-area-inset-top,0px)}body{margin:0;padding:0;font:14px -apple-system,BlinkMacSystemFont,sans-serif;background:#fff;color:#000}img{max-width:100%}[hidden]:not([hidden=until-found i]){display:none!important}</style></head><body>\n'
s=open(sys.argv[1],'rb').read()
for t in ('</body></html>','\n</body></html>','\n</body></html>\n','</body></html>\n'):
    b=H.encode()+s+t.encode(); print(repr(t),len(b),hashlib.sha256(b).hexdigest()[:16])
t=sys.argv[3].encode().decode('unicode_escape') if len(sys.argv)>3 else '\n</body></html>'
open(sys.argv[2],'wb').write(H.encode()+s+t.encode())
