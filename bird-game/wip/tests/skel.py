import re,sys
def sk(p):
    s=open(p).read()
    for a,b in [('// <moves>','// </moves>'),('// <trials>','// </trials>'),('// <land>','// </land>'),('// <heroes>','// </heroes>'),('/* <heroes-css> */','/* </heroes-css> */'),('<!-- <heroes-html> -->','<!-- </heroes-html> -->')]:
        if a not in s: continue
        i=s.index(a)+len(a); s=s[:i]+'\n'+s[s.index(b):]
    return s
open(sys.argv[2],'w').write(sk(sys.argv[1]))
