import json,glob,sys,collections as C
tag=sys.argv[1]; D=C.defaultdict(lambda:[0]*5); T=C.defaultdict(list); K=C.defaultdict(list); W=C.defaultdict(lambda:[0,0])
for f in glob.glob(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+f'/bq/{tag}.*'):
    for l in open(f):
        if not l.startswith('{'): continue
        r=json.loads(l); T[r['mode']].append(r['t']); K[r['mode']].append(sum(u[2] for u in r['u']))
        if r['w'] in (0,1): W[r['mode']][r['w']]+=1
        for u in r['u']:
            for i,v in enumerate([u[2],u[3],u[4],u[5],r['t']]): D[u[0]][i]+=v
print({m:(round(sum(v)/len(v)),round(sum(K[m])/len(v),1),W[m]) for m,v in T.items()},'length, knockouts, sides')
print(' | '.join('%s ko %.2f dn %.2f d%.0f h%.0f'%(h[:4],*(x*60/q[4] for x in q[:4])) for h,q in sorted(D.items())))
