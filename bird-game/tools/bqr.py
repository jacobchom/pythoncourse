# per hero win share per mode, short
import sys,json,collections
H=collections.defaultdict(lambda:[0,0]); n=0; s=[0,0]; un=0; bad=[]
for f in sys.argv[1:]:
    for l in open(f):
        if l[0]!='{':
            if l.startswith('ERR') and '[]' not in l or 'Error' in l: bad.append(f+l[:200])
            continue
        r=json.loads(l); n+=1; w=r['w']; un+=not r['over']
        if w in(0,1):
            s[w]+=1
            for u in r['u']:
                for k in ('all',r['mode']): H[(k,u[0])][u[1]==w]+=1
print(n,'matches, sides',s,'unfinished',un,bad)
print('%9s'%'',*['%9s'%h for h in ('bastille','ironclaw','redline','longshot','hush','patch','snare','squall')])
for m in('all','knockout','control','escort','eggs'): print('%9s'%m,*['%9.1f'%(100*H[(m,h)][1]/max(1,sum(H[(m,h)]))) for h in ('bastille','ironclaw','redline','longshot','hush','patch','snare','squall')])
